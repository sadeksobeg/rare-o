import { getDictionary } from "@/lib/i18n/dictionaries";

export type CopySectionId =
  | "brand"
  | "nav"
  | "home"
  | "catalog"
  | "offers"
  | "product"
  | "cart"
  | "request"
  | "contact"
  | "privacy"
  | "terms"
  | "seo"
  | "shipping_ui"
  | "common_public";

export type CopyRow = {
  section: CopySectionId;
  key: string;
  ar: string;
  en: string;
};

export const COPY_SECTION_TITLES: Record<CopySectionId, { ar: string; en: string }> = {
  brand: { ar: "العلامة", en: "Brand" },
  nav: { ar: "شريط التنقل", en: "Navigation" },
  home: { ar: "الصفحة الرئيسية", en: "Home" },
  catalog: { ar: "الكتالوج", en: "Catalog" },
  offers: { ar: "العروض", en: "Offers" },
  product: { ar: "صفحة المنتج", en: "Product page" },
  cart: { ar: "قائمة الطلب", en: "Request list" },
  request: { ar: "إرسال الطلب", en: "Submit request" },
  contact: { ar: "تواصل", en: "Contact" },
  privacy: { ar: "الخصوصية", en: "Privacy" },
  terms: { ar: "الشروط", en: "Terms" },
  seo: { ar: "عناوين البحث (SEO)", en: "SEO titles" },
  shipping_ui: { ar: "حاسبة الشحن", en: "Shipping calculator" },
  common_public: { ar: "عبارات عامة", en: "Shared phrases" },
};

const PUBLIC_SECTIONS = [
  "nav",
  "home",
  "catalog",
  "offers",
  "product",
  "cart",
  "request",
  "contact",
  "privacy",
  "terms",
  "seo",
] as const;

const COMMON_PUBLIC_KEYS = new Set([
  "language",
  "loading",
  "close",
  "errorTitle",
  "errorBody",
  "errorRetry",
  "errorNotFound",
  "errorForbidden",
  "errorSession",
  "errorOffline",
  "backOnline",
  "toastDismiss",
]);

const INLINE_SHIPPING: Omit<CopyRow, "section">[] = [
  {
    key: "shipping.page.title",
    ar: "كم يكلّف شحن عودك؟",
    en: "What will it cost to ship your oud?",
  },
  {
    key: "shipping.page.lead",
    ar: "اختر الوجهة وعدد الأعواد. داخل سوريا يُحسب الشحن لكل قطعة حسب الطريقة (باص، بابل، المفتي). للدول يُحسب حسب الوزن. لا تحتاج سلة.",
    en: "Pick a destination and the number of ouds. Inside Syria shipping is per piece by method (bus, Babel, Al-Mufti). Abroad it is by weight. No cart needed.",
  },
  {
    key: "shipping.estimator.title",
    ar: "احسب الشحن",
    en: "Estimate shipping",
  },
  {
    key: "shipping.estimator.lead",
    ar: "تقدير غير ملزم — السعر النهائي يُؤكَّد مع الفريق.",
    en: "Advisory estimate — final price confirmed with the team.",
  },
  {
    key: "shipping.estimator.qtyLabel",
    ar: "عدد الأعواد",
    en: "Number of ouds",
  },
  {
    key: "shipping.estimator.qtyHint",
    ar: "داخل سوريا: السعر × عدد القطع. للدول: حسب الوزن الحجمي للصناديق.",
    en: "Inside Syria: price × piece count. Abroad: by volumetric case weight.",
  },
  {
    key: "shipping.syria.intro",
    ar: "للمحافظات السورية يُحسب الشحن لكل قطعة: سعر الطريقة × الكمية (مثال: باص 2$ × 5 قطع = 10$). اكتب المنطقة داخل المحافظة.",
    en: "For Syrian governorates shipping is per piece: method price × quantity (e.g. bus $2 × 5 pieces = $10). Write the area inside the governorate.",
  },
  {
    key: "shipping.intl.intro",
    ar: "اختر الوجهة. إذا كانت محافظة سورية اكتب المنطقة. للشحن الدولي يُحسب السعر حسب الوزن.",
    en: "Choose the destination. For a Syrian governorate, write the area. International shipping is priced by weight.",
  },
  {
    key: "shipping.destinationLabel",
    ar: "وجهة الشحن",
    en: "Shipping destination",
  },
  {
    key: "shipping.searchPlaceholder",
    ar: "ابحث عن الدولة أو المحافظة…",
    en: "Search country or governorate…",
  },
  {
    key: "shipping.areaLabel",
    ar: "المنطقة داخل المحافظة",
    en: "Area inside the governorate",
  },
  {
    key: "shipping.areaPlaceholder",
    ar: "مثال: المزة، الشعلان، الجميلية",
    en: "e.g. the neighbourhood",
  },
  {
    key: "shipping.methodGroup",
    ar: "طريقة الشحن",
    en: "Shipping method",
  },
  {
    key: "shipping.fact.paySyria.title",
    ar: "الدفع في سوريا",
    en: "Pay in Syria",
  },
  {
    key: "shipping.fact.paySyria.body",
    ar: "السعر الأساسي بالدولار عند التسديد في سوريا.",
    en: "The base price in USD when paid in Syria.",
  },
  {
    key: "shipping.fact.payDest.title",
    ar: "الدفع في بلد الوجهة",
    en: "Pay at destination",
  },
  {
    key: "shipping.fact.payDest.body",
    ar: "السعر بعملة البلد عندما يسدّد المستلم هناك.",
    en: "The price in local currency when paid there.",
  },
  {
    key: "shipping.fact.advisory.title",
    ar: "تقدير غير ملزم",
    en: "Advisory estimate",
  },
  {
    key: "shipping.fact.advisory.body",
    ar: "نؤكد السعر النهائي معك قبل الشحن.",
    en: "We confirm the final price before shipping.",
  },
];

function flatten(
  obj: unknown,
  prefix = ""
): { key: string; value: string }[] {
  const rows: { key: string; value: string }[] = [];
  if (obj == null) return rows;
  if (typeof obj === "string") {
    rows.push({ key: prefix, value: obj });
    return rows;
  }
  if (typeof obj !== "object" || Array.isArray(obj)) return rows;
  for (const [k, v] of Object.entries(obj as Record<string, unknown>)) {
    const next = prefix ? `${prefix}.${k}` : k;
    if (typeof v === "string") rows.push({ key: next, value: v });
    else rows.push(...flatten(v, next));
  }
  return rows;
}

/** Live storefront-facing copy catalog (no admin / trader portals). */
export function buildStorefrontCopyCatalog(): CopyRow[] {
  const ar = getDictionary("ar");
  const en = getDictionary("en");
  const rows: CopyRow[] = [
    { section: "brand", key: "brand", ar: ar.brand, en: en.brand },
  ];

  for (const section of PUBLIC_SECTIONS) {
    const arFlat = flatten(ar[section], section);
    const enMap = new Map(
      flatten(en[section], section).map((r) => [r.key, r.value])
    );
    for (const r of arFlat) {
      rows.push({
        section,
        key: r.key,
        ar: r.value,
        en: enMap.get(r.key) ?? "",
      });
    }
  }

  for (const r of flatten(ar.common, "common")) {
    const leaf = r.key.split(".").pop() ?? "";
    if (!COMMON_PUBLIC_KEYS.has(leaf)) continue;
    const enVal =
      flatten(en.common, "common").find((x) => x.key === r.key)?.value ?? "";
    rows.push({
      section: "common_public",
      key: r.key,
      ar: r.value,
      en: enVal,
    });
  }

  for (const item of INLINE_SHIPPING) {
    rows.push({ section: "shipping_ui", ...item });
  }

  return rows;
}
