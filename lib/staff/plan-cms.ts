import type { Locale } from "@/lib/i18n/config";
import { prisma } from "@/lib/db/prisma";
import {
  pickMode,
  pickTemplate,
  templateById,
  type BannerMode,
  type BannerSpeed,
  type BannerTemplateId,
  type BannerTone,
} from "@/lib/staff/banner-templates";
import {
  parseSections,
  pickPlanTheme,
  type PlanSectionSlot,
  type PlanThemeId,
} from "@/lib/staff/plan-layout";

export type PlanFeatureCopy = {
  arTitle: string;
  enTitle: string;
  arBody: string;
  enBody: string;
};

export type SupportPlanCms = {
  pageTitleAr: string;
  pageTitleEn: string;
  pageLeadAr: string;
  pageLeadEn: string;
  heroNoteAr: string;
  heroNoteEn: string;
  coversTitleAr: string;
  coversTitleEn: string;
  features: PlanFeatureCopy[];
  showMembershipCard: boolean;
  showMonthStats: boolean;
  theme: PlanThemeId;
  sections: PlanSectionSlot[];
};

export type AdminBannerCms = {
  enabled: boolean;
  textAr: string;
  textEn: string;
  titleAr: string;
  titleEn: string;
  ctaAr: string;
  ctaEn: string;
  href: string;
  template: BannerTemplateId;
  mode: BannerMode;
  tone: BannerTone;
  speed: BannerSpeed;
  startsAt: string | null;
  endsAt: string | null;
};

const DEFAULT_FEATURES: PlanFeatureCopy[] = [
  {
    arTitle: "مراقبة مستمرة",
    enTitle: "Constant watch",
    arBody: "الموقع وواتساب وقاعدة البيانات تحت المراقبة، ونتدخل قبل أن يلاحظ عملاؤك.",
    enBody: "Site, WhatsApp and database watched; we act before your customers notice.",
  },
  {
    arTitle: "نسخ احتياطي يومي",
    enTitle: "Daily backups",
    arBody: "بياناتك وصورك تُحفظ كل يوم، ويمكن استعادتها عند الحاجة.",
    enBody: "Your data and pictures saved every day, restorable when needed.",
  },
  {
    arTitle: "إصلاح الأعطال",
    enTitle: "Fixing faults",
    arBody: "أي خطأ يظهر على الموقع يُسجَّل تلقائياً ويُعالج.",
    enBody: "Any error on the site is logged by itself and fixed.",
  },
  {
    arTitle: "الأمان والتحديثات",
    enTitle: "Security and updates",
    arBody: "تحديثات أمان، حماية الدخول، والتحقق بخطوتين.",
    enBody: "Security updates, sign-in protection and two-step checks.",
  },
  {
    arTitle: "الأداء والسرعة",
    enTitle: "Speed",
    arBody: "صفحات أسرع وتجربة أنعم على الجوال والكمبيوتر.",
    enBody: "Faster pages, smoother on phone and desktop.",
  },
  {
    arTitle: "الظهور في البحث",
    enTitle: "Search visibility",
    arBody: "عناوين ووصف وخريطة موقع تساعد زبائنك على إيجادك.",
    enBody: "Titles, descriptions and a sitemap that help buyers find you.",
  },
  {
    arTitle: "تواصل مباشر",
    enTitle: "Direct line",
    arBody: "قناة الفريق مفتوحة لأي ملاحظة أو طلب.",
    enBody: "The team channel is open for any note or request.",
  },
  {
    arTitle: "متابعة شهرية",
    enTitle: "Monthly follow-up",
    arBody: "ما أُنجز كل شهر بالأرقام، في هذه الصفحة.",
    enBody: "What was done each month, in numbers, on this page.",
  },
];

export function defaultSupportPlanCms(): SupportPlanCms {
  return {
    pageTitleAr: "خطة الدعم الفني",
    pageTitleEn: "Support plan",
    pageLeadAr: "اشتراك الدعم الشهري للمنصة: الحالة، الدفعات، وما أُنجز هذا الشهر.",
    pageLeadEn: "Monthly platform support: status, payments, and what was done this month.",
    heroNoteAr: "",
    heroNoteEn: "",
    coversTitleAr: "ما تشمله الخطة",
    coversTitleEn: "What the plan covers",
    features: DEFAULT_FEATURES,
    showMembershipCard: true,
    showMonthStats: true,
    theme: "ink",
    sections: parseSections("[]"),
  };
}

export function defaultAdminBanner(): AdminBannerCms {
  return {
    enabled: false,
    textAr: "",
    textEn: "",
    titleAr: "",
    titleEn: "",
    ctaAr: "",
    ctaEn: "",
    href: "",
    template: "plum",
    mode: "marquee",
    tone: "info",
    speed: "normal",
    startsAt: null,
    endsAt: null,
  };
}

export function parseFeaturesJson(raw: string): PlanFeatureCopy[] {
  try {
    const v = JSON.parse(raw) as unknown;
    if (!Array.isArray(v)) return [...DEFAULT_FEATURES];
    const out: PlanFeatureCopy[] = [];
    for (const row of v) {
      if (!row || typeof row !== "object") continue;
      const r = row as Record<string, unknown>;
      const arTitle = String(r.arTitle ?? "").trim();
      const enTitle = String(r.enTitle ?? "").trim();
      const arBody = String(r.arBody ?? "").trim();
      const enBody = String(r.enBody ?? "").trim();
      if (!arTitle && !enTitle) continue;
      out.push({ arTitle, enTitle, arBody, enBody });
    }
    return out.length ? out : [...DEFAULT_FEATURES];
  } catch {
    return [...DEFAULT_FEATURES];
  }
}

function pickTone(v: string): BannerTone {
  if (v === "success" || v === "warn") return v;
  return "info";
}

function pickSpeed(v: string): BannerSpeed {
  if (v === "slow" || v === "fast") return v;
  return "normal";
}

function isoOrNull(d: Date | null | undefined): string | null {
  return d ? d.toISOString() : null;
}

/** Load CMS or seed defaults in memory (no write until support saves). */
export async function getSupportPlanCms(): Promise<SupportPlanCms> {
  const row = await prisma.supportPlanContent.findUnique({ where: { id: "default" } });
  if (!row) return defaultSupportPlanCms();
  const features = parseFeaturesJson(row.featuresJson);
  const base = defaultSupportPlanCms();
  return {
    pageTitleAr: row.pageTitleAr || base.pageTitleAr,
    pageTitleEn: row.pageTitleEn || base.pageTitleEn,
    pageLeadAr: row.pageLeadAr || base.pageLeadAr,
    pageLeadEn: row.pageLeadEn || base.pageLeadEn,
    heroNoteAr: row.heroNoteAr,
    heroNoteEn: row.heroNoteEn,
    coversTitleAr: row.coversTitleAr || base.coversTitleAr,
    coversTitleEn: row.coversTitleEn || base.coversTitleEn,
    features,
    showMembershipCard: row.showMembershipCard,
    showMonthStats: row.showMonthStats,
    theme: pickPlanTheme(row.themeKey),
    sections: parseSections(row.sectionsJson),
  };
}

export async function getAdminAnnouncementBanner(): Promise<AdminBannerCms> {
  const row = await prisma.adminAnnouncementBanner.findUnique({ where: { id: "default" } });
  if (!row) return defaultAdminBanner();
  const template = pickTemplate(row.template);
  return {
    enabled: row.enabled,
    textAr: row.textAr,
    textEn: row.textEn,
    titleAr: row.titleAr,
    titleEn: row.titleEn,
    ctaAr: row.ctaAr,
    ctaEn: row.ctaEn,
    href: row.href,
    template,
    mode: pickMode(row.mode),
    tone: pickTone(row.tone) || templateById(template).tone,
    speed: pickSpeed(row.speed),
    startsAt: isoOrNull(row.startsAt),
    endsAt: isoOrNull(row.endsAt),
  };
}

/** Whether the banner should render for visitors right now. */
export function isBannerVisibleNow(b: AdminBannerCms, now = new Date()): boolean {
  if (!b.enabled) return false;
  const text = b.textAr.trim() || b.textEn.trim() || b.titleAr.trim() || b.titleEn.trim();
  if (!text) return false;
  if (b.startsAt && new Date(b.startsAt).getTime() > now.getTime()) return false;
  if (b.endsAt && new Date(b.endsAt).getTime() < now.getTime()) return false;
  return true;
}

export function bannerTitle(locale: Locale, b: AdminBannerCms): string {
  if (locale === "ar") return b.titleAr.trim() || b.titleEn.trim();
  return b.titleEn.trim() || b.titleAr.trim();
}

export function bannerCta(locale: Locale, b: AdminBannerCms): string {
  if (locale === "ar") return b.ctaAr.trim() || b.ctaEn.trim();
  return b.ctaEn.trim() || b.ctaAr.trim();
}

export function localizeCmsField(
  locale: Locale,
  ar: string,
  en: string,
  fallbackAr: string,
  fallbackEn: string
) {
  if (locale === "ar") return ar.trim() || fallbackAr;
  return en.trim() || fallbackEn;
}

export function bannerText(locale: Locale, b: AdminBannerCms): string {
  if (locale === "ar") return b.textAr.trim() || b.textEn.trim();
  return b.textEn.trim() || b.textAr.trim();
}
