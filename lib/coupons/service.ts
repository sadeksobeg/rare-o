/**
 * Coupons: database side. Rules live in lib/coupons/engine.ts; this file loads
 * rows, reserves uses atomically and keeps the audit trail.
 */
import { randomInt } from "node:crypto";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import {
  COUPON_SCOPES,
  COUPON_TEMPLATES,
  COUPON_THEMES,
  COUPON_TYPES,
  COUPON_CATEGORIES,
  isOneOf,
  type CouponLiveState,
} from "@/lib/coupons/constants";
import {
  evaluate,
  liveState,
  normalizeCode,
  randomCode,
  type EngineCampaign,
  type EngineCode,
  type EngineLine,
  type EngineResult,
} from "@/lib/coupons/engine";
import { parsePhoneList, phoneKey as toPhoneKey } from "@/lib/coupons/phone";

type Tx = Prisma.TransactionClient;
type CampaignRow = Prisma.CouponCampaignGetPayload<object>;

const num = (d: Prisma.Decimal | number | null | undefined) => (d == null ? null : Number(d));

export function toEngineCampaign(c: CampaignRow): EngineCampaign {
  return {
    id: c.id,
    type: isOneOf(COUPON_TYPES, c.type) ? c.type : "percent",
    value: Number(c.value),
    maxDiscount: num(c.maxDiscount),
    currency: c.currency,
    minSubtotal: num(c.minSubtotal),
    scope: isOneOf(COUPON_SCOPES, c.scope) ? c.scope : "all",
    scopeIds: c.scopeIds,
    excludeSale: c.excludeSale,
    eligibility: c.eligibility === "assigned" ? "assigned" : "everyone",
    usageLimit: c.usageLimit,
    perPhoneLimit: c.perPhoneLimit,
    usedCount: c.usedCount,
    startsAt: c.startsAt,
    endsAt: c.endsAt,
    status: c.status,
  };
}

export function campaignState(c: CampaignRow, now = new Date()): CouponLiveState {
  return liveState(toEngineCampaign(c), now);
}

async function event(
  db: Tx | typeof prisma,
  campaignId: string,
  type: string,
  actorAdminId: string | null,
  note = "",
  data?: Prisma.InputJsonValue
) {
  await db.couponEvent.create({ data: { campaignId, type, actorAdminId, note, data } });
}

// ───────────────────────────── customer side ─────────────────────────────

export type CartLineInput = { productId: string; quantity: number };

async function engineLines(lines: CartLineInput[]): Promise<{ lines: EngineLine[]; currency: string | null }> {
  const products = await prisma.product.findMany({
    where: { id: { in: lines.map((l) => l.productId) }, status: "published" },
    select: { id: true, categoryId: true, retailPrice: true, compareAtPrice: true, currency: true },
  });
  const byId = new Map(products.map((p) => [p.id, p]));
  const out: EngineLine[] = [];
  let currency: string | null = null;
  for (const l of lines) {
    const p = byId.get(l.productId);
    if (!p || p.retailPrice == null || l.quantity < 1) continue;
    const price = Number(p.retailPrice);
    currency = currency ?? p.currency;
    out.push({
      productId: p.id,
      categoryId: p.categoryId,
      unitPrice: price,
      quantity: Math.min(99, Math.trunc(l.quantity)),
      onSale: p.compareAtPrice != null && Number(p.compareAtPrice) > price,
    });
  }
  return { lines: out, currency };
}

async function phoneContext(db: Tx | typeof prisma, campaignId: string, key: string | null) {
  if (!key) return { phoneAssigned: false, phoneUses: 0 };
  const [assigned, uses] = await Promise.all([
    db.couponAssignment.count({ where: { campaignId, phoneKey: key, revokedAt: null } }),
    db.couponRedemption.count({ where: { campaignId, phoneKey: key, status: { in: ["held", "confirmed"] } } }),
  ]);
  return { phoneAssigned: assigned > 0, phoneUses: uses };
}

export type CouponQuote = EngineResult & { codeText: string; campaignId?: string; currency: string | null };

/** Read-only check for the request form: what would this code give this cart? */
export async function quoteCoupon(input: {
  code: string;
  phone: string | null;
  lines: CartLineInput[];
  shippingCost?: number | null;
  now?: Date;
}): Promise<CouponQuote> {
  const codeText = normalizeCode(input.code);
  const { lines, currency } = await engineLines(input.lines);
  const row = codeText
    ? await prisma.couponCode.findUnique({ where: { code: codeText }, include: { campaign: true } })
    : null;
  const key = toPhoneKey(input.phone);
  const ctx = row ? await phoneContext(prisma, row.campaignId, key) : { phoneAssigned: false, phoneUses: 0 };
  const result = evaluate(row ? toEngineCampaign(row.campaign) : null, row as EngineCode | null, {
    now: input.now ?? new Date(),
    phoneKey: key,
    ...ctx,
    lines,
    currency: currency ?? row?.campaign.currency ?? "USD",
    shippingCost: input.shippingCost ?? null,
  });
  return { ...result, codeText, campaignId: row?.campaignId, currency };
}

export type Reservation = {
  redemptionId: string;
  campaignId: string;
  code: string;
  discount: number;
  freeShipping: boolean;
};

/**
 * Take one use of the code for a request being created. The campaign row is
 * locked for the transaction, every limit is checked again against fresh
 * counts, then the counters move. Two customers racing for the last use: one wins.
 */
export async function reserveCoupon(input: {
  code: string;
  phone: string;
  lines: CartLineInput[];
  shippingCost: number | null;
}): Promise<{ ok: true; reservation: Reservation } | { ok: false; result: Exclude<EngineResult, { ok: true }> }> {
  const codeText = normalizeCode(input.code);
  const key = toPhoneKey(input.phone);
  const { lines, currency } = await engineLines(input.lines);
  const head = await prisma.couponCode.findUnique({ where: { code: codeText }, select: { campaignId: true } });
  if (!head) return { ok: false, result: { ok: false, code: "NOT_FOUND" } };

  return prisma.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${head.campaignId}))`;
    const row = await tx.couponCode.findUnique({ where: { code: codeText }, include: { campaign: true } });
    const ctx = row ? await phoneContext(tx, row.campaignId, key) : { phoneAssigned: false, phoneUses: 0 };
    const result = evaluate(row ? toEngineCampaign(row.campaign) : null, row as EngineCode | null, {
      now: new Date(),
      phoneKey: key,
      ...ctx,
      lines,
      currency: currency ?? row?.campaign.currency ?? "USD",
      shippingCost: input.shippingCost,
    });
    if (!result.ok || !row || !key) {
      return { ok: false as const, result: (result.ok ? { ok: false, code: "PHONE_REQUIRED" } : result) as Exclude<EngineResult, { ok: true }> };
    }
    await tx.couponCampaign.update({ where: { id: row.campaignId }, data: { usedCount: { increment: 1 } } });
    await tx.couponCode.update({ where: { id: row.id }, data: { usedCount: { increment: 1 } } });
    const redemption = await tx.couponRedemption.create({
      data: {
        campaignId: row.campaignId,
        codeId: row.id,
        phoneKey: key,
        discountAmount: result.discount,
        currency: currency ?? row.campaign.currency,
        allocation: result.allocation as unknown as Prisma.InputJsonValue,
        status: "held",
      },
    });
    return {
      ok: true as const,
      reservation: {
        redemptionId: redemption.id,
        campaignId: row.campaignId,
        code: row.code,
        discount: result.discount,
        freeShipping: result.freeShipping,
      },
    };
  });
}

export async function attachReservation(redemptionId: string, retailRequestId: string): Promise<void> {
  const r = await prisma.couponRedemption.update({ where: { id: redemptionId }, data: { retailRequestId } });
  await event(prisma, r.campaignId, "redeemed", null, "", { retailRequestId, amount: Number(r.discountAmount) });
}

/** Give a held use back once (request cancelled, expired, or never created). */
export async function releaseRedemption(where: { id: string } | { retailRequestId: string }, reason = ""): Promise<boolean> {
  return prisma.$transaction(async (tx) => {
    const row = await tx.couponRedemption.findFirst({ where: { ...where, status: "held" } });
    if (!row) return false;
    const moved = await tx.couponRedemption.updateMany({
      where: { id: row.id, status: "held" },
      data: { status: "released", releasedAt: new Date() },
    });
    if (moved.count !== 1) return false;
    await tx.couponCampaign.update({ where: { id: row.campaignId }, data: { usedCount: { decrement: 1 } } });
    await tx.couponCode.update({ where: { id: row.codeId }, data: { usedCount: { decrement: 1 } } });
    await event(tx, row.campaignId, "released", null, reason, { retailRequestId: row.retailRequestId });
    return true;
  });
}

export async function confirmRedemption(retailRequestId: string): Promise<void> {
  const row = await prisma.couponRedemption.findFirst({ where: { retailRequestId, status: "held" } });
  if (!row) return;
  const moved = await prisma.couponRedemption.updateMany({
    where: { id: row.id, status: "held" },
    data: { status: "confirmed", confirmedAt: new Date() },
  });
  if (moved.count === 1) await event(prisma, row.campaignId, "confirmed", null, "", { retailRequestId });
}

/** Everything a phone holds: assigned campaigns, locked codes and chest prizes. */
export async function walletForPhone(key: string) {
  const [codes, assignments] = await Promise.all([
    prisma.couponCode.findMany({
      where: { phoneKey: key, revokedAt: null },
      include: { campaign: true },
      orderBy: { createdAt: "desc" },
    }),
    prisma.couponAssignment.findMany({
      where: { phoneKey: key, revokedAt: null, codeId: null },
      include: { campaign: { include: { codes: { where: { phoneKey: null, revokedAt: null }, take: 1 } } } },
    }),
  ]);
  const now = new Date();
  const items = [
    ...codes.map((c) => ({ code: c.code, campaign: c.campaign, used: c.maxUses != null && c.usedCount >= c.maxUses })),
    ...assignments
      .filter((a) => a.campaign.codes[0])
      .map((a) => ({ code: a.campaign.codes[0].code, campaign: a.campaign, used: false })),
  ];
  return items
    .filter((i) => !["draft", "pending", "rejected", "archived"].includes(i.campaign.status))
    .map((i) => ({ ...i, state: i.used ? ("used" as const) : campaignState(i.campaign, now) }));
}

// ───────────────────────────── staff side ─────────────────────────────

export type CampaignInput = {
  name: string;
  category: string;
  type: string;
  value: number;
  maxDiscount: number | null;
  minSubtotal: number | null;
  scope: string;
  scopeIds: string[];
  excludeSale: boolean;
  eligibility: string;
  usageLimit: number | null;
  perPhoneLimit: number;
  startsAt: Date | null;
  endsAt: Date | null;
  template: string;
  theme: string;
  headlineAr: string;
  headlineEn: string;
  sublineAr: string;
  sublineEn: string;
  internalNote: string;
  listed: boolean;
  code: string;
};

export type CampaignInputError =
  | "NAME"
  | "VALUE"
  | "PERCENT"
  | "DATES"
  | "LIMIT"
  | "CODE"
  | "CODE_TAKEN"
  | "SCOPE";

export function checkCampaignInput(i: CampaignInput): CampaignInputError | null {
  if (i.name.trim().length < 2) return "NAME";
  if (!isOneOf(COUPON_TYPES, i.type) || !isOneOf(COUPON_CATEGORIES, i.category)) return "VALUE";
  if (i.type !== "free_shipping" && !(i.value > 0)) return "VALUE";
  if (i.type === "percent" && i.value > 90) return "PERCENT";
  if (i.startsAt && i.endsAt && i.endsAt <= i.startsAt) return "DATES";
  if ((i.usageLimit != null && i.usageLimit < 1) || i.perPhoneLimit < 1 || i.perPhoneLimit > 50) return "LIMIT";
  if (i.scope !== "all" && i.scopeIds.length === 0) return "SCOPE";
  if (i.code && !/^[A-Z0-9][A-Z0-9-]{2,22}[A-Z0-9]$/.test(i.code)) return "CODE";
  return null;
}

function campaignData(i: CampaignInput) {
  return {
    name: i.name.trim().slice(0, 120),
    category: i.category,
    type: i.type,
    value: i.type === "free_shipping" ? 0 : i.value,
    maxDiscount: i.type === "percent" ? i.maxDiscount : null,
    minSubtotal: i.minSubtotal,
    scope: isOneOf(COUPON_SCOPES, i.scope) ? i.scope : "all",
    scopeIds: i.scope === "all" ? [] : i.scopeIds.slice(0, 200),
    excludeSale: i.excludeSale,
    eligibility: i.eligibility === "assigned" ? "assigned" : "everyone",
    usageLimit: i.usageLimit,
    perPhoneLimit: i.perPhoneLimit,
    startsAt: i.startsAt,
    endsAt: i.endsAt,
    template: isOneOf(COUPON_TEMPLATES, i.template) ? i.template : "ticket",
    theme: isOneOf(COUPON_THEMES, i.theme) ? i.theme : "night",
    headlineAr: i.headlineAr.trim().slice(0, 60),
    headlineEn: i.headlineEn.trim().slice(0, 60),
    sublineAr: i.sublineAr.trim().slice(0, 80),
    sublineEn: i.sublineEn.trim().slice(0, 80),
    internalNote: i.internalNote.trim().slice(0, 500),
    listed: i.listed,
  };
}

export async function createCampaign(i: CampaignInput, actorId: string) {
  if (i.code && (await prisma.couponCode.findUnique({ where: { code: i.code } }))) {
    throw new Error("CODE_TAKEN");
  }
  return prisma.$transaction(async (tx) => {
    const c = await tx.couponCampaign.create({ data: { ...campaignData(i), createdById: actorId } });
    if (i.code) await tx.couponCode.create({ data: { campaignId: c.id, code: i.code, serial: await nextSerial(tx) } });
    await event(tx, c.id, "created", actorId, "", { code: i.code || null });
    return c;
  });
}

export async function updateCampaign(id: string, i: CampaignInput, actorId: string) {
  const before = await prisma.couponCampaign.findUniqueOrThrow({ where: { id } });
  if (before.status === "archived") throw new Error("ARCHIVED");
  const data = campaignData(i);
  const changed = Object.entries(data)
    .filter(([k, v]) => String(v ?? "") !== String((before as Record<string, unknown>)[k] ?? ""))
    .map(([k]) => k);
  await prisma.$transaction(async (tx) => {
    await tx.couponCampaign.update({ where: { id }, data });
    if (changed.length) await event(tx, id, "edited", actorId, changed.join("، "));
  });
}

async function nextSerial(tx: Tx): Promise<number> {
  const top = await tx.couponCode.aggregate({ _max: { serial: true } });
  return (top._max.serial ?? 100) + 1;
}

export type TransitionAction = "submit" | "approve" | "reject" | "pause" | "resume" | "archive";

const ALLOWED: Record<TransitionAction, { from: string[]; to: string }> = {
  submit: { from: ["draft", "rejected"], to: "pending" },
  approve: { from: ["pending", "draft"], to: "active" },
  reject: { from: ["pending"], to: "rejected" },
  pause: { from: ["active"], to: "paused" },
  resume: { from: ["paused"], to: "active" },
  archive: { from: ["draft", "pending", "active", "paused", "rejected"], to: "archived" },
};

export async function transitionCampaign(id: string, action: TransitionAction, actorId: string, note = "", labApproval = true) {
  const rule = ALLOWED[action];
  const c = await prisma.couponCampaign.findUniqueOrThrow({ where: { id }, include: { codes: { take: 1 } } });
  if (!rule.from.includes(c.status)) throw new Error("INVALID_TRANSITION");
  if (action === "approve" && c.codes.length === 0) throw new Error("NO_CODES");
  if (action === "reject" && note.trim().length < 3) throw new Error("REASON_REQUIRED");
  await prisma.$transaction(async (tx) => {
    const moved = await tx.couponCampaign.updateMany({
      where: { id, status: c.status },
      data: {
        status: rule.to,
        ...(action === "approve" ? { approvedById: actorId, approvedAt: new Date(), rejectReason: "" } : {}),
        ...(action === "reject" ? { rejectReason: note.trim().slice(0, 300) } : {}),
      },
    });
    if (moved.count !== 1) throw new Error("INVALID_TRANSITION");
    const label = action === "approve" && labApproval ? "اعتماد مختبر (قبل الإطلاق)" : note.trim();
    await event(tx, id, action === "submit" ? "submitted" : action === "approve" ? "approved" : action === "reject" ? "rejected" : action === "pause" ? "paused" : action === "resume" ? "resumed" : "archived", actorId, label);
  });
}

/** A batch of unique codes, optionally locked one per phone. */
export async function generateCodes(input: {
  campaignId: string;
  count: number;
  prefix: string;
  maxUses: number | null;
  actorId: string;
  phoneKeys?: string[];
}): Promise<string[]> {
  const count = input.phoneKeys ? input.phoneKeys.length : Math.min(Math.max(1, Math.trunc(input.count)), 500);
  const made: string[] = [];
  await prisma.$transaction(async (tx) => {
    let serial = await nextSerial(tx);
    for (let i = 0; i < count; i += 1) {
      let code = "";
      for (let t = 0; t < 6; t += 1) {
        code = randomCode(input.prefix, randomInt);
        if (!(await tx.couponCode.findUnique({ where: { code } }))) break;
        code = "";
      }
      if (!code) throw new Error("CODE_SPACE");
      await tx.couponCode.create({
        data: {
          campaignId: input.campaignId,
          code,
          serial: serial++,
          phoneKey: input.phoneKeys?.[i] ?? null,
          maxUses: input.maxUses,
        },
      });
      made.push(code);
    }
    await event(tx, input.campaignId, "codes", input.actorId, `${made.length}`, { prefix: input.prefix });
  });
  return made;
}

/**
 * Attach phones to a campaign. mode "list": the shared code works for these numbers.
 * mode "unique": each number also gets its own one-use code locked to it.
 */
export async function assignPhones(input: {
  campaignId: string;
  text: string;
  mode: "list" | "unique";
  prefix: string;
  note: string;
  actorId: string;
}) {
  const parsed = parsePhoneList(input.text);
  const existing = new Set(
    (
      await prisma.couponAssignment.findMany({
        where: { campaignId: input.campaignId, phoneKey: { in: parsed.valid.map((v) => v.key) } },
        select: { phoneKey: true },
      })
    ).map((r) => r.phoneKey)
  );
  const fresh = parsed.valid.filter((v) => !existing.has(v.key)).slice(0, 500);
  let codes: string[] = [];
  if (input.mode === "unique" && fresh.length) {
    codes = await generateCodes({
      campaignId: input.campaignId,
      count: fresh.length,
      prefix: input.prefix,
      maxUses: 1,
      actorId: input.actorId,
      phoneKeys: fresh.map((f) => f.key),
    });
  }
  const codeRows = codes.length
    ? await prisma.couponCode.findMany({ where: { code: { in: codes } }, select: { id: true, phoneKey: true } })
    : [];
  const codeByPhone = new Map(codeRows.map((r) => [r.phoneKey, r.id]));
  const customers = await prisma.customer.findMany({
    where: { OR: fresh.map((f) => ({ phone: { contains: f.key.slice(-7) } })) },
    select: { id: true, phone: true },
    take: 1000,
  });
  const customerFor = (key: string) =>
    customers.find((c) => (c.phone.replace(/\D/g, "").slice(-9)) === key)?.id ?? null;
  if (fresh.length) {
    await prisma.couponAssignment.createMany({
      data: fresh.map((f) => ({
        campaignId: input.campaignId,
        phoneKey: f.key,
        phoneDisplay: f.display.slice(0, 32),
        customerId: customerFor(f.key),
        codeId: codeByPhone.get(f.key) ?? null,
        source: parsed.valid.length > 1 ? "bulk" : "manual",
        note: input.note.trim().slice(0, 200),
        createdById: input.actorId,
      })),
      skipDuplicates: true,
    });
    await event(prisma, input.campaignId, "assigned", input.actorId, `${fresh.length}`, { mode: input.mode });
  }
  return {
    added: fresh.length,
    alreadyThere: parsed.valid.length - fresh.length,
    duplicates: parsed.duplicates.length,
    rejected: parsed.rejected,
  };
}

export async function revokeAssignment(id: string, actorId: string) {
  const a = await prisma.couponAssignment.findUniqueOrThrow({ where: { id } });
  if (a.revokedAt) return;
  await prisma.$transaction(async (tx) => {
    await tx.couponAssignment.update({ where: { id }, data: { revokedAt: new Date() } });
    if (a.codeId) await tx.couponCode.update({ where: { id: a.codeId }, data: { revokedAt: new Date() } });
    await event(tx, a.campaignId, "unassigned", actorId, a.phoneKey.slice(-3));
  });
}

export async function centerOverview(now = new Date()) {
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const soon = new Date(now.getTime() + 7 * 86_400_000);
  const [campaigns, monthUses, granted] = await Promise.all([
    prisma.couponCampaign.findMany({
      orderBy: { updatedAt: "desc" },
      include: { codes: { orderBy: { serial: "asc" }, take: 1 }, _count: { select: { codes: true, assignments: true } } },
    }),
    prisma.couponRedemption.count({ where: { status: { in: ["held", "confirmed"] }, createdAt: { gte: monthStart } } }),
    prisma.couponRedemption.aggregate({ where: { status: "confirmed" }, _sum: { discountAmount: true } }),
  ]);
  const rows = campaigns.map((c) => ({ ...c, state: campaignState(c, now) }));
  return {
    rows,
    kpi: {
      active: rows.filter((r) => r.state === "active").length,
      monthUses,
      endingSoon: rows.filter((r) => r.state === "active" && r.endsAt && r.endsAt <= soon).length,
      granted: Number(granted._sum.discountAmount ?? 0),
      pending: rows.filter((r) => r.state === "pending").length,
    },
  };
}
