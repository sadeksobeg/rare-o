"use server";

import { createHash } from "node:crypto";
import { cookies, headers } from "next/headers";
import { consumeRateLimit } from "@/lib/auth/public-rate-limit";
import { claimChest } from "@/lib/coupons/drops";
import { hasLabAccess, signValue, WALLET_COOKIE } from "@/lib/coupons/lab";
import { phoneKey } from "@/lib/coupons/phone";

export type ChestOutcome =
  | {
      ok: true;
      again: boolean;
      rarity: "common" | "rare" | "epic" | "legendary";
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
        endsAt: string | null;
        template: string;
        theme: string;
        headlineAr: string;
        headlineEn: string;
      };
    }
  | { ok: false; reason: "NO_DROP" | "NOT_LIVE" | "SOLD_OUT" | "PHONE" | "BUSY" | "RATE" | "HIDDEN" };

async function ip(): Promise<string> {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "local";
}

export async function openChestAction(dropSlug: string, phone: string): Promise<ChestOutcome> {
  if (!(await hasLabAccess())) return { ok: false, reason: "HIDDEN" };
  const key = phoneKey(phone);
  if (!key) return { ok: false, reason: "PHONE" };
  const who = await ip();
  if (
    !consumeRateLimit({ scope: "chest-ip", identity: who, max: 12, windowMs: 10 * 60_000 }).allowed ||
    !consumeRateLimit({ scope: "chest-phone", identity: key, max: 6, windowMs: 10 * 60_000 }).allowed
  ) {
    return { ok: false, reason: "RATE" };
  }
  const ipHash = createHash("sha256").update(`${process.env.AUTH_SECRET ?? ""}:${who}`).digest("hex").slice(0, 24);
  const r = await claimChest({ dropSlug: String(dropSlug).slice(0, 60), phoneKey: key, ipHash });
  if (!r.ok) return r;
  const jar = await cookies();
  jar.set(WALLET_COOKIE, signValue("wallet", key, 30), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/lab",
    maxAge: 30 * 86_400,
  });
  return { ...r, campaign: { ...r.campaign, endsAt: r.campaign.endsAt?.toISOString() ?? null } };
}

export type CouponQuoteView =
  | { ok: true; code: string; discount: number; freeShipping: boolean; eligibleSubtotal: number; currency: string }
  | { ok: false; message: string };

/** Request form check (lab only until launch): what does this code give this cart and phone? */
export async function quoteCouponAction(input: {
  code: string;
  phone: string;
  lines: Array<{ productId: string; quantity: number }>;
  shippingCost: number | null;
  locale: "ar" | "en";
}): Promise<CouponQuoteView> {
  const { isCouponsLaunched } = await import("@/lib/coupons/lab");
  const { quoteCoupon } = await import("@/lib/coupons/service");
  const { refusalMessage } = await import("@/lib/coupons/copy");
  const locale = input.locale === "en" ? "en" : "ar";
  if (!(await hasLabAccess()) && !(await isCouponsLaunched())) return { ok: false, message: refusalMessage("NOT_FOUND", locale) };
  const who = await ip();
  if (!consumeRateLimit({ scope: "coupon-quote", identity: who, max: 20, windowMs: 10 * 60_000 }).allowed) {
    return { ok: false, message: refusalMessage("RATE_LIMITED", locale) };
  }
  const lines = (Array.isArray(input.lines) ? input.lines : [])
    .slice(0, 50)
    .map((l) => ({ productId: String(l.productId), quantity: Math.max(1, Math.min(99, Math.trunc(Number(l.quantity) || 1))) }));
  const q = await quoteCoupon({
    code: String(input.code).slice(0, 40),
    phone: String(input.phone ?? "").slice(0, 40) || null,
    lines,
    shippingCost: typeof input.shippingCost === "number" ? input.shippingCost : null,
  });
  if (!q.ok) {
    return { ok: false, message: refusalMessage(q.code, locale, { ...q.detail, currency: q.currency ?? "USD" }) };
  }
  return { ok: true, code: q.codeText, discount: q.discount, freeShipping: q.freeShipping, eligibleSubtotal: q.eligibleSubtotal, currency: q.currency ?? "USD" };
}
