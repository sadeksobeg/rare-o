/**
 * New Year chests. A drop is a time window with weighted prizes and a stock per
 * prize. One opening per phone per drop (database unique key). The draw is made
 * here with crypto randomness; the three chests on the page are one experience.
 */
import { randomInt } from "node:crypto";
import { prisma } from "@/lib/db/prisma";
import { isOneOf, DROP_RARITIES, type DropRarity } from "@/lib/coupons/constants";
import { randomCode } from "@/lib/coupons/engine";
import { campaignState } from "@/lib/coupons/service";

export type DropState = "live" | "upcoming" | "ended" | "soldout";

export function dropState(
  d: { status: string; startsAt: Date; endsAt: Date },
  remaining: number,
  now = new Date()
): DropState {
  if (now >= d.endsAt || d.status === "archived") return "ended";
  if (now < d.startsAt || d.status !== "live") return "upcoming";
  return remaining <= 0 ? "soldout" : "live";
}

/** Pick one prize by weight among those with stock left. */
export function pickPrize<T extends { weight: number; stock: number; claimed: number }>(
  prizes: T[],
  rand: (max: number) => number
): T | null {
  const open = prizes.filter((p) => p.weight > 0 && p.claimed < p.stock);
  const total = open.reduce((s, p) => s + p.weight, 0);
  if (total <= 0) return null;
  let roll = rand(total);
  for (const p of open) {
    if (roll < p.weight) return p;
    roll -= p.weight;
  }
  return open[open.length - 1] ?? null;
}

export async function listDrops(now = new Date()) {
  const drops = await prisma.dropCampaign.findMany({
    where: { status: { not: "archived" } },
    orderBy: [{ startsAt: "asc" }, { sortOrder: "asc" }],
    include: { prizes: { orderBy: [{ sortOrder: "asc" }] , include: { campaign: true } } },
  });
  return drops.map((d) => {
    const total = d.prizes.reduce((s, p) => s + p.stock, 0);
    const claimed = d.prizes.reduce((s, p) => s + p.claimed, 0);
    const weightSum = d.prizes.reduce((s, p) => s + p.weight, 0) || 1;
    return {
      id: d.id,
      slug: d.slug,
      titleAr: d.titleAr,
      titleEn: d.titleEn,
      storyAr: d.storyAr,
      storyEn: d.storyEn,
      startsAt: d.startsAt,
      endsAt: d.endsAt,
      total,
      remaining: Math.max(0, total - claimed),
      state: dropState(d, total - claimed, now),
      odds: d.prizes.map((p) => ({
        rarity: (isOneOf(DROP_RARITIES, p.rarity) ? p.rarity : "common") as DropRarity,
        labelAr: p.labelAr,
        labelEn: p.labelEn,
        percent: Math.round((p.weight / weightSum) * 1000) / 10,
        remaining: Math.max(0, p.stock - p.claimed),
      })),
    };
  });
}

export type ChestResult =
  | {
      ok: true;
      again: boolean;
      rarity: DropRarity;
      labelAr: string;
      labelEn: string;
      code: string;
      campaign: {
        type: string;
        value: number;
        maxDiscount: number | null;
        minSubtotal: number | null;
        excludeSale: boolean;
        currency: string;
        endsAt: Date | null;
        template: string;
        theme: string;
        headlineAr: string;
        headlineEn: string;
      };
    }
  | { ok: false; reason: "NO_DROP" | "NOT_LIVE" | "SOLD_OUT" | "PHONE" | "BUSY" };

async function describe(claim: { prizeId: string; codeId: string }, again: boolean): Promise<ChestResult> {
  const [prize, code] = await Promise.all([
    prisma.dropPrize.findUniqueOrThrow({ where: { id: claim.prizeId }, include: { campaign: true } }),
    prisma.couponCode.findUniqueOrThrow({ where: { id: claim.codeId } }),
  ]);
  const c = prize.campaign;
  return {
    ok: true,
    again,
    rarity: (isOneOf(DROP_RARITIES, prize.rarity) ? prize.rarity : "common") as DropRarity,
    labelAr: prize.labelAr,
    labelEn: prize.labelEn,
    code: code.code,
    campaign: {
      type: c.type,
      value: Number(c.value),
      maxDiscount: c.maxDiscount == null ? null : Number(c.maxDiscount),
      minSubtotal: c.minSubtotal == null ? null : Number(c.minSubtotal),
      excludeSale: c.excludeSale,
      currency: c.currency,
      endsAt: c.endsAt,
      template: c.template,
      theme: c.theme,
      headlineAr: c.headlineAr,
      headlineEn: c.headlineEn,
    },
  };
}

export async function claimChest(input: { dropSlug: string; phoneKey: string; ipHash: string; now?: Date }): Promise<ChestResult> {
  const now = input.now ?? new Date();
  const drop = await prisma.dropCampaign.findUnique({ where: { slug: input.dropSlug }, include: { prizes: true } });
  if (!drop) return { ok: false, reason: "NO_DROP" };

  const prior = await prisma.dropClaim.findUnique({
    where: { dropId_phoneKey: { dropId: drop.id, phoneKey: input.phoneKey } },
  });
  if (prior) return describe(prior, true);

  const remaining = drop.prizes.reduce((s, p) => s + p.stock - p.claimed, 0);
  const state = dropState(drop, remaining, now);
  if (state === "soldout") return { ok: false, reason: "SOLD_OUT" };
  if (state !== "live") return { ok: false, reason: "NOT_LIVE" };

  try {
    const claim = await prisma.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${drop.id}))`;
      const prizes = await tx.dropPrize.findMany({ where: { dropId: drop.id }, include: { campaign: true } });
      // A prize only counts if its coupon can still be used.
      const usable = prizes.filter((p) => ["active", "scheduled"].includes(campaignState(p.campaign, now)));
      const prize = pickPrize(usable, randomInt);
      if (!prize) return null;
      await tx.dropPrize.update({ where: { id: prize.id }, data: { claimed: { increment: 1 } } });
      let code = "";
      for (let t = 0; t < 6 && !code; t += 1) {
        const c = randomCode("RO27", randomInt);
        if (!(await tx.couponCode.findUnique({ where: { code: c } }))) code = c;
      }
      if (!code) throw new Error("CODE_SPACE");
      const top = await tx.couponCode.aggregate({ _max: { serial: true } });
      const row = await tx.couponCode.create({
        data: {
          campaignId: prize.campaignId,
          code,
          serial: (top._max.serial ?? 100) + 1,
          phoneKey: input.phoneKey,
          maxUses: 1,
        },
      });
      await tx.couponAssignment.upsert({
        where: { campaignId_phoneKey: { campaignId: prize.campaignId, phoneKey: input.phoneKey } },
        update: {},
        create: {
          campaignId: prize.campaignId,
          phoneKey: input.phoneKey,
          phoneDisplay: `…${input.phoneKey.slice(-4)}`,
          codeId: row.id,
          source: "drop",
          note: drop.slug,
        },
      });
      await tx.couponEvent.create({
        data: { campaignId: prize.campaignId, type: "assigned", note: `صندوق ${drop.slug}`, data: { rarity: prize.rarity } },
      });
      return tx.dropClaim.create({
        data: { dropId: drop.id, prizeId: prize.id, phoneKey: input.phoneKey, codeId: row.id, ipHash: input.ipHash },
      });
    });
    if (!claim) return { ok: false, reason: "SOLD_OUT" };
    return describe(claim, false);
  } catch (e) {
    // Two taps from the same phone at once: the unique key lets one through.
    if ((e as { code?: string }).code === "P2002") {
      const again = await prisma.dropClaim.findUnique({
        where: { dropId_phoneKey: { dropId: drop.id, phoneKey: input.phoneKey } },
      });
      if (again) return describe(again, true);
    }
    return { ok: false, reason: "BUSY" };
  }
}
