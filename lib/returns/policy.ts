import type {
  ResolvedReturnPolicy,
  ReturnPolicyCopy,
  ReturnPolicyPurchaseSnapshot,
  ReturnTierView,
} from "@/lib/returns/types";
import { RETURN_TIER_DIRECTION } from "@/lib/returns/types";

export const DEFAULT_RETURN_COPY: ReturnPolicyCopy = {
  introAr:
    "مدة «تغيير الرأي» تعتمد على قيمة القطعة بالدولار. التالف أو غير المطابق للوصف يُقبل دائماً ضمن شروط الفحص.",
  introEn:
    "The change-of-mind window depends on the piece’s USD price. Damage or items not as described are always considered under inspection terms.",
  defectCoverAr:
    "القطعة التالفة عند الاستلام أو غير المطابقة للوصف تُقبل دائماً بعد الفحص — بغض النظر عن السعر.",
  defectCoverEn:
    "A piece damaged on delivery or not as described is always considered after inspection — regardless of price.",
  changeOfMindAr:
    "نافذة «تغيير الرأي» اختيارية وتتدرّج حسب السعر المدفوع؛ تحت 100$ لا تتوفر هذه النافذة.",
  changeOfMindEn:
    "The optional change-of-mind window follows the paid USD amount; under $100 that window is not offered.",
  remedyAr:
    "عند ثبوت الحق نستبدل القطعة بقطعة بديلة مطابقة — دون استرداد إلكتروني عبر البوابة.",
  remedyEn:
    "When a right is confirmed, we replace the piece with a matching alternative — no electronic gateway refund.",
  misuseAr:
    "لا يشمل سوء الاستخدام أو سوء الحفظ، مثل التعرض لحرارة مباشرة أو رطوبة عالية.",
  misuseEn:
    "Misuse or poor storage is not covered — for example direct heat or high humidity.",
  expertAr: "في حال الشك يعود القرار لخبرائنا بعد فحص القطعة.",
  expertEn: "If there is doubt, our experts decide after inspecting the piece.",
  forceMajeureAr: "لا تغطي السياسة الكوارث والأحداث الطبيعية والحروب.",
  forceMajeureEn: "Disasters, natural events, and wars are not covered.",
  conditionAr:
    "لتغيير الرأي: يُشترط الحالة الأصلية دون استعمال ظاهر، مع فحص عند الاستلام. أي تلف ناتج عن الاستعمال قد يُرفض أو يُخصم من قيمة الاستبدال.",
  conditionEn:
    "For change-of-mind: original unused condition is required, with inspection on receipt. Use damage may be refused or deducted from the replacement value.",
  packagingAr:
    "يُفضَّل التغليف الأصلي أو تغليف آمن مماثل يحمي آلة هشة، مع تأمين شحن مناسب.",
  packagingEn:
    "Original or equivalent safe packing for a fragile instrument is required, with adequate shipping insurance.",
  accessoriesAr: "يجب إرجاع كل الملحقات المرفقة مع القطعة.",
  accessoriesEn: "All accessories supplied with the piece must be returned.",
  returnShippingPayer: "customer",
  returnShippingAr:
    "يتحمل المشتري شحن الإرجاع مع تأمين كافٍ ما لم يتّفق خلاف ذلك كتابةً.",
  returnShippingEn:
    "The buyer bears return shipping with adequate insurance unless otherwise agreed in writing.",
  responseSlaDays: 3,
  responseSlaAr: "نرد على طلب الإرجاع خلال مهلة العمل المذكورة في السياسة.",
  responseSlaEn: "We respond to return requests within the stated business-day SLA.",
  noteAr:
    "تُحسب نافذة تغيير الرأي من تاريخ تأكيد التسليم. يلزم رقم طلب التجزئة مع رقم الهاتف المسجّل.",
  noteEn:
    "The change-of-mind window starts on confirmed delivery. A retail order number and the registered phone are required.",
};

/** Seeded bands: higher paid USD → longer change-of-mind window (owner choice). */
export const DEFAULT_RETURN_TIERS: Omit<ReturnTierView, "id">[] = [
  { minUsd: 0, maxUsd: 99.99, windowDays: 0, sortOrder: 10, active: true, labelAr: "أقل من 100$", labelEn: "Under $100" },
  { minUsd: 100, maxUsd: 150, windowDays: 4, sortOrder: 20, active: true, labelAr: "100–150$", labelEn: "$100–150" },
  { minUsd: 151, maxUsd: 210, windowDays: 7, sortOrder: 30, active: true, labelAr: "151–210$", labelEn: "$151–210" },
  { minUsd: 211, maxUsd: 400, windowDays: 15, sortOrder: 40, active: true, labelAr: "211–400$", labelEn: "$211–400" },
  { minUsd: 401, maxUsd: 700, windowDays: 20, sortOrder: 50, active: true, labelAr: "401–700$", labelEn: "$401–700" },
  // Owner choice 2026-12-05: cap top band at 14 days (EU-aligned), not 30.
  { minUsd: 701, maxUsd: null, windowDays: 14, sortOrder: 60, active: true, labelAr: "701$ فأكثر", labelEn: "$701+" },
];

function num(n: unknown): number {
  const v = typeof n === "number" ? n : Number(n);
  return Number.isFinite(v) ? v : NaN;
}

/** Round money to 2 decimals for band edges (99.994 → 99.99, 100.001 → 100.00). */
export function roundUsd(price: number): number {
  if (!Number.isFinite(price)) return NaN;
  return Number(price.toFixed(2));
}

/** Inclusive band match after USD rounding: min <= price <= max (or no max). */
export function findReturnTier(
  priceUsd: number,
  tiers: ReturnTierView[]
): ReturnTierView | null {
  const price = roundUsd(priceUsd);
  if (!Number.isFinite(price) || price < 0) return null;
  const active = tiers
    .filter((t) => t.active)
    .slice()
    .sort((a, b) => a.sortOrder - b.sortOrder || a.minUsd - b.minUsd);
  for (const t of active) {
    if (price < t.minUsd) continue;
    if (t.maxUsd != null && price > t.maxUsd) continue;
    return t;
  }
  return null;
}

export function resolveReturnPolicy(input: {
  priceUsd: number | null | undefined;
  enabled?: boolean;
  productExcluded?: boolean;
  copy?: Partial<ReturnPolicyCopy> | null;
  tiers: ReturnTierView[];
}): ResolvedReturnPolicy {
  const copy: ReturnPolicyCopy = {
    ...DEFAULT_RETURN_COPY,
    ...(input.copy ?? {}),
    returnShippingPayer:
      (input.copy?.returnShippingPayer as ReturnPolicyCopy["returnShippingPayer"]) ||
      DEFAULT_RETURN_COPY.returnShippingPayer,
    responseSlaDays:
      input.copy?.responseSlaDays ?? DEFAULT_RETURN_COPY.responseSlaDays,
  };
  const enabled = input.enabled === true;
  const productExcluded = Boolean(input.productExcluded);
  const price = input.priceUsd == null ? null : num(input.priceUsd);

  if (!enabled) {
    return {
      showPanel: false,
      enabled: false,
      productExcluded,
      defectCovered: false,
      changeOfMindEligible: false,
      windowDays: 0,
      tier: null,
      copy,
      tierDirection: RETURN_TIER_DIRECTION,
    };
  }

  if (productExcluded) {
    return {
      showPanel: true,
      enabled: true,
      productExcluded: true,
      defectCovered: true,
      changeOfMindEligible: false,
      windowDays: 0,
      tier: null,
      copy,
      tierDirection: RETURN_TIER_DIRECTION,
    };
  }

  if (price == null || !Number.isFinite(price)) {
    return {
      showPanel: true,
      enabled: true,
      productExcluded: false,
      defectCovered: true,
      changeOfMindEligible: false,
      windowDays: 0,
      tier: null,
      copy,
      tierDirection: RETURN_TIER_DIRECTION,
    };
  }

  const tier = findReturnTier(price, input.tiers);
  const windowDays = tier?.windowDays ?? 0;
  const changeOfMindEligible = Boolean(tier && windowDays > 0);

  return {
    showPanel: true,
    enabled: true,
    productExcluded: false,
    defectCovered: true,
    changeOfMindEligible,
    windowDays: changeOfMindEligible ? windowDays : 0,
    tier: tier ?? null,
    copy,
    tierDirection: RETURN_TIER_DIRECTION,
  };
}

export function buildPurchaseSnapshot(input: {
  enabled: boolean;
  copy: ReturnPolicyCopy;
  tiers: ReturnTierView[];
  lines: {
    productId: string | null;
    unitPriceUsd: number;
    returnsExcluded?: boolean;
  }[];
}): ReturnPolicyPurchaseSnapshot {
  return {
    capturedAt: new Date().toISOString(),
    enabled: input.enabled,
    responseSlaDays: input.copy.responseSlaDays,
    returnShippingPayer: input.copy.returnShippingPayer,
    remedy: "matching_replacement",
    paidBasis: "line_unit_snapshot",
    couponsLive: false,
    tierDirection: RETURN_TIER_DIRECTION,
    tiers: input.tiers.map((t) => ({
      id: t.id,
      minUsd: t.minUsd,
      maxUsd: t.maxUsd,
      windowDays: t.windowDays,
    })),
    lines: input.lines.map((l) => {
      const excluded = Boolean(l.returnsExcluded);
      const resolved = resolveReturnPolicy({
        priceUsd: l.unitPriceUsd,
        enabled: input.enabled && !excluded,
        productExcluded: excluded,
        copy: input.copy,
        tiers: input.tiers,
      });
      return {
        productId: l.productId,
        unitPriceUsd: roundUsd(l.unitPriceUsd),
        changeOfMindWindowDays: resolved.changeOfMindEligible
          ? resolved.windowDays
          : 0,
        returnsExcluded: excluded,
      };
    }),
    copy: input.copy,
  };
}

export function windowBoundsFromDelivery(
  deliveredAt: Date,
  windowDays: number
): { startsAt: Date; endsAt: Date } {
  const startsAt = new Date(deliveredAt);
  const endsAt = new Date(deliveredAt);
  endsAt.setUTCDate(endsAt.getUTCDate() + Math.max(0, windowDays));
  return { startsAt, endsAt };
}

export function pickReturnCopy(
  copy: ReturnPolicyCopy,
  locale: "ar" | "en"
): {
  intro: string;
  defectCover: string;
  changeOfMind: string;
  remedy: string;
  misuse: string;
  expert: string;
  forceMajeure: string;
  condition: string;
  packaging: string;
  accessories: string;
  returnShipping: string;
  responseSla: string;
  note: string;
} {
  const ar = locale === "ar";
  return {
    intro: ar ? copy.introAr : copy.introEn,
    defectCover: ar ? copy.defectCoverAr : copy.defectCoverEn,
    changeOfMind: ar ? copy.changeOfMindAr : copy.changeOfMindEn,
    remedy: ar ? copy.remedyAr : copy.remedyEn,
    misuse: ar ? copy.misuseAr : copy.misuseEn,
    expert: ar ? copy.expertAr : copy.expertEn,
    forceMajeure: ar ? copy.forceMajeureAr : copy.forceMajeureEn,
    condition: ar ? copy.conditionAr : copy.conditionEn,
    packaging: ar ? copy.packagingAr : copy.packagingEn,
    accessories: ar ? copy.accessoriesAr : copy.accessoriesEn,
    returnShipping: ar ? copy.returnShippingAr : copy.returnShippingEn,
    responseSla: ar ? copy.responseSlaAr : copy.responseSlaEn,
    note: ar ? copy.noteAr : copy.noteEn,
  };
}
