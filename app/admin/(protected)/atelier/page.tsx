import type { Metadata } from "next";
import { Hammer } from "lucide-react";
import { AtelierEditor } from "@/components/admin/atelier-editor";
import { requireAdminSessionOrRedirect } from "@/lib/auth/admin-session";
import { oudSpecsFormDefaults } from "@/lib/catalog/oud-specs";
import {
  ensureAtheerChampPresentation,
  listAtelierPresentations,
} from "@/lib/atelier/service";
import { getRequestDictionary } from "@/lib/i18n/server";
import { getAdminRole } from "@/lib/staff/roles";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
  title: "عرض الورشة · Atelier — RARE OUD Admin",
};

export default async function AdminAtelierPage() {
  const session = await requireAdminSessionOrRedirect();
  const { dict, locale } = await getRequestDictionary();
  const canManage = (await getAdminRole(session.sub)) === "support";
  await ensureAtheerChampPresentation();
  const rows = await listAtelierPresentations();
  const row = rows[0];
  if (!row) {
    return (
      <section className="space-y-4 pb-16">
        <h1>{locale === "ar" ? "عرض الورشة" : "Atelier presentation"}</h1>
        <p>{locale === "ar" ? "لا يوجد عرض بعد." : "No presentation yet."}</p>
      </section>
    );
  }

  return (
    <section className="space-y-5 pb-16" data-admin-atelier="">
      <header className="rad-phead">
        <div className="min-w-0">
          <p className="mb-1 inline-flex items-center gap-2 text-sm text-[color:var(--rad-muted)]">
            <Hammer className="size-4" strokeWidth={1.5} aria-hidden />
            {locale === "ar" ? "دعم تقني · عرض خاص" : "Tech support · private page"}
          </p>
          <h1 style={{ fontFamily: "var(--rad-font, inherit)" }}>
            {locale === "ar" ? "عرض الورشة للعميل" : "Client atelier presentation"}
          </h1>
          <p>
            {canManage
              ? locale === "ar"
                ? "تحكّم بالنصوص والمواصفات والصور والرابط السري لهذه الصفحة الخاصة."
                : "Control copy, specs, photos, and the secret link for this private page."
              : locale === "ar"
                ? "تعديل المحتوى مخصص لموظف الدعم التقني. يمكنك فتح الرابط السري للمعاينة."
                : "Editing is reserved for tech support. You can open the secret link to preview."}
          </p>
        </div>
      </header>

      {canManage ? (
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
            clientName: row.clientName,
            modelNameAr: row.modelNameAr,
            modelNameEn: row.modelNameEn,
            modelNumber: row.modelNumber,
            headlineAr: row.headlineAr,
            headlineEn: row.headlineEn,
            leadAr: row.leadAr,
            leadEn: row.leadEn,
            workshopNoteAr: row.workshopNoteAr,
            workshopNoteEn: row.workshopNoteEn,
            priceUsd: row.priceUsd,
            whatsappE164: row.whatsappE164,
            heroImagePath: row.heroImagePath,
            sideImagePath: row.sideImagePath,
            oudForm: oudSpecsFormDefaults(row.oudSpecs),
          }}
        />
      ) : (
        <div className="space-y-3 rounded-[12px] border border-[color:var(--rad-bd)] bg-[color:var(--rad-surface2)] p-4">
          <p className="text-sm text-[color:var(--rad-muted)]">
            {locale === "ar" ? "الرابط السري للعميل" : "Client secret link"}
          </p>
          <bdi dir="ltr" className="block break-all text-sm">
            {row.pageUrl}
          </bdi>
          <a
            href={row.pageUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="rad-btn rad-gh rad-sm inline-flex"
          >
            {locale === "ar" ? "فتح المعاينة" : "Open preview"}
          </a>
        </div>
      )}
    </section>
  );
}
