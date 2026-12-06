import Link from "next/link";
import { Download } from "lucide-react";
import { getAdminSession } from "@/lib/auth/admin-session";
import { returnClaimLabel } from "@/lib/returns/admin-labels";
import { canReturns } from "@/lib/returns/permissions";
import { loadReturnsReportsBundle } from "@/lib/returns/reports";
import { getRequestDictionary } from "@/lib/i18n/server";
import { getAdminRole } from "@/lib/staff/roles";

export const dynamic = "force-dynamic";

export default async function AdminReturnsReportsPage() {
  const { locale } = await getRequestDictionary();
  const ar = locale === "ar";
  const session = await getAdminSession();
  const role = session ? await getAdminRole(session.sub) : "support";
  const canExport = canReturns(role, "export");
  const canView = canReturns(role, "view");

  if (!canView) {
    return (
      <p className="text-sm text-[color:var(--rad-tx2)]">
        {ar ? "لا صلاحية لعرض التقارير." : "No permission to view reports."}
      </p>
    );
  }

  const bundle = await loadReturnsReportsBundle();

  return (
    <div className="space-y-6" data-returns-reports>
      <header className="flex flex-wrap items-start justify-between gap-3 max-w-4xl">
        <div className="space-y-1">
          <h2 className="text-lg font-medium text-[color:var(--rad-tx)]">
            {ar ? "تقارير الإرجاع" : "Returns reports"}
          </h2>
          <p className="text-sm text-[color:var(--rad-tx2)]">
            {ar
              ? "نسبة الإرجاع بحسب المنتج والسبب، زمن الحل، المسترد، وأداء الدعم. الأرقام تطابق جدول الطلبات."
              : "Return rate by product and reason, resolution time, refunds, and support performance. Figures match the requests table."}
          </p>
        </div>
        {canExport ? (
          <Link
            href="/api/admin/returns-reports-export"
            prefetch={false}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-[color:var(--rad-bd)] px-3 py-2 text-sm text-[color:var(--rad-tx2)] hover:text-[color:var(--rad-tx)]"
          >
            <Download className="size-3.5" strokeWidth={1.5} aria-hidden />
            {ar ? "تصدير التقارير CSV" : "Export reports CSV"}
          </Link>
        ) : null}
      </header>

      <section
        className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"
        aria-label={ar ? "ملخص التقارير" : "Reports summary"}
      >
        {[
          {
            label: ar ? "إجمالي الطلبات" : "Total requests",
            value: String(bundle.totalRequests),
          },
          {
            label: ar ? "مفتوحة" : "Open",
            value: String(bundle.openCount),
          },
          {
            label: ar ? "مغلقة" : "Closed",
            value: String(bundle.closedCount),
          },
          {
            label: ar ? "متوسط زمن الحل (يوم)" : "Avg resolution (days)",
            value:
              bundle.avgResolutionDays != null
                ? String(bundle.avgResolutionDays)
                : "—",
          },
        ].map((k) => (
          <div key={k.label} className="rad-card p-4">
            <p className="text-xs text-[color:var(--rad-tx2)]">{k.label}</p>
            <p className="mt-1 text-2xl font-medium text-[color:var(--rad-tx)]">
              <bdi dir="ltr">{k.value}</bdi>
            </p>
          </div>
        ))}
      </section>

      <section className="rad-card overflow-x-auto p-4" aria-label={ar ? "حسب المنتج" : "By product"}>
        <h3 className="mb-3 text-sm font-medium text-[color:var(--rad-tx)]">
          {ar ? "بحسب المنتج" : "By product"}
        </h3>
        {bundle.byProduct.length === 0 ? (
          <p className="text-sm text-[color:var(--rad-tx2)]">
            {ar ? "لا بيانات بعد." : "No data yet."}
          </p>
        ) : (
          <table className="w-full min-w-[36rem] text-sm">
            <thead>
              <tr className="border-b border-[color:var(--rad-bd)] text-start text-[color:var(--rad-tx2)]">
                <th className="py-2 pe-3 font-medium">{ar ? "المنتج" : "Product"}</th>
                <th className="py-2 pe-3 font-medium">{ar ? "طلبات" : "Requests"}</th>
                <th className="py-2 pe-3 font-medium">{ar ? "تالف" : "Defects"}</th>
                <th className="py-2 font-medium">{ar ? "مسترد $" : "Refunded $"}</th>
              </tr>
            </thead>
            <tbody>
              {bundle.byProduct.map((p) => (
                <tr key={p.productId} className="border-b border-[color:var(--rad-bd)]/60">
                  <td className="py-2 pe-3 text-[color:var(--rad-tx)]">
                    {ar ? p.nameAr : p.nameEn}
                  </td>
                  <td className="py-2 pe-3">
                    <bdi dir="ltr">{p.requestCount}</bdi>
                  </td>
                  <td className="py-2 pe-3">
                    <bdi dir="ltr">{p.defectCount}</bdi>
                  </td>
                  <td className="py-2">
                    <bdi dir="ltr">{p.refundedUsd}</bdi>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rad-card p-4" aria-label={ar ? "حسب السبب" : "By reason"}>
          <h3 className="mb-3 text-sm font-medium text-[color:var(--rad-tx)]">
            {ar ? "بحسب السبب" : "By reason"}
          </h3>
          {bundle.byClaimKind.length === 0 ? (
            <p className="text-sm text-[color:var(--rad-tx2)]">
              {ar ? "لا بيانات بعد." : "No data yet."}
            </p>
          ) : (
            <ul className="space-y-2 text-sm">
              {bundle.byClaimKind.map((c) => (
                <li
                  key={c.claimKind}
                  className="flex items-center justify-between gap-3 border-b border-[color:var(--rad-bd)]/50 py-2"
                >
                  <span>{returnClaimLabel(c.claimKind, ar)}</span>
                  <span className="text-[color:var(--rad-tx2)]">
                    <bdi dir="ltr">
                      {c.count} · {c.sharePercent}%
                    </bdi>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rad-card p-4" aria-label={ar ? "المسترد شهرياً" : "Monthly refunds"}>
          <h3 className="mb-3 text-sm font-medium text-[color:var(--rad-tx)]">
            {ar ? "المسترد شهرياً" : "Refunds by month"}
          </h3>
          <ul className="space-y-2 text-sm">
            {bundle.refundsByMonth.map((m) => (
              <li
                key={m.month}
                className="flex items-center justify-between gap-3 border-b border-[color:var(--rad-bd)]/50 py-2"
              >
                <bdi dir="ltr">{m.month}</bdi>
                <span className="text-[color:var(--rad-tx2)]">
                  <bdi dir="ltr">
                    ${m.refundedUsd} · {m.refundCount}
                  </bdi>
                </span>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <section className="rad-card overflow-x-auto p-4" aria-label={ar ? "أداء الدعم" : "Support performance"}>
        <h3 className="mb-3 text-sm font-medium text-[color:var(--rad-tx)]">
          {ar ? "أداء الدعم" : "Support performance"}
        </h3>
        {bundle.byAssignee.length === 0 ? (
          <p className="text-sm text-[color:var(--rad-tx2)]">
            {ar ? "لا بيانات بعد." : "No data yet."}
          </p>
        ) : (
          <table className="w-full min-w-[32rem] text-sm">
            <thead>
              <tr className="border-b border-[color:var(--rad-bd)] text-start text-[color:var(--rad-tx2)]">
                <th className="py-2 pe-3 font-medium">{ar ? "المسؤول" : "Assignee"}</th>
                <th className="py-2 pe-3 font-medium">{ar ? "مفتوح" : "Open"}</th>
                <th className="py-2 pe-3 font-medium">{ar ? "مغلق" : "Closed"}</th>
                <th className="py-2 font-medium">{ar ? "متوسط الأيام" : "Avg days"}</th>
              </tr>
            </thead>
            <tbody>
              {bundle.byAssignee.map((a) => (
                <tr
                  key={a.assigneeAdminId || a.assigneeName}
                  className="border-b border-[color:var(--rad-bd)]/60"
                >
                  <td className="py-2 pe-3">{a.assigneeName}</td>
                  <td className="py-2 pe-3">
                    <bdi dir="ltr">{a.openCount}</bdi>
                  </td>
                  <td className="py-2 pe-3">
                    <bdi dir="ltr">{a.closedCount}</bdi>
                  </td>
                  <td className="py-2">
                    <bdi dir="ltr">{a.avgResolutionDays ?? "—"}</bdi>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
}
