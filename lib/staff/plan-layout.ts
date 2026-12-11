import type { Locale } from "@/lib/i18n/config";
import { prisma } from "@/lib/db/prisma";

/** The owner view's looks. Each maps to a `data-look` on `.spx`. */
export const PLAN_THEMES = [
  { id: "ink", ar: "حبر ليلي", en: "Night ink", noteAr: "مسرح داكن دافئ بوهج بنفسجي وذهبي.", noteEn: "A warm dark stage with plum and gold glow." },
  { id: "plum", ar: "بنفسجي ملكي", en: "Royal plum", noteAr: "بنفسجي عميق بلمعة كريمية.", noteEn: "Deep plum with a cream sheen." },
  { id: "sand", ar: "رمل فاتح", en: "Light sand", noteAr: "ورق كريمي هادئ بحبر بنفسجي.", noteEn: "Quiet cream paper with plum ink." },
] as const;
export type PlanThemeId = (typeof PLAN_THEMES)[number]["id"];

export function pickPlanTheme(v: string | null | undefined): PlanThemeId {
  return v === "plum" || v === "sand" ? v : "ink";
}

/** Sections of the owner view, in their default order. */
export const PLAN_SECTIONS = [
  { id: "banners", ar: "اللافتات", en: "Banners" },
  { id: "receipt", ar: "آخر إيصال", en: "Latest receipt" },
  { id: "month", ar: "أرقام هذا الشهر", en: "This month in numbers" },
  { id: "covers", ar: "ما تشمله الخطة", en: "What the plan covers" },
  { id: "months", ar: "الأشهر", en: "Months" },
  { id: "history", ar: "سجل الدفعات", en: "Payment history" },
] as const;
export type PlanSectionId = (typeof PLAN_SECTIONS)[number]["id"];
export type PlanSectionSlot = { id: PlanSectionId; visible: boolean };

const SECTION_IDS = new Set<string>(PLAN_SECTIONS.map((s) => s.id));

/** Parse stored order; unknown ids drop, missing ids append (visible). */
export function parseSections(raw: string | null | undefined): PlanSectionSlot[] {
  const out: PlanSectionSlot[] = [];
  const seen = new Set<string>();
  try {
    const v = JSON.parse(raw || "[]") as unknown;
    if (Array.isArray(v)) {
      for (const it of v) {
        if (!it || typeof it !== "object") continue;
        const id = String((it as Record<string, unknown>).id ?? "");
        if (!SECTION_IDS.has(id) || seen.has(id)) continue;
        seen.add(id);
        out.push({ id: id as PlanSectionId, visible: (it as Record<string, unknown>).visible !== false });
      }
    }
  } catch {
    /* fall through to defaults */
  }
  for (const s of PLAN_SECTIONS) if (!seen.has(s.id)) out.push({ id: s.id, visible: true });
  return out;
}

export function sectionLabel(locale: Locale, id: PlanSectionId): string {
  const s = PLAN_SECTIONS.find((x) => x.id === id)!;
  return locale === "ar" ? s.ar : s.en;
}

/* ------------------------------------------------------------------ banners */

export const PLAN_BANNER_TEMPLATES = [
  { id: "aurora", ar: "شفق بنفسجي", en: "Plum aurora" },
  { id: "gold", ar: "ذهبي فاخر", en: "Luxury gold" },
  { id: "ink", ar: "حبر هادئ", en: "Quiet ink" },
  { id: "sand", ar: "ورق رملي", en: "Sand paper" },
  { id: "success", ar: "إنجاز", en: "Milestone" },
  { id: "alert", ar: "تنبيه", en: "Heads-up" },
] as const;
export type PlanBannerTemplate = (typeof PLAN_BANNER_TEMPLATES)[number]["id"];
const TEMPLATE_IDS = new Set<string>(PLAN_BANNER_TEMPLATES.map((t) => t.id));

export function pickBannerTemplate(v: string | null | undefined): PlanBannerTemplate {
  return v && TEMPLATE_IDS.has(v) ? (v as PlanBannerTemplate) : "aurora";
}

export type PlanBanner = {
  id: string;
  sortOrder: number;
  enabled: boolean;
  template: PlanBannerTemplate;
  eyebrowAr: string;
  eyebrowEn: string;
  titleAr: string;
  titleEn: string;
  bodyAr: string;
  bodyEn: string;
  ctaAr: string;
  ctaEn: string;
  href: string;
  startsAt: string | null;
  endsAt: string | null;
  updatedAt: string;
};

/** Ready-made copy support can start a banner from. */
export const PLAN_BANNER_PRESETS: Array<Omit<PlanBanner, "id" | "sortOrder" | "enabled" | "startsAt" | "endsAt" | "updatedAt"> & { key: string; labelAr: string; labelEn: string }> = [
  {
    key: "release",
    labelAr: "تحديث جديد",
    labelEn: "New release",
    template: "aurora",
    eyebrowAr: "جديد على منصتك",
    eyebrowEn: "New on your platform",
    titleAr: "تحسينات جديدة وصلت هذا الأسبوع",
    titleEn: "New improvements landed this week",
    bodyAr: "صفحات أسرع وأدوات أوضح لفريقك. التفاصيل في قناة الفريق.",
    bodyEn: "Faster pages and clearer tools for your team. Details in the team channel.",
    ctaAr: "اقرأ التفاصيل",
    ctaEn: "Read the details",
    href: "/admin/channel",
  },
  {
    key: "backup",
    labelAr: "نسخ احتياطي",
    labelEn: "Backups",
    template: "success",
    eyebrowAr: "بياناتك بأمان",
    eyebrowEn: "Your data is safe",
    titleAr: "نسخة احتياطية كل يوم، بلا انقطاع",
    titleEn: "A backup every day, without a gap",
    bodyAr: "كل الطلبات والصور محفوظة ويمكن استعادتها عند الحاجة.",
    bodyEn: "Every order and picture is saved and can be restored when needed.",
    ctaAr: "",
    ctaEn: "",
    href: "",
  },
  {
    key: "maintenance",
    labelAr: "صيانة مجدولة",
    labelEn: "Planned maintenance",
    template: "alert",
    eyebrowAr: "صيانة قصيرة",
    eyebrowEn: "Short maintenance",
    titleAr: "تحسينات على الخادم ليلة الجمعة",
    titleEn: "Server work on Friday night",
    bodyAr: "قد تبطؤ الصفحات لدقائق قليلة. لا حاجة لأي إجراء منك.",
    bodyEn: "Pages may slow for a few minutes. Nothing for you to do.",
    ctaAr: "",
    ctaEn: "",
    href: "",
  },
  {
    key: "thanks",
    labelAr: "شكر",
    labelEn: "Thank you",
    template: "gold",
    eyebrowAr: "RARE OUD · CARE",
    eyebrowEn: "RARE OUD · CARE",
    titleAr: "شكراً لثقتك بنا",
    titleEn: "Thank you for your trust",
    bodyAr: "نعمل كل شهر لتبقى منصتك سريعة وآمنة وجاهزة لعملائك.",
    bodyEn: "Every month we keep your platform fast, safe and ready for your customers.",
    ctaAr: "",
    ctaEn: "",
    href: "",
  },
];

function iso(d: Date | null | undefined): string | null {
  return d ? d.toISOString() : null;
}

export async function listPlanBanners(): Promise<PlanBanner[]> {
  const rows = await prisma.supportPlanBanner
    .findMany({ orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }] })
    .catch(() => []);
  return rows.map((r) => ({
    id: r.id,
    sortOrder: r.sortOrder,
    enabled: r.enabled,
    template: pickBannerTemplate(r.template),
    eyebrowAr: r.eyebrowAr,
    eyebrowEn: r.eyebrowEn,
    titleAr: r.titleAr,
    titleEn: r.titleEn,
    bodyAr: r.bodyAr,
    bodyEn: r.bodyEn,
    ctaAr: r.ctaAr,
    ctaEn: r.ctaEn,
    href: r.href,
    startsAt: iso(r.startsAt),
    endsAt: iso(r.endsAt),
    updatedAt: r.updatedAt.toISOString(),
  }));
}

export type BannerVisibility = "live" | "hidden" | "scheduled" | "ended" | "empty";

export function bannerVisibility(b: PlanBanner, now = new Date()): BannerVisibility {
  if (!(b.titleAr.trim() || b.titleEn.trim() || b.bodyAr.trim() || b.bodyEn.trim())) return "empty";
  if (!b.enabled) return "hidden";
  if (b.startsAt && new Date(b.startsAt).getTime() > now.getTime()) return "scheduled";
  if (b.endsAt && new Date(b.endsAt).getTime() < now.getTime()) return "ended";
  return "live";
}

export function pick(locale: Locale, ar: string, en: string): string {
  return locale === "ar" ? ar.trim() || en.trim() : en.trim() || ar.trim();
}
