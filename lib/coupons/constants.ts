export const COUPON_CATEGORIES = ["welcome", "newyear", "vip", "support", "shipping", "seasonal", "drop"] as const;
export type CouponCategory = (typeof COUPON_CATEGORIES)[number];

export const COUPON_TYPES = ["percent", "fixed", "free_shipping"] as const;
export type CouponType = (typeof COUPON_TYPES)[number];

export const COUPON_SCOPES = ["all", "categories", "products"] as const;
export type CouponScope = (typeof COUPON_SCOPES)[number];

export const COUPON_STATUSES = ["draft", "pending", "active", "paused", "rejected", "archived"] as const;
export type CouponStatus = (typeof COUPON_STATUSES)[number];

export const COUPON_TEMPLATES = ["ticket", "mihrab", "rosette", "band", "seal"] as const;
export type CouponTemplate = (typeof COUPON_TEMPLATES)[number];

export const COUPON_THEMES = ["night", "ivory", "plum"] as const;
export type CouponTheme = (typeof COUPON_THEMES)[number];

export const DROP_RARITIES = ["common", "rare", "epic", "legendary"] as const;
export type DropRarity = (typeof DROP_RARITIES)[number];

/** Status as the team reads it: the stored status plus the date window and the limit. */
export type CouponLiveState = CouponStatus | "scheduled" | "expired" | "exhausted";

export const LABELS = {
  category: {
    welcome: { ar: "ترحيب", en: "Welcome" },
    newyear: { ar: "رأس السنة", en: "New Year" },
    vip: { ar: "VIP", en: "VIP" },
    support: { ar: "تعويض دعم", en: "Support credit" },
    shipping: { ar: "شحن", en: "Shipping" },
    seasonal: { ar: "موسمي", en: "Seasonal" },
    drop: { ar: "خزائن", en: "Chests" },
  },
  type: {
    percent: { ar: "نسبة مئوية", en: "Percentage" },
    fixed: { ar: "مبلغ ثابت", en: "Fixed amount" },
    free_shipping: { ar: "شحن مجاني", en: "Free shipping" },
  },
  scope: {
    all: { ar: "كل المنتجات", en: "Every product" },
    categories: { ar: "فئات محددة", en: "Chosen categories" },
    products: { ar: "منتجات محددة", en: "Chosen products" },
  },
  state: {
    draft: { ar: "مسودة", en: "Draft" },
    pending: { ar: "بانتظار الاعتماد", en: "Awaiting approval" },
    active: { ar: "نشط", en: "Active" },
    paused: { ar: "موقوف", en: "Paused" },
    rejected: { ar: "مرفوض", en: "Rejected" },
    archived: { ar: "مؤرشف", en: "Archived" },
    scheduled: { ar: "مجدول", en: "Scheduled" },
    expired: { ar: "منتهٍ", en: "Expired" },
    exhausted: { ar: "مستنفد", en: "Used up" },
  },
  template: {
    ticket: { ar: "التذكرة الكبرى", en: "Grand ticket" },
    mihrab: { ar: "المحراب", en: "Mihrab" },
    rosette: { ar: "الشمسية", en: "Rosette" },
    band: { ar: "الشريط", en: "Band" },
    seal: { ar: "الختم", en: "Seal" },
  },
  theme: {
    night: { ar: "الليل", en: "Night" },
    ivory: { ar: "العاج", en: "Ivory" },
    plum: { ar: "البنفسجي", en: "Plum" },
  },
  rarity: {
    common: { ar: "عادي", en: "Common" },
    rare: { ar: "نادر", en: "Rare" },
    epic: { ar: "ملحمي", en: "Epic" },
    legendary: { ar: "أسطوري", en: "Legendary" },
  },
} as const;

export function isOneOf<T extends readonly string[]>(list: T, v: unknown): v is T[number] {
  return typeof v === "string" && (list as readonly string[]).includes(v);
}
