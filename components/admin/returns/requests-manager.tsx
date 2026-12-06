"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Clock3,
  Download,
  PackageOpen,
  RotateCcw,
  Settings2,
  Shield,
} from "lucide-react";
import { bulkReturnRequestsAction } from "@/app/returns-actions";
import { ReturnsOverviewCharts } from "@/components/admin/returns/overview-charts";
import { SlaBadge } from "@/components/admin/returns/sla-badge";
import { EmptyState, Pill } from "@/components/ui-kit";
import { Field, Select } from "@/components/ui-kit/field";
import {
  RETURN_ATTENTION_STATUSES,
  RETURN_STATUS_FILTERS,
  returnClaimLabel,
  returnStatusHint,
  returnStatusLabel,
  returnStatusTone,
} from "@/lib/returns/admin-labels";
import { buildReturnsCsv } from "@/lib/returns/admin-service";
import { RETURN_CLAIM_KINDS, RETURN_REQUEST_STATUSES } from "@/lib/returns/types";
import { formErrorClass } from "@/lib/ui/form-classes";
import { cn } from "@/lib/utils";

export type ReturnRequestRow = {
  id: string;
  reference: string;
  status: string;
  claimKind?: string;
  customerName: string;
  customerPhone: string;
  priceUsd: number;
  windowDays: number;
  createdAt: string;
  assigneeAdminId?: string | null;
  assigneeName?: string;
  orderReference?: string;
  retailRequestId?: string | null;
  product: { id: string; slug: string; nameAr: string; nameEn: string };
};

export type ReturnsOverviewProps = {
  openCount: number;
  overdueCount: number;
  avgResolutionDays: number | null;
  refundedThisMonthUsd: number;
  responseSlaDays: number;
};

export function ReturnsRequestsManager({
  rows,
  locale,
  statusFilter,
  claimFilter,
  assigneeFilter,
  overdueFilter = false,
  counts,
  policyEnabled,
  overview,
  byClaimKind,
  timeline,
  admins,
}: {
  rows: ReturnRequestRow[];
  locale: string;
  statusFilter: string;
  claimFilter: string;
  assigneeFilter: string;
  overdueFilter?: boolean;
  counts: Record<string, number>;
  policyEnabled: boolean;
  overview: ReturnsOverviewProps;
  byClaimKind: { key: string; count: number }[];
  timeline: { day: string; requests: number; refunded: number }[];
  admins: { id: string; name: string; email: string }[];
}) {
  const ar = locale === "ar";
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const [selected, setSelected] = useState<Record<string, boolean>>({});

  const total = useMemo(
    () => Object.values(counts).reduce((a, b) => a + b, 0),
    [counts]
  );
  const attention = useMemo(
    () =>
      RETURN_ATTENTION_STATUSES.reduce((sum, s) => sum + (counts[s] || 0), 0),
    [counts]
  );
  const selectedIds = useMemo(
    () => Object.entries(selected).filter(([, v]) => v).map(([id]) => id),
    [selected]
  );

  const kpis = [
    {
      label: ar ? "طلبات مفتوحة" : "Open requests",
      value: overview.openCount,
      href: "/admin/returns",
      icon: RotateCcw,
      tone: "text-[color:var(--rad-tx)]",
      suffix: "",
    },
    {
      label: ar ? "متأخرة عن المهلة" : "Overdue SLA",
      value: overview.overdueCount,
      href: "/admin/returns?overdue=1",
      icon: AlertTriangle,
      tone: "text-[color:var(--rad-err,#ec7c73)]",
      suffix: "",
    },
    {
      label: ar ? "متوسط زمن الحل" : "Avg resolution",
      value:
        overview.avgResolutionDays == null ? "—" : overview.avgResolutionDays,
      href: "/admin/returns?status=COMPLETED",
      icon: Clock3,
      tone: "text-[color:var(--rad-warn,#fbbf24)]",
      suffix: overview.avgResolutionDays == null ? "" : ar ? " يوم" : "d",
    },
    {
      label: ar ? "المسترد هذا الشهر" : "Refunded this month",
      value: `$${overview.refundedThisMonthUsd}`,
      href: "/admin/returns?status=REFUNDED",
      icon: CheckCircle2,
      tone: "text-[color:var(--rad-ac)]",
      suffix: "",
    },
  ];

  function hrefWith(next: {
    status?: string;
    claim?: string;
    assignee?: string;
    overdue?: boolean | "";
  }) {
    const sp = new URLSearchParams();
    const overdue =
      next.overdue !== undefined ? Boolean(next.overdue) : overdueFilter;
    const status = next.status !== undefined ? next.status : statusFilter;
    const claim = next.claim !== undefined ? next.claim : claimFilter;
    const assignee =
      next.assignee !== undefined ? next.assignee : assigneeFilter;
    if (overdue) {
      sp.set("overdue", "1");
    } else if (status) {
      sp.set("status", status);
    }
    if (claim) sp.set("claim", claim);
    if (assignee) sp.set("assignee", assignee);
    const q = sp.toString();
    return q ? `/admin/returns?${q}` : "/admin/returns";
  }

  function exportCsv() {
    const csv = buildReturnsCsv(
      rows.map((r) => ({
        reference: r.reference,
        status: r.status,
        claimKind: r.claimKind || "",
        customerName: r.customerName,
        customerPhone: r.customerPhone,
        priceUsd: r.priceUsd,
        paidUsd: r.priceUsd,
        windowDays: r.windowDays,
        assigneeName: r.assigneeName || "",
        createdAt: r.createdAt,
        productName: ar ? r.product.nameAr : r.product.nameEn,
      }))
    );
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `returns-export-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const serverExportHref = (() => {
    const sp = new URLSearchParams();
    if (overdueFilter) sp.set("overdue", "1");
    else if (statusFilter) sp.set("status", statusFilter);
    if (claimFilter) sp.set("claim", claimFilter);
    if (assigneeFilter) sp.set("assignee", assigneeFilter);
    const q = sp.toString();
    return q
      ? `/api/admin/returns-export?${q}`
      : "/api/admin/returns-export";
  })();

  return (
    <div className="space-y-8" data-returns-board>
      {/* —— Overview strip (KPIs + charts) —— */}
      <section className="space-y-4" aria-labelledby="returns-overview-heading">
        <header className="space-y-2 max-w-3xl">
          <h2
            id="returns-overview-heading"
            className="text-base font-medium text-[color:var(--rad-tx)]"
          >
            {ar ? "نظرة عامة" : "Overview"}
          </h2>
          <p className="text-sm leading-relaxed text-[color:var(--rad-tx2)]">
            {ar
              ? "مؤشرات سريعة ثم قائمة العمل بالأسفل. المتأخر أولاً، والفلاتر في عنوان الصفحة."
              : "Quick KPIs, then the work queue below. Overdue first; filters live in the URL."}
          </p>
          <div className="flex flex-wrap gap-2 items-center">
            <span
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs min-h-9",
                policyEnabled
                  ? "border-[color:var(--rad-ok,#86efac)]/40 text-[color:var(--rad-ok,#86efac)]"
                  : "border-[color:var(--rad-warn,#fbbf24)]/40 text-[color:var(--rad-warn,#fbbf24)]"
              )}
            >
              <Shield className="size-3.5" strokeWidth={1.5} aria-hidden />
              {policyEnabled
                ? ar
                  ? "ختم العناية مفعّل في المتجر"
                  : "Care seal is live on the storefront"
                : ar
                  ? "ختم العناية معطّل — لن تظهر اللوحة للعملاء"
                  : "Care seal is off — customers will not see the panel"}
            </span>
            <Link
              href="/admin/returns/config"
              prefetch={false}
              className="inline-flex items-center gap-1.5 rounded-full border border-[color:var(--rad-bd)] px-3 py-1.5 text-xs min-h-9 text-[color:var(--rad-tx2)] hover:text-[color:var(--rad-tx)]"
            >
              <Settings2 className="size-3.5" strokeWidth={1.5} aria-hidden />
              {ar ? "إعداد السياسة والطبقات" : "Policy & tiers settings"}
            </Link>
            <Link
              href={serverExportHref}
              prefetch={false}
              className="inline-flex items-center gap-1.5 rounded-full border border-[color:var(--rad-bd)] px-3 py-1.5 text-xs min-h-9 text-[color:var(--rad-tx2)] hover:text-[color:var(--rad-tx)]"
            >
              <Download className="size-3.5" strokeWidth={1.5} aria-hidden />
              {ar ? "تصدير CSV (خادم)" : "Export CSV (server)"}
            </Link>
            <button
              type="button"
              onClick={exportCsv}
              className="inline-flex items-center gap-1.5 rounded-full border border-[color:var(--rad-bd)] px-3 py-1.5 text-xs min-h-9 text-[color:var(--rad-tx2)] hover:text-[color:var(--rad-tx)]"
            >
              <Download className="size-3.5" strokeWidth={1.5} aria-hidden />
              {ar ? "تصدير القائمة" : "Export filtered list"}
            </button>
          </div>
        </header>

        <div
          className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"
          aria-label={ar ? "ملخص الإرجاع" : "Returns summary"}
        >
          {kpis.map((k) => {
            const Icon = k.icon;
            return (
              <Link
                key={k.label}
                href={k.href}
                prefetch={false}
                className="rad-card flex items-start gap-3 p-4 min-h-[5.5rem] transition-colors hover:border-[color:var(--rad-ac)]/40"
              >
                <span
                  className={cn(
                    "mt-0.5 grid size-9 place-items-center rounded-full border border-[color:var(--rad-bd)]",
                    k.tone
                  )}
                  aria-hidden
                >
                  <Icon className="size-4" strokeWidth={1.5} />
                </span>
                <span className="min-w-0">
                  <span className="block text-xs text-[color:var(--rad-tx2)]">
                    {k.label}
                  </span>
                  <span className="mt-1 block font-display text-2xl tabular-nums text-[color:var(--rad-tx)]">
                    <bdi dir="ltr">{k.value}</bdi>
                    {k.suffix ? (
                      <span className="text-sm font-sans ms-1">{k.suffix}</span>
                    ) : null}
                  </span>
                </span>
              </Link>
            );
          })}
        </div>

        <ReturnsOverviewCharts
          ar={ar}
          byClaimKind={byClaimKind}
          timeline={timeline}
        />
      </section>

      {/* —— Work queue —— */}
      <section className="space-y-4" aria-labelledby="returns-queue-heading">
        <header className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2
              id="returns-queue-heading"
              className="text-base font-medium text-[color:var(--rad-tx)]"
            >
              {ar ? "قائمة العمل" : "Work queue"}
            </h2>
            <p className="mt-1 text-xs text-[color:var(--rad-tx2)]">
              {ar
                ? `تحتاج إجراء: ${attention} · مهلة الرد: ${overview.responseSlaDays} أيام · الصف كامل قابل للنقر`
                : `Needs action: ${attention} · Response SLA: ${overview.responseSlaDays}d · whole row opens detail`}
            </p>
          </div>
          <span className="inline-flex items-center gap-1 text-xs text-[color:var(--rad-tx2)]">
            <PackageOpen className="size-3.5" strokeWidth={1.5} aria-hidden />
            <bdi dir="ltr">{rows.length}</bdi>
            {ar ? " في العرض" : " shown"}
          </span>
        </header>

        <div
          className="flex flex-wrap gap-2"
          role="navigation"
          aria-label={ar ? "تصفية الحالة" : "Status filter"}
        >
          <Link
            href={hrefWith({ overdue: true, status: "" })}
            prefetch={false}
            className={cn(
              "inline-flex min-h-11 items-center gap-2 rounded-full border px-3 py-2 text-sm",
              overdueFilter
                ? "border-[color:var(--rad-err,#ec7c73)] bg-[color:var(--rad-err,#ec7c73)]/15 text-[color:var(--rad-tx)]"
                : "border-[color:var(--rad-bd)] text-[color:var(--rad-tx2)] hover:text-[color:var(--rad-tx)]"
            )}
          >
            <AlertTriangle className="size-3.5" strokeWidth={1.5} aria-hidden />
            <span>{ar ? "متأخر" : "Overdue"}</span>
            <span className="tabular-nums text-xs opacity-70">
              <bdi dir="ltr">{overview.overdueCount}</bdi>
            </span>
          </Link>
          {RETURN_STATUS_FILTERS.map((s) => {
            const active = !overdueFilter && statusFilter === s;
            const count = s ? counts[s] || 0 : total;
            return (
              <Link
                key={s || "all"}
                href={hrefWith({ status: s, overdue: false })}
                prefetch={false}
                className={cn(
                  "inline-flex min-h-11 items-center gap-2 rounded-full border px-3 py-2 text-sm",
                  active
                    ? "border-[color:var(--rad-ac)] bg-[color:var(--rad-ac)]/15 text-[color:var(--rad-tx)]"
                    : "border-[color:var(--rad-bd)] text-[color:var(--rad-tx2)] hover:text-[color:var(--rad-tx)]"
                )}
                title={s ? returnStatusHint(s, ar) : undefined}
              >
                <span>
                  {s ? returnStatusLabel(s, ar) : ar ? "الكل" : "All"}
                </span>
                <span className="tabular-nums text-xs opacity-70">
                  <bdi dir="ltr">{count}</bdi>
                </span>
              </Link>
            );
          })}
        </div>

        <div className="flex flex-wrap gap-2 items-center">
          <span className="text-xs text-[color:var(--rad-tx2)]">
            {ar ? "السبب:" : "Reason:"}
          </span>
          <Link
            href={hrefWith({ claim: "" })}
            prefetch={false}
            className={cn(
              "rounded-full border px-3 py-1.5 text-xs min-h-9 inline-flex items-center",
              !claimFilter
                ? "border-[color:var(--rad-ac)] bg-[color:var(--rad-ac)]/15"
                : "border-[color:var(--rad-bd)] text-[color:var(--rad-tx2)]"
            )}
          >
            {ar ? "الكل" : "All"}
          </Link>
          {RETURN_CLAIM_KINDS.map((c) => (
            <Link
              key={c}
              href={hrefWith({ claim: c })}
              prefetch={false}
              className={cn(
                "rounded-full border px-3 py-1.5 text-xs min-h-9 inline-flex items-center",
                claimFilter === c
                  ? "border-[color:var(--rad-ac)] bg-[color:var(--rad-ac)]/15"
                  : "border-[color:var(--rad-bd)] text-[color:var(--rad-tx2)]"
              )}
            >
              {returnClaimLabel(c, ar)}
            </Link>
          ))}
          <span className="ms-2 text-xs text-[color:var(--rad-tx2)]">
            {ar ? "المسؤول:" : "Assignee:"}
          </span>
          <Link
            href={hrefWith({ assignee: "" })}
            prefetch={false}
            className={cn(
              "rounded-full border px-3 py-1.5 text-xs min-h-9 inline-flex items-center",
              !assigneeFilter
                ? "border-[color:var(--rad-ac)] bg-[color:var(--rad-ac)]/15"
                : "border-[color:var(--rad-bd)] text-[color:var(--rad-tx2)]"
            )}
          >
            {ar ? "الكل" : "All"}
          </Link>
          <Link
            href={hrefWith({ assignee: "unassigned" })}
            prefetch={false}
            className={cn(
              "rounded-full border px-3 py-1.5 text-xs min-h-9 inline-flex items-center",
              assigneeFilter === "unassigned"
                ? "border-[color:var(--rad-ac)] bg-[color:var(--rad-ac)]/15"
                : "border-[color:var(--rad-bd)] text-[color:var(--rad-tx2)]"
            )}
          >
            {ar ? "غير معيّن" : "Unassigned"}
          </Link>
          {admins.slice(0, 8).map((a) => (
            <Link
              key={a.id}
              href={hrefWith({ assignee: a.id })}
              prefetch={false}
              className={cn(
                "rounded-full border px-3 py-1.5 text-xs min-h-9 inline-flex items-center",
                assigneeFilter === a.id
                  ? "border-[color:var(--rad-ac)] bg-[color:var(--rad-ac)]/15"
                  : "border-[color:var(--rad-bd)] text-[color:var(--rad-tx2)]"
              )}
            >
              {a.name || a.email}
            </Link>
          ))}
        </div>

        {selectedIds.length > 0 ? (
          <form
            className="rad-card flex flex-wrap items-end gap-3 p-4"
            onSubmit={(e) => {
              e.preventDefault();
              const fd = new FormData(e.currentTarget);
              fd.set("ids", selectedIds.join(","));
              setError(null);
              start(async () => {
                const res = await bulkReturnRequestsAction(fd);
                if (!res.ok) setError(res.error);
                else {
                  setSelected({});
                  router.refresh();
                }
              });
            }}
          >
            <p className="w-full text-sm text-[color:var(--rad-tx)]">
              {ar ? "إجراء جماعي على" : "Bulk action on"}{" "}
              <bdi dir="ltr">{selectedIds.length}</bdi>
            </p>
            <Field label={ar ? "الحالة" : "Status"}>
              <Select name="status" defaultValue="">
                <option value="">{ar ? "— لا تغيير —" : "— no change —"}</option>
                {RETURN_REQUEST_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {returnStatusLabel(s, ar)}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label={ar ? "المسؤول" : "Assignee"}>
              <Select name="assigneeAdminId" defaultValue="">
                <option value="">{ar ? "— لا تغيير —" : "— no change —"}</option>
                <option value="__clear__">
                  {ar ? "إلغاء التعيين" : "Unassign"}
                </option>
                {admins.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name || a.email}
                  </option>
                ))}
              </Select>
            </Field>
            <button
              type="submit"
              className="rad-btn rad-pri rad-sm min-h-11"
              disabled={pending}
            >
              {ar ? "تطبيق" : "Apply"}
            </button>
          </form>
        ) : null}

        {error ? (
          <p role="alert" className={formErrorClass}>
            {error}
          </p>
        ) : null}

        {!rows.length ? (
          <EmptyState
            large
            title={
              statusFilter || claimFilter || assigneeFilter || overdueFilter
                ? ar
                  ? "لا طلبات في هذا الفلتر"
                  : "No requests in this filter"
                : ar
                  ? "لا طلبات عناية بعد"
                  : "No aftercare requests yet"
            }
            body={
              statusFilter
                ? returnStatusHint(statusFilter, ar) ||
                  (ar
                    ? "جرّب تصفية أخرى أو امسح الفلتر."
                    : "Try another filter or clear it.")
                : ar
                  ? "عندما يصل طلب عبر واتساب وتنشئه من البحث أعلاه، يظهر هنا للمراجعة."
                  : "When a WhatsApp handoff is matched and created above, it appears here for review."
            }
            icon={<RotateCcw className="size-6" strokeWidth={1.5} />}
            action={
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                {statusFilter || claimFilter || assigneeFilter || overdueFilter ? (
                  <Link
                    href="/admin/returns"
                    className="rad-btn rad-ghost rad-sm"
                    prefetch={false}
                  >
                    {ar ? "عرض الكل" : "Show all"}
                  </Link>
                ) : null}
                <Link
                  href="/admin/returns/config"
                  className="rad-btn rad-pri rad-sm"
                  prefetch={false}
                >
                  {ar ? "مراجعة السياسة" : "Review policy"}
                </Link>
              </div>
            }
          />
        ) : (
          <ul className="space-y-2" aria-label={ar ? "قائمة العمل" : "Work queue"}>
            {/* Column hints — desktop */}
            <li
              className="hidden lg:grid grid-cols-[2.75rem_minmax(0,1.1fr)_minmax(0,1fr)_minmax(0,0.9fr)_auto_auto_minmax(0,0.8fr)] gap-3 px-4 text-[11px] uppercase tracking-wide text-[color:var(--rad-tx2)]"
              aria-hidden
            >
              <span />
              <span>{ar ? "المرجع" : "Reference"}</span>
              <span>{ar ? "الطلب الأصلي" : "Retail order"}</span>
              <span>{ar ? "النوع" : "Type"}</span>
              <span>{ar ? "الحالة" : "Status"}</span>
              <span>SLA</span>
              <span>{ar ? "المسؤول" : "Assignee"}</span>
            </li>
            {rows.map((row) => {
              const name = ar ? row.product.nameAr : row.product.nameEn;
              const orderRef =
                row.orderReference ||
                (ar ? "بدون مرجع طلب" : "No order ref");
              return (
                <li key={row.id}>
                  <article className="rad-card group relative overflow-hidden transition-colors hover:border-[color:var(--rad-ac)]/35">
                    <div className="grid items-center gap-2 p-3 ps-2 sm:p-4 lg:grid-cols-[2.75rem_minmax(0,1.1fr)_minmax(0,1fr)_minmax(0,0.9fr)_auto_auto_minmax(0,0.8fr)] lg:gap-3">
                      <label className="inline-flex min-h-11 min-w-11 items-center justify-center">
                        <input
                          type="checkbox"
                          className="size-4"
                          checked={Boolean(selected[row.id])}
                          onChange={(e) =>
                            setSelected((prev) => ({
                              ...prev,
                              [row.id]: e.target.checked,
                            }))
                          }
                          aria-label={
                            ar
                              ? `تحديد ${row.reference}`
                              : `Select ${row.reference}`
                          }
                        />
                      </label>

                      <Link
                        href={`/admin/returns/${row.id}`}
                        prefetch={false}
                        className="min-w-0 space-y-1 rounded-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--rad-ac)]"
                      >
                        <span className="font-medium text-[color:var(--rad-tx)]">
                          <bdi dir="ltr">{row.reference}</bdi>
                        </span>
                        <p className="truncate text-xs text-[color:var(--rad-tx2)]">
                          {name}
                          {" · "}
                          {row.customerName}
                        </p>
                      </Link>

                      <div className="min-w-0 text-sm">
                        {row.retailRequestId ? (
                          <Link
                            href={`/admin/requests/${row.retailRequestId}`}
                            prefetch={false}
                            className="underline-offset-2 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--rad-ac)]"
                          >
                            <bdi dir="ltr">{orderRef}</bdi>
                          </Link>
                        ) : (
                          <bdi dir="ltr" className="text-[color:var(--rad-tx2)]">
                            {orderRef}
                          </bdi>
                        )}
                        <p className="mt-0.5 text-xs text-[color:var(--rad-tx2)]">
                          <bdi dir="ltr">${row.priceUsd}</bdi>
                        </p>
                      </div>

                      <Link
                        href={`/admin/returns/${row.id}`}
                        prefetch={false}
                        className="text-sm text-[color:var(--rad-tx2)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--rad-ac)]"
                      >
                        {row.claimKind
                          ? returnClaimLabel(row.claimKind, ar)
                          : "—"}
                      </Link>

                      <Link
                        href={`/admin/returns/${row.id}`}
                        prefetch={false}
                        className="focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--rad-ac)]"
                      >
                        <Pill tone={returnStatusTone(row.status)}>
                          {returnStatusLabel(row.status, ar)}
                        </Pill>
                      </Link>

                      <Link
                        href={`/admin/returns/${row.id}`}
                        prefetch={false}
                        className="focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--rad-ac)]"
                      >
                        <SlaBadge
                          createdAt={row.createdAt}
                          responseSlaDays={overview.responseSlaDays}
                          status={row.status}
                          ar={ar}
                        />
                      </Link>

                      <Link
                        href={`/admin/returns/${row.id}`}
                        prefetch={false}
                        className="text-sm text-[color:var(--rad-tx2)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--rad-ac)]"
                      >
                        {row.assigneeName
                          ? row.assigneeName
                          : ar
                            ? "غير معيّن"
                            : "Unassigned"}
                      </Link>
                    </div>
                  </article>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
