"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Clock3,
  Download,
  FolderPlus,
  Inbox,
  RotateCcw,
  Settings2,
  ShieldCheck,
  ShieldOff,
  X,
} from "lucide-react";
import { bulkReturnRequestsAction } from "@/app/returns-actions";
import { AdminCreateReturnPanel } from "@/components/admin/returns/admin-create-return";
import { ReturnsOverviewCharts } from "@/components/admin/returns/overview-charts";
import { SlaBadge } from "@/components/admin/returns/sla-badge";
import {
  BulkBar,
  Card,
  CardHeader,
  DataTable,
  EmptyState,
  FilterBar,
  Modal,
  NoResults,
  Pill,
  SegControl,
  type DataTableColumn,
  type FilterChip,
} from "@/components/ui-kit";
import { Field, Select } from "@/components/ui-kit/field";
import {
  RETURN_ATTENTION_STATUSES,
  RETURN_OPEN_STATUSES,
  returnClaimLabel,
  returnNextAction,
  returnStatusLabel,
  returnStatusTone,
} from "@/lib/returns/admin-labels";
import { buildReturnsCsv } from "@/lib/returns/admin-service";
import { computeReturnSla } from "@/lib/returns/sla";
import { allowedNextReturnStatuses } from "@/lib/returns/status-flow";
import { RETURN_CLAIM_KINDS, RETURN_REQUEST_STATUSES } from "@/lib/returns/types";
import { formErrorClass } from "@/lib/ui/form-classes";
import { formatMaskedPhone } from "@/lib/whatsapp/messaging/phone-format";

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

type View = "attention" | "overdue" | "open" | "closed" | "all";

const CLOSED = new Set(["COMPLETED", "CANCELLED", "REFUNDED", "REJECTED"]);

/**
 * Returns board, built from the same kit as the retail requests list: a short
 * "how it works" strip, four numbers, then one table with clear tabs and a
 * "next step" column. Filters are client-side over the latest 200 files.
 */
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
  const searchParams = useSearchParams();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<string[]>([]);
  const [createOpen, setCreateOpen] = useState(searchParams.get("new") === "1");
  const [view, setView] = useState<View>(
    overdueFilter ? "overdue" : statusFilter ? "all" : "attention"
  );
  const [status, setStatus] = useState(statusFilter);
  const [claim, setClaim] = useState(claimFilter);
  const [assignee, setAssignee] = useState(assigneeFilter);
  const [q, setQ] = useState("");

  const sla = useMemo(() => {
    const now = new Date();
    const map = new Map<string, ReturnType<typeof computeReturnSla>["state"]>();
    for (const r of rows) {
      map.set(
        r.id,
        computeReturnSla({
          createdAt: r.createdAt,
          responseSlaDays: overview.responseSlaDays,
          status: r.status,
          now,
        }).state
      );
    }
    return map;
  }, [rows, overview.responseSlaDays]);

  const inView = (r: ReturnRequestRow, v: View) => {
    switch (v) {
      case "attention":
        return (RETURN_ATTENTION_STATUSES as string[]).includes(r.status) || r.status === "APPROVED";
      case "overdue":
        return sla.get(r.id) === "overdue";
      case "open":
        return (RETURN_OPEN_STATUSES as string[]).includes(r.status);
      case "closed":
        return CLOSED.has(r.status);
      default:
        return true;
    }
  };

  const viewCounts = useMemo(() => {
    const c: Record<View, number> = { attention: 0, overdue: 0, open: 0, closed: 0, all: rows.length };
    for (const r of rows) {
      (["attention", "overdue", "open", "closed"] as View[]).forEach((v) => {
        if (inView(r, v)) c[v] += 1;
      });
    }
    return c;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rows, sla]);

  const needle = q.trim().toLowerCase();
  const shown = rows.filter((r) => {
    if (!inView(r, view)) return false;
    if (status && r.status !== status) return false;
    if (claim && r.claimKind !== claim) return false;
    if (assignee === "unassigned" && r.assigneeAdminId) return false;
    if (assignee && assignee !== "unassigned" && r.assigneeAdminId !== assignee) return false;
    if (needle) {
      const hay = [
        r.reference,
        r.orderReference,
        r.customerName,
        r.customerPhone,
        r.product.nameAr,
        r.product.nameEn,
      ]
        .join(" ")
        .toLowerCase();
      if (!hay.includes(needle)) return false;
    }
    return true;
  });

  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  const filtered = Boolean(status || claim || assignee || needle) || view !== "all";

  // Bulk: only offer statuses every selected file may move to.
  const bulkStatuses = useMemo(() => {
    const picked = rows.filter((r) => selected.includes(r.id));
    if (!picked.length) return [];
    return RETURN_REQUEST_STATUSES.filter((s) =>
      picked.every((r) => allowedNextReturnStatuses(r.status).includes(s))
    );
  }, [rows, selected]);

  function exportCsv() {
    const csv = buildReturnsCsv(
      shown.map((r) => ({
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
    a.download = `returns-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const dateFmt = new Intl.DateTimeFormat(ar ? "ar" : "en", {
    day: "numeric",
    month: "short",
    numberingSystem: "latn",
  });

  const steps = ar
    ? [
        ["رسالة على واتساب", "يضغط العميل «ابدأ طلب إرجاع» فتصلك رسالة تبدأ بـ [RAREOUD-RETURNS]."],
        ["افتح ملفاً", "من «فتح ملف إرجاع» بإدخال رقم الطلب، ثم أرسل له رابط التتبّع."],
        ["قرّر", "اطلب صوراً، أو اقبل، أو ارفض — خلال مهلة الرد."],
        ["استلم وافحص", "بعد القبول يشحن العميل القطعة، وتفحصها عند وصولها."],
        ["استبدل أو استرد، ثم أغلق", "سجّل الاسترداد أو الاستبدال، وأغلق الملف."],
      ]
    : [
        ["A WhatsApp message", "The customer taps “Start a return”; a message tagged [RAREOUD-RETURNS] arrives."],
        ["Open a file", "Use “Open a return file” with the order number, then send the track link."],
        ["Decide", "Ask for photos, approve or reject — within the reply window."],
        ["Receive and inspect", "Once approved the customer ships the piece; inspect it on arrival."],
        ["Replace or refund, then close", "Record the refund or replacement and close the file."],
      ];

  const kpis = [
    {
      label: ar ? "تحتاج إجراء منك" : "Need your action",
      value: String(viewCounts.attention),
      icon: Inbox,
      tone: "var(--rad-ac)",
      onClick: () => setView("attention"),
    },
    {
      label: ar ? "متأخرة عن مهلة الرد" : "Past the reply window",
      value: String(viewCounts.overdue),
      icon: AlertTriangle,
      tone: viewCounts.overdue ? "var(--rad-err)" : "var(--rad-tx3)",
      onClick: () => setView("overdue"),
    },
    {
      label: ar ? "مُسترد هذا الشهر" : "Refunded this month",
      value: `$${overview.refundedThisMonthUsd.toLocaleString("en-US")}`,
      icon: CheckCircle2,
      tone: "var(--rad-ok)",
      onClick: () => {
        setView("all");
        setStatus("REFUNDED");
      },
    },
    {
      label: ar ? "متوسط مدة الحل" : "Average time to resolve",
      value:
        overview.avgResolutionDays == null
          ? "—"
          : ar
            ? `${overview.avgResolutionDays} يوم`
            : `${overview.avgResolutionDays} d`,
      icon: Clock3,
      tone: "var(--rad-tx2)",
      onClick: () => setView("closed"),
    },
  ];

  const columns: DataTableColumn<ReturnRequestRow>[] = [
    {
      id: "reference",
      header: ar ? "الملف" : "File",
      mobileSlot: "id",
      cell: (r) => (
        <span className="grid gap-0.5">
          <span className="rad-mono">{r.reference}</span>
          <span className="rad-dim tabular-nums" style={{ fontSize: 12 }}>
            {dateFmt.format(new Date(r.createdAt))}
          </span>
        </span>
      ),
    },
    {
      id: "customer",
      header: ar ? "العميل والقطعة" : "Customer & piece",
      mobileSlot: "who",
      cell: (r) => (
        <div className="grid min-w-0 gap-0.5">
          <b className="truncate" style={{ fontWeight: 600 }}>
            {r.customerName}
          </b>
          <span className="rad-dim truncate" style={{ fontSize: 13 }}>
            {ar ? r.product.nameAr : r.product.nameEn}
            {" · "}
            <bdi dir="ltr">${r.priceUsd.toLocaleString("en-US")}</bdi>
          </span>
          <span className="rad-dim" style={{ fontSize: 12 }}>
            <bdi dir="ltr">{formatMaskedPhone(r.customerPhone) || r.customerPhone}</bdi>
            {r.orderReference ? (
              <>
                {" · "}
                <bdi dir="ltr">{r.orderReference}</bdi>
              </>
            ) : null}
          </span>
        </div>
      ),
    },
    {
      id: "claim",
      header: ar ? "المشكلة" : "Problem",
      hideOnMobile: true,
      cell: (r) => (
        <span className="rad-dim">{r.claimKind ? returnClaimLabel(r.claimKind, ar) : "—"}</span>
      ),
    },
    {
      id: "status",
      header: ar ? "الحالة" : "Status",
      mobileSlot: "status",
      cell: (r) => <Pill tone={returnStatusTone(r.status)}>{returnStatusLabel(r.status, ar)}</Pill>,
    },
    {
      id: "next",
      header: ar ? "الخطوة التالية" : "Next step",
      hideOnMobile: true,
      cell: (r) => (
        <span
          style={{
            fontSize: 13,
            color: CLOSED.has(r.status) && r.status !== "REFUNDED" && r.status !== "REJECTED"
              ? "var(--rad-tx3)"
              : "var(--rad-tx)",
          }}
        >
          {returnNextAction(r.status, ar)}
        </span>
      ),
    },
    {
      id: "sla",
      header: ar ? "مهلة الرد" : "Reply by",
      hideOnMobile: true,
      cell: (r) => (
        <SlaBadge
          createdAt={r.createdAt}
          responseSlaDays={overview.responseSlaDays}
          status={r.status}
          ar={ar}
        />
      ),
    },
    {
      id: "assignee",
      header: ar ? "المسؤول" : "Owner",
      hideOnMobile: true,
      cell: (r) => (
        <span className="rad-dim">{r.assigneeName || (ar ? "غير معيّن" : "Unassigned")}</span>
      ),
    },
  ];

  const chips: FilterChip[] = [
    ...(status
      ? [
          {
            id: "status",
            label: (
              <>
                {returnStatusLabel(status, ar)}
                <X width={12} height={12} strokeWidth={1.5} aria-hidden />
              </>
            ),
            active: true,
            onClick: () => setStatus(""),
          },
        ]
      : []),
    ...RETURN_CLAIM_KINDS.map((c) => ({
      id: c,
      label: returnClaimLabel(c, ar),
      active: claim === c,
      onClick: () => setClaim(claim === c ? "" : c),
      hideOnMobile: true,
    })),
  ];

  return (
    <div className="space-y-5" data-returns-board>
      {/* Status line + main actions */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/admin/returns/config"
          prefetch={false}
          className="inline-flex min-h-9 items-center gap-2 rounded-full border px-3 py-1.5 text-sm"
          style={{
            borderColor: policyEnabled
              ? "color-mix(in srgb, var(--rad-ok) 45%, transparent)"
              : "color-mix(in srgb, var(--rad-warn) 45%, transparent)",
            color: policyEnabled ? "var(--rad-ok)" : "var(--rad-warn)",
          }}
        >
          {policyEnabled ? (
            <ShieldCheck width={15} height={15} strokeWidth={1.5} aria-hidden />
          ) : (
            <ShieldOff width={15} height={15} strokeWidth={1.5} aria-hidden />
          )}
          {policyEnabled
            ? ar
              ? "الإرجاع مفعّل في المتجر"
              : "Returns are live on the store"
            : ar
              ? "الإرجاع معطّل — لا يراه العملاء"
              : "Returns are off — customers don't see them"}
        </Link>
        <div className="flex flex-wrap items-center gap-2">
          <Link href="/admin/returns/config" prefetch={false} className="rad-btn rad-gh rad-sm min-h-10">
            <Settings2 width={15} height={15} strokeWidth={1.5} aria-hidden />
            {ar ? "السياسة والمدد" : "Policy & windows"}
          </Link>
          <button type="button" className="rad-btn rad-pri rad-sm min-h-10" onClick={() => setCreateOpen(true)}>
            <FolderPlus width={15} height={15} strokeWidth={1.5} aria-hidden />
            {ar ? "فتح ملف إرجاع" : "Open a return file"}
          </button>
        </div>
      </div>

      {/* How it works */}
      <Card className="rt-flow" aria-label={ar ? "كيف يعمل الإرجاع" : "How returns work"}>
        <ol className="rt-flow__list">
          {steps.map(([title, body], i) => (
            <li key={title} className="rt-flow__step">
              <span className="rt-flow__num" aria-hidden>
                {i + 1}
              </span>
              <span className="grid gap-0.5">
                <b>{title}</b>
                <span>{body}</span>
              </span>
            </li>
          ))}
        </ol>
      </Card>

      {/* Numbers */}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((k) => (
          <button
            key={k.label}
            type="button"
            onClick={k.onClick}
            className="rad-card flex items-center gap-3 p-4 text-start transition-colors hover:border-[color:var(--rad-ac)]"
          >
            <span
              className="grid size-10 shrink-0 place-items-center rounded-full border border-[color:var(--rad-bd)]"
              style={{ color: k.tone }}
              aria-hidden
            >
              <k.icon width={18} height={18} strokeWidth={1.5} />
            </span>
            <span className="grid min-w-0 gap-0.5">
              <span className="text-xs text-[color:var(--rad-tx2)]">{k.label}</span>
              <span className="font-display text-2xl tabular-nums text-[color:var(--rad-tx)]">
                <bdi dir="ltr">{k.value}</bdi>
              </span>
            </span>
          </button>
        ))}
      </div>

      {/* Files */}
      <Card padded={false} className="overflow-hidden" aria-label={ar ? "ملفات الإرجاع" : "Return files"}>
        <CardHeader
          className="!pb-3.5"
          title={ar ? "ملفات الإرجاع" : "Return files"}
          count={total}
          actions={
            <SegControl
              aria-label={ar ? "عرض الملفات" : "File view"}
              className="w-full max-w-full"
              value={view}
              onChange={(v) => {
                setView(v as View);
                setSelected([]);
              }}
              items={[
                { value: "attention", label: ar ? "تحتاج إجراء" : "Needs action", count: viewCounts.attention },
                { value: "overdue", label: ar ? "متأخرة" : "Overdue", count: viewCounts.overdue },
                { value: "open", label: ar ? "مفتوحة" : "Open", count: viewCounts.open },
                { value: "closed", label: ar ? "منتهية" : "Finished", count: viewCounts.closed },
                { value: "all", label: ar ? "الكل" : "All", count: viewCounts.all },
              ]}
            />
          }
        />
        <FilterBar
          searchValue={q}
          onSearchChange={setQ}
          searchLabel={ar ? "بحث في الملفات" : "Search files"}
          searchPlaceholder={ar ? "رقم الملف أو الطلب، اسم العميل، القطعة…" : "File or order number, customer, piece…"}
          chips={chips}
          endSlot={
            <div className="flex items-center gap-2">
              <label className="sr-only" htmlFor="rt-assignee">
                {ar ? "المسؤول" : "Owner"}
              </label>
              <select
                id="rt-assignee"
                className="rad-fch min-h-9"
                value={assignee}
                onChange={(e) => setAssignee(e.target.value)}
              >
                <option value="">{ar ? "كل المسؤولين" : "All owners"}</option>
                <option value="unassigned">{ar ? "غير معيّن" : "Unassigned"}</option>
                {admins.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name || a.email}
                  </option>
                ))}
              </select>
              <button type="button" className="rad-fch min-h-9" onClick={exportCsv}>
                <Download width={14} height={14} strokeWidth={1.5} aria-hidden />
                {ar ? "تصدير" : "Export"}
              </button>
            </div>
          }
        />

        {error ? (
          <p role="alert" className={`${formErrorClass} mx-4`}>
            {error}
          </p>
        ) : null}

        {total === 0 ? (
          <EmptyState
            large
            title={ar ? "لا ملفات إرجاع بعد" : "No return files yet"}
            body={
              ar
                ? "حين تصلك رسالة إرجاع على واتساب، افتح لها ملفاً من زر «فتح ملف إرجاع»."
                : "When a return message reaches WhatsApp, open a file for it with “Open a return file”."
            }
            icon={<RotateCcw width={26} height={26} strokeWidth={1.5} aria-hidden />}
            action={
              <button type="button" className="rad-btn rad-pri rad-sm" onClick={() => setCreateOpen(true)}>
                {ar ? "فتح ملف إرجاع" : "Open a return file"}
              </button>
            }
          />
        ) : !shown.length ? (
          <NoResults
            title={
              view === "attention" && !status && !claim && !assignee && !needle
                ? ar
                  ? "لا شيء ينتظرك الآن"
                  : "Nothing is waiting on you"
                : ar
                  ? "لا ملفات تطابق هذا العرض"
                  : "No files match this view"
            }
            body={
              ar ? "كل الملفات المفتوحة في مسارها. راجع «الكل» لرؤية السجل." : "Every open file is on track. See “All” for history."
            }
            icon={<CheckCircle2 width={26} height={26} strokeWidth={1.5} aria-hidden />}
            action={
              filtered ? (
                <button
                  type="button"
                  className="rad-btn rad-gh rad-sm"
                  onClick={() => {
                    setView("all");
                    setStatus("");
                    setClaim("");
                    setAssignee("");
                    setQ("");
                  }}
                >
                  {ar ? "عرض كل الملفات" : "Show all files"}
                </button>
              ) : null
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <DataTable
              columns={columns}
              rows={shown}
              getRowId={(r) => r.id}
              selectable
              selectedIds={selected}
              onSelectionChange={setSelected}
              selectAllLabel={ar ? "تحديد الكل" : "Select all"}
              selectRowLabel={(r) => (ar ? `تحديد ${r.reference}` : `Select ${r.reference}`)}
              onRowClick={(r) => router.push(`/admin/returns/${r.id}`)}
            />
          </div>
        )}
        <div className="rad-pgn">
          <span>
            {ar
              ? `${shown.length} من ${rows.length} ملف · مهلة الرد ${overview.responseSlaDays} أيام عمل`
              : `${shown.length} of ${rows.length} files · reply within ${overview.responseSlaDays} business days`}
          </span>
        </div>
      </Card>

      <BulkBar
        open={selected.length > 0}
        countLabel={ar ? `${selected.length} محدد` : `${selected.length} selected`}
        clearLabel={ar ? "إلغاء التحديد" : "Clear"}
        onClear={() => setSelected([])}
        toolbarLabel={ar ? "إجراء على المحدد" : "Bulk actions"}
      >
        <form
          className="flex flex-wrap items-end gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            const fd = new FormData(e.currentTarget);
            fd.set("ids", selected.join(","));
            setError(null);
            start(async () => {
              const res = await bulkReturnRequestsAction(fd);
              if (!res.ok) setError(ar ? "تعذّر تطبيق الإجراء." : "Could not apply the action.");
              else {
                setSelected([]);
                router.refresh();
              }
            });
          }}
        >
          <Field label={ar ? "نقل إلى" : "Move to"}>
            <Select name="status" defaultValue="">
              <option value="">{ar ? "— دون تغيير —" : "— no change —"}</option>
              {bulkStatuses.map((s) => (
                <option key={s} value={s}>
                  {returnStatusLabel(s, ar)}
                </option>
              ))}
            </Select>
          </Field>
          <Field label={ar ? "المسؤول" : "Owner"}>
            <Select name="assigneeAdminId" defaultValue="">
              <option value="">{ar ? "— دون تغيير —" : "— no change —"}</option>
              <option value="__clear__">{ar ? "إلغاء التعيين" : "Unassign"}</option>
              {admins.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name || a.email}
                </option>
              ))}
            </Select>
          </Field>
          <button type="submit" className="rad-btn rad-pri rad-sm min-h-10" disabled={pending}>
            {ar ? "تطبيق" : "Apply"}
          </button>
        </form>
      </BulkBar>

      {total > 0 ? (
        <section className="space-y-3" aria-labelledby="rt-trends">
          <h2 id="rt-trends" className="text-sm font-medium text-[color:var(--rad-tx2)]">
            {ar ? "اتجاهات آخر 30 يوماً" : "Last 30 days"}
          </h2>
          <ReturnsOverviewCharts ar={ar} byClaimKind={byClaimKind} timeline={timeline} />
        </section>
      ) : null}

      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title={ar ? "فتح ملف إرجاع" : "Open a return file"}
      >
        <AdminCreateReturnPanel locale={locale} bare />
      </Modal>
    </div>
  );
}
