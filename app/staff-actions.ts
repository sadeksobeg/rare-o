"use server";

import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import type { ActionResult } from "@/app/actions";
import { writeAdminAudit } from "@/lib/auth/admin-audit";
import {
  handleAdminSessionError,
  hashPassword,
  requireAdminSession,
} from "@/lib/auth/admin-session";
import { prisma } from "@/lib/db/prisma";
import { isMonthKey } from "@/lib/staff/billing";
import { isAdminRole, requireSupportSession } from "@/lib/staff/roles";

/** Error values are copy keys (lib/staff/copy.ts → errors.*). */
type ErrKey = "forbidden" | "invalid" | "exists" | "lastOwner" | "lastSupport" | "self" | "duplicateMonth" | "empty" | "failed";
const fail = (error: ErrKey): ActionResult => ({ ok: false, error });

async function supportOrFail() {
  try {
    return { session: await requireSupportSession() };
  } catch (e) {
    if (e instanceof Error && e.message === "FORBIDDEN_SUPPORT_ONLY") {
      return { error: fail("forbidden") };
    }
    return { error: await handleAdminSessionError(e, "forbidden") };
  }
}

function tempPassword(length = 16): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";
  const bytes = randomBytes(length);
  let out = "";
  for (let i = 0; i < length; i++) out += alphabet[bytes[i]! % alphabet.length]!;
  return out;
}

const createSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().toLowerCase().email().max(160),
  role: z.enum(["owner", "admin", "support"]),
});

/** Support (developer company) creates any admin account with a one-time temporary password. */
export async function createStaffAccountAction(
  _prev: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  const gate = await supportOrFail();
  if ("error" in gate) return gate.error!;
  const parsed = createSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    role: formData.get("role"),
  });
  if (!parsed.success) return fail("invalid");

  const exists = await prisma.adminUser.findUnique({ where: { email: parsed.data.email } });
  if (exists) return fail("exists");

  const password = tempPassword();
  try {
    const admin = await prisma.adminUser.create({
      data: {
        email: parsed.data.email,
        name: parsed.data.name,
        role: parsed.data.role,
        passwordHash: await hashPassword(password),
        mustChangePassword: true,
      },
    });
    await writeAdminAudit({
      adminId: gate.session.sub,
      action: "staff.create",
      targetType: "admin",
      targetId: admin.id,
      meta: { email: admin.email, role: admin.role },
    });
    revalidatePath("/admin/team");
    return { ok: true, data: { tempPassword: password, email: admin.email } };
  } catch {
    return fail("failed");
  }
}

/** Support changes another account's role. Never its own; the last owner and the last support stay. */
export async function setAdminRoleAction(formData: FormData): Promise<ActionResult> {
  const gate = await supportOrFail();
  if ("error" in gate) return gate.error!;
  const adminId = String(formData.get("adminId") || "");
  const role = formData.get("role");
  if (!adminId || !isAdminRole(role)) return fail("invalid");
  if (adminId === gate.session.sub) return fail("self");

  const target = await prisma.adminUser.findUnique({ where: { id: adminId }, select: { role: true } });
  if (!target) return fail("invalid");
  if (target.role === "owner" && role !== "owner") {
    const owners = await prisma.adminUser.count({ where: { role: "owner" } });
    if (owners <= 1) return fail("lastOwner");
  }
  if (target.role === "support" && role !== "support") {
    const supports = await prisma.adminUser.count({ where: { role: "support" } });
    if (supports <= 1) return fail("lastSupport");
  }
  await prisma.adminUser.update({ where: { id: adminId }, data: { role } });
  await writeAdminAudit({
    adminId: gate.session.sub,
    action: "staff.role",
    targetType: "admin",
    targetId: adminId,
    meta: { from: target.role, to: role },
  });
  revalidatePath("/admin/team");
  return { ok: true };
}

const subSchema = z.object({
  adminId: z.string().min(1),
  title: z.string().trim().max(120),
  monthlyFee: z.coerce.number().positive().max(1_000_000),
  currency: z.string().trim().toUpperCase().regex(/^[A-Z]{3}$/),
  startMonth: z.string().refine(isMonthKey),
  dueDay: z.coerce.number().int().min(1).max(28),
  active: z.boolean(),
  note: z.string().trim().max(500),
});

/** Support sets up or edits the support plan billed to the client. */
export async function saveStaffSubscriptionAction(
  _prev: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  const gate = await supportOrFail();
  if ("error" in gate) return gate.error!;
  const parsed = subSchema.safeParse({
    adminId: formData.get("adminId"),
    title: formData.get("title") ?? "",
    monthlyFee: formData.get("monthlyFee"),
    currency: formData.get("currency") || "USD",
    startMonth: formData.get("startMonth"),
    dueDay: formData.get("dueDay") || 1,
    active: formData.get("active") === "on",
    note: formData.get("note") ?? "",
  });
  if (!parsed.success) return fail("invalid");
  const d = parsed.data;
  const staff = await prisma.adminUser.findUnique({ where: { id: d.adminId }, select: { id: true } });
  if (!staff) return fail("invalid");

  const [y, m] = d.startMonth.split("-").map(Number) as [number, number];
  const data = {
    title: d.title,
    monthlyFee: new Prisma.Decimal(d.monthlyFee.toFixed(2)),
    currency: d.currency,
    startDate: new Date(Date.UTC(y, m - 1, 1)),
    dueDay: d.dueDay,
    active: d.active,
    endedAt: d.active ? null : new Date(),
    note: d.note,
  };
  const sub = await prisma.staffSubscription.upsert({
    where: { adminId: d.adminId },
    create: { adminId: d.adminId, ...data },
    update: data,
  });
  await writeAdminAudit({
    adminId: gate.session.sub,
    action: "staff.subscription",
    targetType: "admin",
    targetId: d.adminId,
    meta: { fee: d.monthlyFee, currency: d.currency, start: d.startMonth, active: d.active, subscriptionId: sub.id },
  });
  revalidatePath("/admin/support-plan");
  return { ok: true };
}

const paySchema = z.object({
  subscriptionId: z.string().min(1),
  periodMonth: z.string().refine(isMonthKey),
  amount: z.coerce.number().positive().max(1_000_000),
  paidAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  method: z.enum(["cash", "bank", "remittance"]),
  reference: z.string().trim().max(120),
  note: z.string().trim().max(500),
});

/** Support records a month the client paid (record-keeping only — no online payment). */
export async function recordStaffPaymentAction(
  _prev: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  const gate = await supportOrFail();
  if ("error" in gate) return gate.error!;
  const parsed = paySchema.safeParse({
    subscriptionId: formData.get("subscriptionId"),
    periodMonth: formData.get("periodMonth"),
    amount: formData.get("amount"),
    paidAt: formData.get("paidAt"),
    method: formData.get("method") ?? "",
    reference: formData.get("reference") ?? "",
    note: formData.get("note") ?? "",
  });
  if (!parsed.success) return fail("invalid");
  const d = parsed.data;
  const sub = await prisma.staffSubscription.findUnique({ where: { id: d.subscriptionId } });
  if (!sub) return fail("invalid");

  try {
    const pay = await prisma.staffPayment.create({
      data: {
        subscriptionId: sub.id,
        periodMonth: d.periodMonth,
        amount: new Prisma.Decimal(d.amount.toFixed(2)),
        currency: sub.currency,
        paidAt: new Date(`${d.paidAt}T12:00:00.000Z`),
        method: d.method,
        reference: d.reference,
        note: d.note,
        recordedByAdminId: gate.session.sub,
      },
    });
    await writeAdminAudit({
      adminId: gate.session.sub,
      action: "staff.payment",
      targetType: "admin",
      targetId: sub.adminId,
      meta: { month: d.periodMonth, amount: d.amount, currency: sub.currency, paymentId: pay.id },
    });
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
      return fail("duplicateMonth");
    }
    return fail("failed");
  }
  revalidatePath("/admin/support-plan");
  return { ok: true };
}

const msgSchema = z.object({
  body: z.string().trim().min(1).max(4000),
  kind: z.enum(["note", "issue", "done"]),
});

/** Any admin (owner, admin, support) posts to the shared team channel. */
export async function postStaffMessageAction(
  _prev: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  let session;
  try {
    session = await requireAdminSession();
  } catch (e) {
    return handleAdminSessionError(e);
  }
  const parsed = msgSchema.safeParse({
    body: formData.get("body") ?? "",
    kind: formData.get("kind") || "note",
  });
  if (!parsed.success) return fail("empty");
  const now = new Date();
  await prisma.$transaction([
    prisma.staffMessage.create({
      data: { authorId: session.sub, body: parsed.data.body, kind: parsed.data.kind },
    }),
    prisma.staffChannelRead.upsert({
      where: { adminId: session.sub },
      create: { adminId: session.sub, lastReadAt: now },
      update: { lastReadAt: now },
    }),
  ]);
  revalidatePath("/admin/channel");
  return { ok: true };
}

/** An issue in the team channel is marked resolved (its kind becomes "done"). */
export async function resolveStaffIssueAction(formData: FormData): Promise<void> {
  await requireAdminSession();
  const id = String(formData.get("id") || "");
  if (!id) return;
  await prisma.staffMessage.updateMany({ where: { id, kind: "issue" }, data: { kind: "done" } });
  revalidatePath("/admin/channel");
}

/** Support-only: permanently delete a team-channel message (hard delete; gone for everyone). */
export async function deleteStaffMessageAction(formData: FormData): Promise<void> {
  const gate = await supportOrFail();
  if ("error" in gate) return;
  const id = String(formData.get("id") || "").trim();
  if (!id) return;
  const existing = await prisma.staffMessage.findUnique({
    where: { id },
    select: { id: true, authorId: true, kind: true, body: true, createdAt: true },
  });
  if (!existing) return;
  await prisma.staffMessage.delete({ where: { id: existing.id } });
  await writeAdminAudit({
    adminId: gate.session.sub,
    action: "staff.channel.delete",
    targetType: "staff_message",
    targetId: existing.id,
    meta: {
      authorId: existing.authorId,
      kind: existing.kind,
      createdAt: existing.createdAt.toISOString(),
      bodyPreview: existing.body.slice(0, 120),
    },
  });
  revalidatePath("/admin/channel");
}

/**
 * Support marks a month unpaid again (a payment recorded by mistake). The
 * payment row goes; everything it held is kept in the audit row.
 */
export async function undoStaffPaymentAction(formData: FormData): Promise<void> {
  const gate = await supportOrFail();
  if ("error" in gate) return;
  const id = String(formData.get("paymentId") || "");
  if (!id) return;
  const pay = await prisma.staffPayment.findUnique({ where: { id }, include: { subscription: { select: { adminId: true } } } });
  if (!pay) return;
  await prisma.staffPayment.delete({ where: { id } });
  await writeAdminAudit({
    adminId: gate.session.sub,
    action: "staff.payment.undo",
    targetType: "admin",
    targetId: pay.subscription.adminId,
    meta: {
      month: pay.periodMonth,
      amount: Number(pay.amount),
      currency: pay.currency,
      paidAt: pay.paidAt.toISOString(),
      method: pay.method,
      reference: pay.reference,
      note: pay.note,
    },
  });
  revalidatePath("/admin/support-plan");
}

/** Pause (stops billing from now) or resume the support plan. */
export async function setStaffSubscriptionActiveAction(formData: FormData): Promise<void> {
  const gate = await supportOrFail();
  if ("error" in gate) return;
  const id = String(formData.get("subscriptionId") || "");
  const active = formData.get("active") === "1";
  if (!id) return;
  const sub = await prisma.staffSubscription.update({
    where: { id },
    data: { active, endedAt: active ? null : new Date() },
  });
  await writeAdminAudit({
    adminId: gate.session.sub,
    action: active ? "staff.subscription.resume" : "staff.subscription.pause",
    targetType: "admin",
    targetId: sub.adminId,
    meta: { subscriptionId: id },
  });
  revalidatePath("/admin/support-plan");
}

/**
 * Deletes the support plan and its payment records for good. Only after the
 * support member typed the confirmation; the whole plan is kept in the audit row.
 */
export async function deleteStaffSubscriptionAction(formData: FormData): Promise<void> {
  const gate = await supportOrFail();
  if ("error" in gate) return;
  const id = String(formData.get("subscriptionId") || "");
  if (!id || formData.get("confirm") !== "DELETE") return;
  const sub = await prisma.staffSubscription.findUnique({ where: { id }, include: { payments: true } });
  if (!sub) return;
  await prisma.$transaction([
    prisma.staffPayment.deleteMany({ where: { subscriptionId: id } }),
    prisma.staffSubscription.delete({ where: { id } }),
  ]);
  await writeAdminAudit({
    adminId: gate.session.sub,
    action: "staff.subscription.delete",
    targetType: "admin",
    targetId: sub.adminId,
    meta: {
      title: sub.title,
      fee: Number(sub.monthlyFee),
      currency: sub.currency,
      start: sub.startDate.toISOString(),
      payments: sub.payments.map((p) => ({ month: p.periodMonth, amount: Number(p.amount), paidAt: p.paidAt.toISOString(), method: p.method, reference: p.reference })),
    },
  });
  revalidatePath("/admin/support-plan");
}

const planCmsSchema = z.object({
  pageTitleAr: z.string().max(120),
  pageTitleEn: z.string().max(120),
  pageLeadAr: z.string().max(800),
  pageLeadEn: z.string().max(800),
  heroNoteAr: z.string().max(800),
  heroNoteEn: z.string().max(800),
  coversTitleAr: z.string().max(120),
  coversTitleEn: z.string().max(120),
  featuresJson: z.string().max(20_000),
  showMembershipCard: z.boolean(),
  showMonthStats: z.boolean(),
});

/** Support edits published copy on the support-plan page. */
export async function saveSupportPlanContentAction(
  _prev: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  const gate = await supportOrFail();
  if ("error" in gate) return gate.error!;
  const parsed = planCmsSchema.safeParse({
    pageTitleAr: String(formData.get("pageTitleAr") ?? ""),
    pageTitleEn: String(formData.get("pageTitleEn") ?? ""),
    pageLeadAr: String(formData.get("pageLeadAr") ?? ""),
    pageLeadEn: String(formData.get("pageLeadEn") ?? ""),
    heroNoteAr: String(formData.get("heroNoteAr") ?? ""),
    heroNoteEn: String(formData.get("heroNoteEn") ?? ""),
    coversTitleAr: String(formData.get("coversTitleAr") ?? ""),
    coversTitleEn: String(formData.get("coversTitleEn") ?? ""),
    featuresJson: String(formData.get("featuresJson") ?? "[]"),
    showMembershipCard: formData.get("showMembershipCard") === "1",
    showMonthStats: formData.get("showMonthStats") === "1",
  });
  if (!parsed.success) return fail("invalid");
  try {
    const arr = JSON.parse(parsed.data.featuresJson);
    if (!Array.isArray(arr) || arr.length > 24) return fail("invalid");
  } catch {
    return fail("invalid");
  }
  await prisma.supportPlanContent.upsert({
    where: { id: "default" },
    create: { id: "default", ...parsed.data },
    update: parsed.data,
  });
  await writeAdminAudit({
    adminId: gate.session.sub,
    action: "staff.plan_content.save",
    targetType: "system",
    targetId: "support-plan-content",
    meta: { features: parsed.data.featuresJson.length },
  });
  revalidatePath("/admin/support-plan");
  return { ok: true };
}

const bannerSchema = z.object({
  enabled: z.boolean(),
  textAr: z.string().max(500),
  textEn: z.string().max(500),
  titleAr: z.string().max(120),
  titleEn: z.string().max(120),
  ctaAr: z.string().max(80),
  ctaEn: z.string().max(80),
  href: z.string().max(300),
  template: z.enum(["luxury", "plum", "success", "warn", "minimal"]),
  mode: z.enum(["marquee", "static"]),
  tone: z.enum(["info", "success", "warn"]),
  speed: z.enum(["slow", "normal", "fast"]),
  startsAt: z.string().max(40).nullable(),
  endsAt: z.string().max(40).nullable(),
});

function parseOptionalIso(raw: string): Date | null {
  const s = raw.trim();
  if (!s) return null;
  const d = new Date(s);
  return Number.isNaN(d.getTime()) ? null : d;
}

/** Support edits the admin-wide announcement banner studio. */
export async function saveAdminAnnouncementBannerAction(
  _prev: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  const gate = await supportOrFail();
  if ("error" in gate) return gate.error!;
  const templateRaw = String(formData.get("template") || "plum");
  const modeRaw = String(formData.get("mode") || "marquee");
  const toneRaw = String(formData.get("tone") || "info");
  const speedRaw = String(formData.get("speed") || "normal");
  const startsRaw = String(formData.get("startsAt") ?? "");
  const endsRaw = String(formData.get("endsAt") ?? "");
  const parsed = bannerSchema.safeParse({
    enabled: formData.get("enabled") === "1",
    textAr: String(formData.get("textAr") ?? ""),
    textEn: String(formData.get("textEn") ?? ""),
    titleAr: String(formData.get("titleAr") ?? ""),
    titleEn: String(formData.get("titleEn") ?? ""),
    ctaAr: String(formData.get("ctaAr") ?? ""),
    ctaEn: String(formData.get("ctaEn") ?? ""),
    href: String(formData.get("href") ?? "").trim(),
    template:
      templateRaw === "luxury" ||
      templateRaw === "success" ||
      templateRaw === "warn" ||
      templateRaw === "minimal"
        ? templateRaw
        : "plum",
    mode: modeRaw === "static" ? "static" : "marquee",
    tone: toneRaw === "success" || toneRaw === "warn" ? toneRaw : "info",
    speed: speedRaw === "slow" || speedRaw === "fast" ? speedRaw : "normal",
    startsAt: startsRaw.trim() || null,
    endsAt: endsRaw.trim() || null,
  });
  if (!parsed.success) return fail("invalid");
  if (parsed.data.href && !parsed.data.href.startsWith("/")) return fail("invalid");
  const startsAt = parsed.data.startsAt ? parseOptionalIso(parsed.data.startsAt) : null;
  const endsAt = parsed.data.endsAt ? parseOptionalIso(parsed.data.endsAt) : null;
  if (parsed.data.startsAt && !startsAt) return fail("invalid");
  if (parsed.data.endsAt && !endsAt) return fail("invalid");
  const data = {
    enabled: parsed.data.enabled,
    textAr: parsed.data.textAr,
    textEn: parsed.data.textEn,
    titleAr: parsed.data.titleAr,
    titleEn: parsed.data.titleEn,
    ctaAr: parsed.data.ctaAr,
    ctaEn: parsed.data.ctaEn,
    href: parsed.data.href,
    template: parsed.data.template,
    mode: parsed.data.mode,
    tone: parsed.data.tone,
    speed: parsed.data.speed,
    startsAt,
    endsAt,
  };
  await prisma.adminAnnouncementBanner.upsert({
    where: { id: "default" },
    create: { id: "default", ...data },
    update: data,
  });
  await writeAdminAudit({
    adminId: gate.session.sub,
    action: "staff.admin_banner.save",
    targetType: "system",
    targetId: "admin-announcement-banner",
    meta: {
      enabled: data.enabled,
      template: data.template,
      mode: data.mode,
    },
  });
  revalidatePath("/admin", "layout");
  revalidatePath("/admin/support-plan");
  return { ok: true };
}
