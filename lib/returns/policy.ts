import type {
  ResolvedReturnPolicy,
  ReturnPolicyCopy,
  ReturnPolicyPurchaseSnapshot,
  ReturnTierView,
} from "@/lib/returns/types";
import { RETURN_TIER_DIRECTION } from "@/lib/returns/types";

export const DEFAULT_RETURN_COPY: ReturnPolicyCopy = {
  introAr:
    "تنطبق هذه السياسة على طلبات الشراء بالتجزئة. طلبات الجملة والتجّار لها شروط منفصلة. التالف أو غير المطابق يُقبل دائماً ضمن شروط الفحص؛ ونافذة «تغيير الرأي» تتدرّج حسب السعر المدفوع.",
  introEn:
    "This policy applies to retail purchases. Wholesale and trader orders have separate terms. Damage or items not as described are always considered under inspection terms; change-of-mind windows follow paid price.",
  defectCoverAr:
    "إذا وصلتك قطعة تالفة أو تختلف عن وصفها، تواصل معنا خلال 7 أيام من الاستلام مع صور واضحة للقطعة والتغليف. بعد التحقق نعرض الاستبدال أو الإصلاح أو الاسترداد الكامل، ونتحمل كلفة شحن الإرجاع في هذه الحالة. لا تؤثر هذه السياسة في أي حقوق قانونية تثبت لك بموجب القانون المعمول به في بلدك.",
  defectCoverEn:
    "If a piece arrives damaged or not as described, contact us within 7 days of delivery with clear photos of the piece and packaging. After verification we offer replacement, repair, or a full refund, and we cover return shipping in that case. This policy does not limit any consumer rights you have under the law of your country.",
  changeOfMindAr:
    "يمكنك إرجاع القطعة دون إبداء سبب خلال 14 يوماً من تأكيد التسليم عندما يكون السعر المدفوع 100$ فأكثر. تحت 100$ لا تتوفر نافذة تغيير الرأي (يبقى غطاء التلف/عدم المطابقة). مدد تغيير الرأي التجارية لا تمنع حقوق المستهلك القانونية في بلدك.",
  changeOfMindEn:
    "You may return the piece without giving a reason within 14 days of confirmed delivery when the paid price is $100 or more. Under $100 there is no change-of-mind window (defect / not-as-described cover still applies). Commercial change-of-mind windows do not override legal consumer rights in your country.",
  remedyAr:
    "عند ثبوت الحق نستبدل القطعة بقطعة مطابقة أو نصلحها أو نرد المبلغ المدفوع على القطعة بوسيلة الدفع نفسها — دون استرداد إلكتروني عبر بوابة الموقع.",
  remedyEn:
    "When a right is confirmed we replace with a matching piece, repair, or refund the amount paid for the piece by the same payment method — no electronic gateway refund through the site.",
  misuseAr:
    "لا يشمل سوء الاستخدام أو سوء الحفظ (مثل الحرارة المباشرة والرطوبة العالية)، ولا الكوارث والحروب. الأوتار والريش بعد فتح عبواتها غير قابلة للإرجاع إلا إذا كانت تالفة.",
  misuseEn:
    "Misuse or poor storage (e.g. direct heat or high humidity) is not covered, nor are disasters or wars. Strings and picks after their packs are opened are non-returnable unless defective.",
  expertAr:
    "في حال الشك يعود القرار لخبرائنا بعد فحص القطعة، مع إطلاعك على تقرير وصور عند الخصم أو الرفض بسبب نقص القيمة.",
  expertEn:
    "If there is doubt, our experts decide after inspection, and we share a report and photos when deducting or refusing for diminished value.",
  forceMajeureAr: "لا تغطي السياسة الكوارث والأحداث الطبيعية والحروب.",
  forceMajeureEn: "Disasters, natural events, and wars are not covered.",
  conditionAr:
    "لتغيير الرأي: الحالة الأصلية دون استعمال أو آثار عزف أو خدوش أو تعديل، مع السماح بالفحص اللازم للتأكد من المواصفات. الاستعمال الذي ينقص القيمة قد يُخصم أو يُرفض الإرجاع.",
  conditionEn:
    "For change-of-mind: original condition without playing wear, scratches, or alteration; reasonable inspection to verify specs is allowed. Use that reduces value may be deducted or refused.",
  packagingAr:
    "أرجع القطعة بتغليفها الأصلي وجميع ملحقاتها ومستنداتها. نوصي بشحن مؤمَّن وتغليف مزدوج، ونحتفظ بحق رفض تلف ناتج عن سوء التغليف.",
  packagingEn:
    "Return the piece in original packaging with all accessories and documents. We recommend insured double packing and may refuse damage from poor packing.",
  accessoriesAr: "يجب إرجاع كل الملحقات والمستندات المرفقة مع القطعة.",
  accessoriesEn: "All accessories and documents supplied with the piece must be returned.",
  returnShippingPayer: "customer",
  returnShippingAr:
    "في تغيير الرأي يتحمل المشتري شحن الإرجاع مع تأمين كافٍ. في التلف أو عدم المطابقة تُسترد كلفة الشحن الأصلية ونتحمل شحن الإرجاع.",
  returnShippingEn:
    "For change-of-mind the buyer bears insured return shipping. For damage or not-as-described we refund original shipping and cover the return shipment.",
  responseSlaDays: 3,
  responseSlaAr:
    "نرد على طلب الإرجاع خلال 3 أيام عمل، ونفحص القطعة عند وصولها خلال 3 أيام عمل.",
  responseSlaEn:
    "We respond to return requests within 3 business days and inspect the piece within 3 business days of arrival.",
  noteAr:
    "تُحسب نافذة تغيير الرأي من تاريخ تأكيد التسليم. يلزم رقم طلب التجزئة ورقم الهاتف المسجّل. القطع المصنوعة حسب الطلب أو المنقوشة مستثناة من تغيير الرأي (يبقى غطاء التلف/عدم المطابقة). مدد تغيير الرأي في هذه السياسة لا تمنع أي حقوق قانونية للمستهلك في بلده.",
  noteEn:
    "The change-of-mind window starts on confirmed delivery. A retail order number and registered phone are required. Made-to-order or engraved pieces are excluded from change-of-mind (defect cover remains). Change-of-mind windows in this policy do not limit legal consumer rights in your country.",
};

/** Owner/evaluator 2026-12-06: only 0 and 14 — under $100 none; ≥$100 = 14 days (EU-aligned). */
export const DEFAULT_RETURN_TIERS: Omit<ReturnTierView, "id">[] = [
  {
    minUsd: 0,
    maxUsd: 99.99,
    windowDays: 0,
    sortOrder: 10,
    active: true,
    labelAr: "أقل من 100$",
    labelEn: "Under $100",
  },
  {
    minUsd: 100,
    maxUsd: null,
    windowDays: 14,
    sortOrder: 20,
    active: true,
    labelAr: "100$ فأكثر",
    labelEn: "$100+",
  },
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
  /** Product-level override; null/undefined = use tier. Ignored when excluded. */
  customWindowDays?: number | null;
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
  const custom =
    input.customWindowDays == null || !Number.isFinite(input.customWindowDays)
      ? null
      : Math.max(0, Math.floor(Number(input.customWindowDays)));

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

  if (custom != null) {
    const changeOfMindEligible = custom > 0;
    return {
      showPanel: true,
      enabled: true,
      productExcluded: false,
      defectCovered: true,
      changeOfMindEligible,
      windowDays: changeOfMindEligible ? custom : 0,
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
    customWindowDays?: number | null;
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
        customWindowDays: l.customWindowDays,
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
