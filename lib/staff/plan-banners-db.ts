import "server-only";
import { prisma } from "@/lib/db/prisma";
import { pickBannerTemplate, type PlanBanner } from "@/lib/staff/plan-layout";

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
