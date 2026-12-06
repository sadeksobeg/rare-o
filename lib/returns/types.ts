/** Additive status set — new codes appended; existing codes kept. */
export const RETURN_REQUEST_STATUSES = [
  "PENDING",
  "AWAITING_INFO",
  "UNDER_REVIEW",
  "APPROVED",
  "AWAITING_ITEM",
  "REPLACEMENT_PENDING",
  "REFUNDED",
  "REJECTED",
  "COMPLETED",
  "CANCELLED",
] as const;

export type ReturnRequestStatus = (typeof RETURN_REQUEST_STATUSES)[number];

export const RETURN_CLAIM_KINDS = [
  "CHANGE_OF_MIND",
  "DEFECT",
  "NOT_AS_DESCRIBED",
] as const;

export type ReturnClaimKind = (typeof RETURN_CLAIM_KINDS)[number];

export const RETURN_SHIPPING_PAYERS = ["customer", "merchant", "shared"] as const;
export type ReturnShippingPayer = (typeof RETURN_SHIPPING_PAYERS)[number];

export type ReturnPolicyCopy = {
  introAr: string;
  introEn: string;
  defectCoverAr: string;
  defectCoverEn: string;
  changeOfMindAr: string;
  changeOfMindEn: string;
  remedyAr: string;
  remedyEn: string;
  misuseAr: string;
  misuseEn: string;
  expertAr: string;
  expertEn: string;
  forceMajeureAr: string;
  forceMajeureEn: string;
  conditionAr: string;
  conditionEn: string;
  packagingAr: string;
  packagingEn: string;
  accessoriesAr: string;
  accessoriesEn: string;
  returnShippingPayer: ReturnShippingPayer;
  returnShippingAr: string;
  returnShippingEn: string;
  responseSlaDays: number;
  responseSlaAr: string;
  responseSlaEn: string;
  noteAr: string;
  noteEn: string;
};

export type ReturnTierView = {
  id: string;
  minUsd: number;
  maxUsd: number | null;
  windowDays: number;
  sortOrder: number;
  active: boolean;
  labelAr: string;
  labelEn: string;
};

/** Seeded bands step up then cap at 14 days (owner 2026-12-05). */
export const RETURN_TIER_DIRECTION = "step_up_cap_14" as const;

export type ResolvedReturnPolicy = {
  /** Global switch off or load failure → hide everything. */
  showPanel: boolean;
  enabled: boolean;
  productExcluded: boolean;
  /** Always true when showPanel and not excluded for change-of-mind messaging. */
  defectCovered: boolean;
  changeOfMindEligible: boolean;
  windowDays: number;
  tier: ReturnTierView | null;
  copy: ReturnPolicyCopy;
  tierDirection: typeof RETURN_TIER_DIRECTION;
};

export type ReturnPolicyPurchaseSnapshot = {
  capturedAt: string;
  enabled: boolean;
  responseSlaDays: number;
  returnShippingPayer: string;
  remedy: "matching_replacement";
  paidBasis: "line_unit_snapshot";
  /** Coupons not live — paid = line snapshot until coupon engine ships. */
  couponsLive: false;
  tierDirection: typeof RETURN_TIER_DIRECTION;
  tiers: {
    id: string;
    minUsd: number;
    maxUsd: number | null;
    windowDays: number;
  }[];
  lines: {
    productId: string | null;
    unitPriceUsd: number;
    changeOfMindWindowDays: number;
    returnsExcluded: boolean;
  }[];
  copy: ReturnPolicyCopy;
};
