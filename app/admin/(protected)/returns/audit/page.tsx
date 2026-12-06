import Link from "next/link";
import { Download } from "lucide-react";
import { getAdminSession } from "@/lib/auth/admin-session";
import { listReturnsAuditLog } from "@/lib/returns/audit-list";
import { canReturns } from "@/lib/returns/permissions";
import { formatDate, formatRelative } from "@/lib/i18n/format";
import { getRequestDictionary } from "@/lib/i18n/server";
import { getAdminRole } from "@/lib/staff/roles";

export const dynamic = "force-dynamic";

export default async function AdminReturnsAuditPage({
  searchParams,
}: {
  searchParams: Promise<{ action?: string }>;
}) {
  const { locale } = await getRequestDictionary();
  const ar = locale === "ar";
  const sp = await searchParams;
  const actionFilter = (sp.action || "returns.").trim() || "returns.";
  const session = await getAdminSession();
  const role = session ? await getAdminRole(session.sub) : "support";

  if (!canReturns(role, "audit_view")) {
    return (
      <p className="text-sm text-[color:var(--rad-tx2)]">
        {ar ? "لا صلاحية لعرض سجل التدقيق." : "No permission to view the audit log."}
      </p>
    );
  }

  const { rows, total } = await listReturnsAuditLog({
    actionContains: actionFilter,
    take: 100,
  });
  const canExport = canReturns(role, "export");

  return (
    <div className="space-y-6" data-returns-audit>
      <header className="flex flex-wrap items-start justify-between gap-3 max-w-4xl">
        <div className="space-y-1">
          <h2 className="text-lg font-medium text-[color:var(--rad-tx)]">
            {ar ? "سجل تدقيق الإرجاع" : "Returns audit log"}
          </h2>
          <p className="text-sm text-[color:var(--rad-tx2)]">
            {ar
              ? "من فعل ماذا ومتى، مع القيم قبل وبعد. السجل لا يُحذف ولا يُعدَّل. بلا بيانات عميل حساسة في الملخص."
              : "Who did what and when, with before/after values. Append-only. No sensitive customer fields in the summary."}
          </p>
          <p className="text-xs text-[color:var(--rad-tx2)]">
            {ar ? `المعروض ${rows.length} من ${total}` : `Showing ${rows.length} of ${total}`}
          </p>
        </div>
        {canExport ? (
          <Link
            href={`/api/admin/returns-audit-export?action=${encodeURIComponent(actionFilter)}`}
            prefetch={false}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-[color:var(--rad-bd)] px-3 py-2 text-sm text-[color:var(--rad-tx2)] hover:text-[color:var(--rad-tx)]"
          >
            <Download className="size-3.5" strokeWidth={1.5} aria-hidden />
            {ar ? "تصدير التدقيق CSV" : "Export audit CSV"}
          </Link>
        ) : null}
      </header>

      <form className="flex flex-wrap gap-2 items-end" method="get">
        <label className="block text-sm">
          <span className="mb-1 block text-[color:var(--rad-tx2)]">
            {ar ? "تصفية الإجراء" : "Filter action"}
          </span>
          <input
            name="action"
            defaultValue={actionFilter}
            className="min-h-11 rounded-lg border border-[color:var(--rad-bd)] bg-transparent px-3 text-sm"
            dir="ltr"
          />
        </label>
        <button
          type="submit"
          className="min-h-11 rounded-full border border-[color:var(--rad-bd)] px-4 text-sm"
        >
          {ar ? "تطبيق" : "Apply"}
        </button>
      </form>

      {rows.length === 0 ? (
        <p className="text-sm text-[color:var(--rad-tx2)]">
          {ar ? "لا إدخالات تدقيق بعد." : "No audit entries yet."}
        </p>
      ) : (
        <ul className="space-y-3">
          {rows.map((row) => (
            <li key={row.id} className="rad-card p-4 text-sm">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="font-medium text-[color:var(--rad-tx)]">
                  <bdi dir="ltr">{row.action}</bdi>
                </p>
                <p className="text-xs text-[color:var(--rad-tx2)]">
                  {formatRelative(row.createdAt, locale)} ·{" "}
                  <bdi dir="ltr">{formatDate(row.createdAt, locale)}</bdi>
                </p>
              </div>
              <p className="mt-1 text-[color:var(--rad-tx2)]">
                {row.adminName}
                {row.target ? (
                  <>
                    {" · "}
                    <bdi dir="ltr">{row.target}</bdi>
                  </>
                ) : null}
              </p>
              {row.changes.length > 0 ? (
                <ul className="mt-3 space-y-1 border-t border-[color:var(--rad-bd)]/60 pt-3 text-xs">
                  {row.changes.slice(0, 12).map((c) => (
                    <li key={`${row.id}-${c.field}`} className="flex flex-wrap gap-2">
                      <span className="text-[color:var(--rad-tx)]">{c.field}</span>
                      <span className="text-[color:var(--rad-tx2)]">
                        <bdi dir="ltr">
                          {String(c.from ?? "—")} → {String(c.to ?? "—")}
                        </bdi>
                      </span>
                    </li>
                  ))}
                </ul>
              ) : row.before || row.after ? (
                <pre className="mt-3 overflow-x-auto rounded-lg border border-[color:var(--rad-bd)]/50 bg-[color:var(--rad-surface2)] p-3 text-[11px] leading-relaxed text-[color:var(--rad-tx2)]" dir="ltr">
                  {JSON.stringify({ before: row.before, after: row.after }, null, 2)}
                </pre>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
