/**
 * Export public storefront copy (AR + EN) for client wording review.
 * Excludes admin / trader / inbox internal portals.
 *
 * Usage: node scripts/export-storefront-copy.mjs
 * Writes:
 *   docs/client/STOREFRONT-COPY.md
 *   docs/client/STOREFRONT-COPY.csv
 */
import { createRequire } from "node:module";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const root = join(dirname(fileURLToPath(import.meta.url)), "..");

// Load via tsx register if available; fallback: spawn note.
async function loadDictionaries() {
  try {
    const mod = await import(
      `file://${join(root, "lib/i18n/dictionaries.ts").replace(/\\/g, "/")}`
    );
    return mod;
  } catch {
    // Dynamic TS import may fail under plain node — use child tsx.
    const { spawnSync } = await import("node:child_process");
    const probe = spawnSync(
      "npx",
      [
        "tsx",
        "-e",
        `
        import { getDictionary } from "./lib/i18n/dictionaries.ts";
        import { writeFileSync } from "fs";
        const ar = getDictionary("ar");
        const en = getDictionary("en");
        writeFileSync(".tmp-storefront-dicts.json", JSON.stringify({ ar, en }));
        `,
      ],
      { cwd: root, encoding: "utf8", shell: true }
    );
    if (probe.status !== 0) {
      console.error(probe.stdout, probe.stderr);
      process.exit(1);
    }
    const data = JSON.parse(
      require("fs").readFileSync(join(root, ".tmp-storefront-dicts.json"), "utf8")
    );
    require("fs").unlinkSync(join(root, ".tmp-storefront-dicts.json"));
    return {
      getDictionary: (locale) => data[locale],
    };
  }
}

const PUBLIC_SECTIONS = [
  "brand",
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
];

/** Extra customer-facing strings that live outside dictionaries today. */
const INLINE_SHIPPING = [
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

const SECTION_TITLES = {
  brand: "العلامة",
  nav: "شريط التنقل",
  home: "الصفحة الرئيسية",
  catalog: "الكتالوج",
  offers: "العروض",
  product: "صفحة المنتج",
  cart: "قائمة الطلب / السلة",
  request: "إرسال الطلب (واتساب)",
  contact: "تواصل",
  privacy: "الخصوصية",
  terms: "الشروط",
  seo: "عناوين SEO",
  shipping_ui: "حاسبة الشحن (نصوص الواجهة)",
  common_public: "عبارات عامة مشتركة",
};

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

function flatten(obj, prefix = "") {
  const rows = [];
  if (obj == null) return rows;
  if (typeof obj === "string") {
    rows.push({ key: prefix, value: obj });
    return rows;
  }
  if (typeof obj !== "object" || Array.isArray(obj)) return rows;
  for (const [k, v] of Object.entries(obj)) {
    const next = prefix ? `${prefix}.${k}` : k;
    if (typeof v === "string") rows.push({ key: next, value: v });
    else rows.push(...flatten(v, next));
  }
  return rows;
}

function csvEscape(s) {
  const t = String(s ?? "");
  if (/[",\n\r]/.test(t)) return `"${t.replace(/"/g, '""')}"`;
  return t;
}

const { getDictionary } = await loadDictionaries();
const ar = getDictionary("ar");
const en = getDictionary("en");

const outDir = join(root, "docs", "client");
mkdirSync(outDir, { recursive: true });

/** @type {{ section: string, key: string, ar: string, en: string }[]} */
const rows = [];

for (const section of PUBLIC_SECTIONS) {
  if (section === "brand") {
    rows.push({
      section,
      key: "brand",
      ar: String(ar.brand ?? ""),
      en: String(en.brand ?? ""),
    });
    continue;
  }
  const arFlat = flatten(ar[section], section);
  const enMap = new Map(flatten(en[section], section).map((r) => [r.key, r.value]));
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
  const leaf = r.key.split(".").pop();
  if (!COMMON_PUBLIC_KEYS.has(leaf)) continue;
  const enFlat = flatten(en.common, "common");
  const enVal = enFlat.find((x) => x.key === r.key)?.value ?? "";
  rows.push({
    section: "common_public",
    key: r.key,
    ar: r.value,
    en: enVal,
  });
}

for (const item of INLINE_SHIPPING) {
  rows.push({
    section: "shipping_ui",
    key: item.key,
    ar: item.ar,
    en: item.en,
  });
}

const md = [];
md.push("# عبارات واجهة الموقع العامة — RARE OUD");
md.push("");
md.push("> للاستخدام مع العميل: راجع النص الحالي (عربي / إنجليزي) واقترح البديل في عمود «اقتراح العميل».");
md.push(">");
md.push("> **النطاق:** المتجر العام فقط (رئيسية، كتالوج، منتج، عروض، سلة، طلب، شحن، تواصل، خصوصية، شروط).");
md.push(">");
md.push("> **خارج النطاق:** لوحة الإدارة، بوابة التاجر، صندوق الوارد، تسجيل الدخول الداخلي.");
md.push(">");
md.push(`> تاريخ التصدير: ${new Date().toISOString().slice(0, 10)}`);
md.push("");
md.push("## كيف تملأ الملف");
md.push("");
md.push("1. اقرأ العمود العربي (الأساسي) والإنجليزي.");
md.push("2. إن أردت تعديلاً، اكتب النص الجديد في عمود «اقتراح العميل» (أو عدّل CSV في Excel).");
md.push("3. اترك الصف فارغاً إن كان النص مقبولاً كما هو.");
md.push("4. المفاتيح (`key`) للمرجع التقني — لا تغيّرها.");
md.push("");

let current = "";
for (const row of rows) {
  if (row.section !== current) {
    current = row.section;
    md.push(`## ${SECTION_TITLES[current] ?? current}`);
    md.push("");
    md.push("| المفتاح | النص الحالي (عربي) | النص الحالي (إنجليزي) | اقتراح العميل |");
    md.push("| --- | --- | --- | --- |");
  }
  const arCell = row.ar.replace(/\|/g, "\\|").replace(/\n/g, "<br>");
  const enCell = row.en.replace(/\|/g, "\\|").replace(/\n/g, "<br>");
  md.push("| `" + row.key + "` | " + arCell + " | " + enCell + " |  |");
}

md.push("");
md.push("---");
md.push("");
md.push("نسخة جداول Excel: `STOREFRONT-COPY.csv` (UTF-8).");
md.push("");

const csv = [
  ["section", "key", "ar_current", "en_current", "client_suggestion_ar", "client_suggestion_en"].join(
    ","
  ),
  ...rows.map((r) =>
    [
      csvEscape(r.section),
      csvEscape(r.key),
      csvEscape(r.ar),
      csvEscape(r.en),
      "",
      "",
    ].join(",")
  ),
].join("\n");

writeFileSync(join(outDir, "STOREFRONT-COPY.md"), md.join("\n"), "utf8");
writeFileSync(join(outDir, "STOREFRONT-COPY.csv"), `\uFEFF${csv}\n`, "utf8");

console.log(`Wrote ${rows.length} rows → docs/client/STOREFRONT-COPY.md + .csv`);
