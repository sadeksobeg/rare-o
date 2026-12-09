/**
 * Pure coupon rules: no database, no clock of its own. The service loads the
 * rows and passes them here, so every rule is testable on its own.
 * Checks run in a fixed order and stop at the first refusal (docs/coupons/STUDY.md §6).
 */
import type { CouponScope, CouponType } from "@/lib/coupons/constants";

export type EngineCampaign = {
  id: string;
  type: CouponType;
  value: number;
  maxDiscount: number | null;
  currency: string;
  minSubtotal: number | null;
  scope: CouponScope;
  scopeIds: string[];
  excludeSale: boolean;
  eligibility: "everyone" | "assigned";
  usageLimit: number | null;
  perPhoneLimit: number;
  usedCount: number;
  startsAt: Date | null;
  endsAt: Date | null;
  status: string;
};

export type EngineCode = {
  id: string;
  code: string;
  phoneKey: string | null;
  maxUses: number | null;
  usedCount: number;
  revokedAt: Date | null;
};

export type EngineLine = {
  productId: string;
  categoryId: string;
  unitPrice: number;
  quantity: number;
  /** compare-at above the price: the piece is already on sale */
  onSale: boolean;
};

export type EngineContext = {
  now: Date;
  phoneKey: string | null;
  /** phone appears in the campaign's assignment list */
  phoneAssigned: boolean;
  /** this phone's held + confirmed uses of the campaign */
  phoneUses: number;
  lines: EngineLine[];
  currency: string;
  shippingCost: number | null;
};

export type RefusalCode =
  | "NOT_FOUND"
  | "NOT_ACTIVE"
  | "NOT_STARTED"
  | "EXPIRED"
  | "EXHAUSTED"
  | "CODE_USED"
  | "PHONE_REQUIRED"
  | "OTHER_PHONE"
  | "PHONE_LIMIT"
  | "NO_ELIGIBLE"
  | "ONLY_SALE"
  | "MIN_SUBTOTAL"
  | "CURRENCY";

export type EngineResult =
  | {
      ok: true;
      discount: number;
      freeShipping: boolean;
      eligibleSubtotal: number;
      allocation: Array<{ productId: string; amount: number }>;
    }
  | { ok: false; code: RefusalCode; detail?: { startsAt?: Date; missing?: number } };

const cents = (n: number) => Math.round(n * 100) / 100;

export function liveState(
  c: Pick<EngineCampaign, "status" | "startsAt" | "endsAt" | "usageLimit" | "usedCount">,
  now: Date
): "draft" | "pending" | "active" | "paused" | "rejected" | "archived" | "scheduled" | "expired" | "exhausted" {
  if (c.status !== "active") return c.status as "draft";
  if (c.endsAt && c.endsAt <= now) return "expired";
  if (c.usageLimit != null && c.usedCount >= c.usageLimit) return "exhausted";
  if (c.startsAt && c.startsAt > now) return "scheduled";
  return "active";
}

/** Lines the campaign's scope covers, before the sale rule. */
function inScope(c: EngineCampaign, l: EngineLine): boolean {
  if (c.scope === "products") return c.scopeIds.includes(l.productId);
  if (c.scope === "categories") return c.scopeIds.includes(l.categoryId);
  return true;
}

/** Spread the discount over the eligible lines by value, in cents; the remainder lands on the last line. */
export function allocate(
  lines: Array<{ productId: string; total: number }>,
  discount: number
): Array<{ productId: string; amount: number }> {
  const sum = lines.reduce((s, l) => s + l.total, 0);
  if (sum <= 0 || discount <= 0) return [];
  let given = 0;
  return lines.map((l, i) => {
    const amount = i === lines.length - 1 ? cents(discount - given) : cents((discount * l.total) / sum);
    given = cents(given + amount);
    return { productId: l.productId, amount };
  });
}

export function evaluate(
  campaign: EngineCampaign | null,
  code: EngineCode | null,
  ctx: EngineContext
): EngineResult {
  // 1. the code exists and was not withdrawn
  if (!campaign || !code || code.revokedAt) return { ok: false, code: "NOT_FOUND" };
  // 2. approved and running
  if (campaign.status !== "active") return { ok: false, code: "NOT_ACTIVE" };
  // 3. date window
  if (campaign.startsAt && campaign.startsAt > ctx.now) {
    return { ok: false, code: "NOT_STARTED", detail: { startsAt: campaign.startsAt } };
  }
  if (campaign.endsAt && campaign.endsAt <= ctx.now) return { ok: false, code: "EXPIRED" };
  // 4. campaign total
  if (campaign.usageLimit != null && campaign.usedCount >= campaign.usageLimit) {
    return { ok: false, code: "EXHAUSTED" };
  }
  // 5. this code's own uses
  if (code.maxUses != null && code.usedCount >= code.maxUses) return { ok: false, code: "CODE_USED" };
  // 6. who may use it
  if ((code.phoneKey || campaign.eligibility === "assigned") && !ctx.phoneKey) {
    return { ok: false, code: "PHONE_REQUIRED" };
  }
  if (code.phoneKey && code.phoneKey !== ctx.phoneKey) return { ok: false, code: "OTHER_PHONE" };
  if (!code.phoneKey && campaign.eligibility === "assigned" && !ctx.phoneAssigned) {
    return { ok: false, code: "OTHER_PHONE" };
  }
  // 7. per phone
  if (ctx.phoneKey && ctx.phoneUses >= campaign.perPhoneLimit) return { ok: false, code: "PHONE_LIMIT" };
  // 11 (early): the money must be in the campaign's currency
  if (ctx.currency !== campaign.currency) return { ok: false, code: "CURRENCY" };
  // 8. scope
  const scoped = ctx.lines.filter((l) => inScope(campaign, l));
  if (scoped.length === 0) return { ok: false, code: "NO_ELIGIBLE" };
  // 9. sale pieces
  const eligible = campaign.excludeSale ? scoped.filter((l) => !l.onSale) : scoped;
  if (eligible.length === 0) return { ok: false, code: "ONLY_SALE" };
  const eligibleSubtotal = cents(eligible.reduce((s, l) => s + l.unitPrice * l.quantity, 0));
  // 10. minimum, measured on the eligible pieces only
  if (campaign.minSubtotal != null && eligibleSubtotal < campaign.minSubtotal) {
    return { ok: false, code: "MIN_SUBTOTAL", detail: { missing: cents(campaign.minSubtotal - eligibleSubtotal) } };
  }

  if (campaign.type === "free_shipping") {
    const discount = ctx.shippingCost != null ? cents(Math.max(0, ctx.shippingCost)) : 0;
    return { ok: true, discount, freeShipping: true, eligibleSubtotal, allocation: [] };
  }

  let discount =
    campaign.type === "percent"
      ? cents((eligibleSubtotal * Math.min(100, Math.max(0, campaign.value))) / 100)
      : cents(Math.min(Math.max(0, campaign.value), eligibleSubtotal));
  if (campaign.maxDiscount != null) discount = Math.min(discount, cents(campaign.maxDiscount));
  discount = Math.min(discount, eligibleSubtotal);

  const allocation = allocate(
    eligible.map((l) => ({ productId: l.productId, total: l.unitPrice * l.quantity })),
    discount
  );
  return { ok: true, discount, freeShipping: false, eligibleSubtotal, allocation };
}

/** Readable, unambiguous codes: no 0/O, 1/I/L. */
const CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

export function randomCode(prefix: string, rand: (max: number) => number): string {
  const block = () => Array.from({ length: 4 }, () => CODE_ALPHABET[rand(CODE_ALPHABET.length)]).join("");
  const p = normalizeCode(prefix).slice(0, 8);
  return `${p ? `${p}-` : ""}${block()}-${block()}`;
}

/** What the customer typed → what we store: upper-case, no spaces, Arabic digits folded. */
export function normalizeCode(raw: string): string {
  return raw
    .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)))
    .replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)))
    .toUpperCase()
    .replace(/[^A-Z0-9-]/g, "")
    .slice(0, 24);
}

export function isValidCustomCode(code: string): boolean {
  return /^[A-Z0-9][A-Z0-9-]{2,22}[A-Z0-9]$/.test(code);
}
