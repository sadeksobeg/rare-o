import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, ExternalLink } from "lucide-react";
import { AtelierEditor } from "@/components/admin/atelier-editor";
import { AtelierPageMeta } from "@/components/admin/atelier-page-meta";
import { requireAdminSessionOrRedirect } from "@/lib/auth/admin-session";
import { atelierEditorModel } from "@/lib/atelier/editor-model";
import { getAtelierById } from "@/lib/atelier/service";
import { getRequestDictionary } from "@/lib/i18n/server";
import { getAdminRole } from "@/lib/staff/roles";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
  title: "تحرير صفحة ورشة · Atelier page — RARE OUD Admin",
};

/** One atelier page: its look and name, then the full dossier editor. */
export default async function AdminAtelierPageEditor({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await requireAdminSessionOrRedirect();
  const { id } = await params;
  const { dict, locale } = await getRequestDictionary();
  const ar = locale === "ar";
  const canManage = (await getAdminRole(session.sub)) === "support";
  const row = await getAtelierById(id);
  if (!row) notFound();
  const Back = ar ? ArrowRight : ArrowLeft;
  const client = `${row.clientTitleAr} ${row.clientNameAr}`.trim();
  const name = row.label || client || row.orderReference || (ar ? "صفحة بلا اسم" : "Untitled page");

  return (
    <section className="space-y-6 pb-16" data-admin-atelier-page="">
      <header className="sps-head">
        <div className="min-w-0">
          <Link href="/admin/atelier" prefetch={false} className="sps-back">
            <Back width={14} height={14} strokeWidth={1.5} aria-hidden />
            {ar ? "صفحات الورشة" : "Atelier pages"}
          </Link>
          <h1>{name}</h1>
          <p>
            {[client && row.label ? client : "", row.orderReference].filter(Boolean).join(" · ") ||
              (ar ? "مسودة جديدة" : "New draft")}
          </p>
        </div>
        <a href={`${row.pageUrl}?preview=1`} target="_blank" rel="noopener noreferrer" className="rad-btn rad-gh">
          <ExternalLink width={16} height={16} strokeWidth={1.5} aria-hidden />
          {ar ? "معاينة الصفحة" : "Preview the page"}
        </a>
      </header>

      {canManage ? (
        <>
          <AtelierPageMeta id={row.id} locale={ar ? "ar" : "en"} label={row.label} themeKey={row.themeKey} />
          <AtelierEditor
            locale={locale}
            formLabels={dict.adminUi.form}
            translate={{
              translateSuggest: dict.adminUi.form.translateSuggest,
              translatePending: dict.adminUi.form.translatePending,
              translateFailed: dict.adminUi.form.translateFailed,
            }}
            row={atelierEditorModel(row)}
          />
        </>
      ) : (
        <p className="sps-empty">
          {ar
            ? "التعديل مخصص لموظف الدعم التقني. يمكنك فتح المعاينة."
            : "Editing is reserved for tech support. You can open the preview."}
        </p>
      )}
    </section>
  );
}
