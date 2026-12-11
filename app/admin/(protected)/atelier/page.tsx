import type { Metadata } from "next";
import { AtelierPagesBoard, type AtelierCard } from "@/components/admin/atelier-pages-board";
import { requireAdminSessionOrRedirect } from "@/lib/auth/admin-session";
import {
  listAtelierPresentations,
  missingLiveRequirements,
} from "@/lib/atelier/service";
import { getRequestDictionary } from "@/lib/i18n/server";
import { getAdminRole } from "@/lib/staff/roles";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
  title: "صفحات الورشة · Atelier pages — RARE OUD Admin",
};

/** Every bespoke-commission page: list, filter, create, duplicate, open. */
export default async function AdminAtelierPage() {
  const session = await requireAdminSessionOrRedirect();
  const { locale } = await getRequestDictionary();
  const ar = locale === "ar";
  const canManage = (await getAdminRole(session.sub)) === "support";
  const rows = await listAtelierPresentations();
  const now = Date.now();

  const cards: AtelierCard[] = rows.map((r) => {
    const client = ar
      ? `${r.clientTitleAr} ${r.clientNameAr}`.trim()
      : `${r.clientTitleEn} ${r.clientNameEn || r.clientNameAr}`.trim();
    return {
      id: r.id,
      label: r.label,
      status: r.status,
      revoked: Boolean(r.revokedAt),
      expired: Boolean(r.linkExpiresAt && r.linkExpiresAt.getTime() < now),
      themeKey: r.themeKey,
      clientLine: client,
      modelLine: (ar ? r.modelNameAr || r.modelNameEn : r.modelNameEn || r.modelNameAr).trim(),
      orderReference: r.orderReference,
      heroImagePath: r.heroImagePath,
      pageUrl: r.pageUrl,
      viewCount: r.viewCount,
      lastViewedAt: r.lastViewedAt?.toISOString() ?? null,
      updatedAt: r.updatedAt.toISOString(),
      accepted: Boolean(r.clientAcceptedAt) && r.clientAcceptedSpecsVersion === r.specsVersion,
      journeyDone: r.journey.filter((j) => j.status === "done").length,
      journeyTotal: r.journey.length,
      liveMissing: missingLiveRequirements(r).length,
    };
  });

  return (
    <section className="pb-16" data-admin-atelier="">
      <AtelierPagesBoard cards={cards} locale={ar ? "ar" : "en"} canManage={canManage} />
    </section>
  );
}
