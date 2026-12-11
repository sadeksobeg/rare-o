import "server-only";
import { prisma } from "@/lib/db/prisma";
import { pickMode, pickTemplate, templateById } from "@/lib/staff/banner-templates";
import {
  defaultAdminBanner,
  defaultSupportPlanCms,
  parseFeaturesJson,
  pickSpeed,
  pickTone,
  type AdminBannerCms,
  type SupportPlanCms,
} from "@/lib/staff/plan-cms";
import { parseSections, pickPlanTheme } from "@/lib/staff/plan-layout";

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
