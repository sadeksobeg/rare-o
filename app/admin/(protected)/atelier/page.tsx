import type { Metadata } from "next";
import { Hammer } from "lucide-react";
import { AtelierEditor } from "@/components/admin/atelier-editor";
import { requireAdminSessionOrRedirect } from "@/lib/auth/admin-session";
import { oudSpecsFormDefaults } from "@/lib/catalog/oud-specs";
import {
  ensureAtheerChampPresentation,
  listAtelierPresentations,
  missingLiveRequirements,
} from "@/lib/atelier/service";
import { getRequestDictionary } from "@/lib/i18n/server";
import { getAdminRole } from "@/lib/staff/roles";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
  title: "ملف صناعة خاص · Atelier dossier — RARE OUD Admin",
};

function isoDate(d: Date | null): string {
  if (!d) return "";
  return d.toISOString().slice(0, 10);
}

function isoStamp(d: Date | null): string | null {
  if (!d) return null;
  return d.toISOString();
}

export default async function AdminAtelierPage() {
  const session = await requireAdminSessionOrRedirect();
  const { dict, locale } = await getRequestDictionary();
  const canManage = (await getAdminRole(session.sub)) === "support";
  await ensureAtheerChampPresentation();
  const rows = await listAtelierPresentations();

  return (
    <section className="space-y-5 pb-16" data-admin-atelier="">
      <header className="rad-phead">
        <div className="min-w-0">
          <p className="mb-1 inline-flex items-center gap-2 text-sm text-[color:var(--rad-muted)]">
            <Hammer className="size-4" strokeWidth={1.5} aria-hidden />
            {locale === "ar" ? "دعم تقني · ملف صناعة خاص" : "Tech support · bespoke dossier"}
          </p>
          <h1 style={{ fontFamily: "var(--rad-font, inherit)" }}>
            {locale === "ar" ? "ملفات الصناعة الخاصة" : "Bespoke commission dossiers"}
          </h1>
          <p>
            {canManage
              ? locale === "ar"
                ? "قالب قابل للنسخ: النصوص، المواصفات، الرحلة، الاتفاق، الاعتماد، وإلغاء الرابط."
                : "Cloneable template: copy, specs, journey, agreement, acceptance, and revoke."
              : locale === "ar"
                ? "التعديل مخصص لموظف الدعم التقني. يمكنك فتح الرابط للمعاينة."
                : "Editing is reserved for tech support. You can open the link to preview."}
          </p>
        </div>
      </header>

      {rows.length === 0 ? (
        <p>{locale === "ar" ? "لا يوجد عرض بعد." : "No presentation yet."}</p>
      ) : canManage ? (
        <div className="space-y-12">
          {rows.map((row) => (
            <div key={row.id} className="space-y-4 border-t border-[color:var(--rad-bd)] pt-8 first:border-0 first:pt-0">
              <h2 className="text-lg font-medium">
                {row.orderReference || row.modelNumber || row.id}{" "}
                <span className="text-sm text-[color:var(--rad-muted)]">
                  · {row.status}
                  {row.revokedAt ? (locale === "ar" ? " · ملغى" : " · revoked") : ""}
                </span>
              </h2>
              <AtelierEditor
                locale={locale}
                formLabels={dict.adminUi.form}
                translate={{
                  translateSuggest: dict.adminUi.form.translateSuggest,
                  translatePending: dict.adminUi.form.translatePending,
                  translateFailed: dict.adminUi.form.translateFailed,
                }}
                row={{
                  id: row.id,
                  publicToken: row.publicToken,
                  pageUrl: row.pageUrl,
                  status: row.status,
                  clientTitleAr: row.clientTitleAr,
                  clientTitleEn: row.clientTitleEn,
                  clientNameAr: row.clientNameAr,
                  clientNameEn: row.clientNameEn,
                  orderReference: row.orderReference,
                  approvedAt: isoDate(row.approvedAt),
                  deliveryEtaAt: isoDate(row.deliveryEtaAt),
                  craftsmanNameAr: row.craftsmanNameAr,
                  craftsmanNameEn: row.craftsmanNameEn,
                  modelNameAr: row.modelNameAr,
                  modelNameEn: row.modelNameEn,
                  modelNumber: row.modelNumber,
                  workshopNoteAr: row.workshopNoteAr,
                  workshopNoteEn: row.workshopNoteEn,
                  requestedItems: row.requestedItems,
                  journey: row.journey,
                  partNotes: row.partNotes,
                  agreementAr: row.agreementAr,
                  agreementEn: row.agreementEn,
                  paymentTermsAr: row.paymentTermsAr,
                  paymentTermsEn: row.paymentTermsEn,
                  deliveryTermsAr: row.deliveryTermsAr,
                  deliveryTermsEn: row.deliveryTermsEn,
                  sealTextAr: row.sealTextAr,
                  sealTextEn: row.sealTextEn,
                  thanksAr: row.thanksAr,
                  thanksEn: row.thanksEn,
                  priceUsd: row.priceUsd,
                  whatsappE164: row.whatsappE164,
                  linkExpiresAt: isoDate(row.linkExpiresAt),
                  faceWoodPending: row.faceWoodPending,
                  returnsExcluded: row.returnsExcluded,
                  heroImagePath: row.heroImagePath,
                  sideImagePath: row.sideImagePath,
                  specsVersion: row.specsVersion,
                  clientAcceptedAt: isoStamp(row.clientAcceptedAt),
                  clientAcceptedName: row.clientAcceptedName,
                  clientAcceptedSpecsVersion: row.clientAcceptedSpecsVersion,
                  viewCount: row.viewCount,
                  firstViewedAt: isoStamp(row.firstViewedAt),
                  lastViewedAt: isoStamp(row.lastViewedAt),
                  revokedAt: isoStamp(row.revokedAt),
                  liveMissing: missingLiveRequirements(row),
                  oudForm: oudSpecsFormDefaults(row.oudSpecs),
                }}
              />
            </div>
          ))}
        </div>
      ) : (
        <div className="space-y-4">
          {rows.map((row) => (
            <div
              key={row.id}
              className="space-y-3 rounded-[12px] border border-[color:var(--rad-bd)] bg-[color:var(--rad-surface2)] p-4"
            >
              <p className="text-sm font-medium">
                {row.orderReference || row.modelNumber} · {row.status}
              </p>
              <bdi dir="ltr" className="block break-all text-sm">
                {row.pageUrl}
              </bdi>
              <a
                href={`${row.pageUrl}?preview=1`}
                target="_blank"
                rel="noopener noreferrer"
                className="rad-btn rad-gh rad-sm inline-flex"
              >
                {locale === "ar" ? "فتح المعاينة" : "Open preview"}
              </a>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
