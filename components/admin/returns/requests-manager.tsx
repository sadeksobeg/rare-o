"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import {
  CheckCircle2,
  Clock3,
  PackageOpen,
  RotateCcw,
  Settings2,
  Shield,
} from "lucide-react";
import { updateReturnRequestStatusAction } from "@/app/returns-actions";
import { EmptyState, Pill } from "@/components/ui-kit";
import { Field, Select } from "@/components/ui-kit/field";
import { TextField } from "@/components/ui/text-field";
import {
  RETURN_ATTENTION_STATUSES,
  RETURN_STATUS_FILTERS,
  returnClaimLabel,
  returnStatusHint,
  returnStatusLabel,
  returnStatusTone,
} from "@/lib/returns/admin-labels";
import { RETURN_REQUEST_STATUSES } from "@/lib/returns/types";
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
  product: { id: string; slug: string; nameAr: string; nameEn: string };
};

export function ReturnsRequestsManager({
  rows,
  locale,
  statusFilter,
  counts,
  policyEnabled,
}: {
  rows: ReturnRequestRow[];
  locale: string;
  statusFilter: string;
  counts: Record<string, number>;
  policyEnabled: boolean;
}) {
  const ar = locale === "ar";
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const total = useMemo(
    () => Object.values(counts).reduce((a, b) => a + b, 0),
    [counts]
  );
  const attention = useMemo(
    () =>
      RETURN_ATTENTION_STATUSES.reduce((sum, s) => sum + (counts[s] || 0), 0),
    [counts]
  );
  const completed = counts.COMPLETED || 0;
  const approved =
    (counts.APPROVED || 0) + (counts.REPLACEMENT_PENDING || 0);

  const kpis = [
    {
      label: ar ? "كل الطلبات" : "All requests",
      value: total,
      href: "/admin/returns",
      icon: RotateCcw,
      tone: "text-[color:var(--rad-tx)]",
    },
    {
      label: ar ? "تحتاج إجراءك" : "Needs action",
      value: attention,
      href: "/admin/returns?status=PENDING",
      icon: Clock3,
      tone: "text-[color:var(--rad-warn,#fbbf24)]",
    },
    {
      label: ar ? "مقبول / استبدال" : "Approved / replace",
      value: approved,
      href: "/admin/returns?status=APPROVED",
      icon: PackageOpen,
      tone: "text-[color:var(--rad-ok,#86efac)]",
    },
    {
      label: ar ? "مكتمل" : "Completed",
      value: completed,
      href: "/admin/returns?status=COMPLETED",
      icon: CheckCircle2,
      tone: "text-[color:var(--rad-ac)]",
    },
  ];

  return (
    <div className="space-y-6">
      <header className="space-y-2 max-w-3xl">
        <p className="text-sm leading-relaxed text-[color:var(--rad-tx2)]">
          {ar
            ? "هنا تصل طلبات العناية بعد التسليم من المتجر. راجع الرقم والهاتف والصور، وتأكد أن الشحنة مُعلَّمة «تم التسليم» قبل قبول تغيير الرأي."
            : "Aftercare requests from the storefront land here. Verify order, phone, and photos, and confirm the shipment is marked delivered before approving change-of-mind."}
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
        </div>
      </header>

      <section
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
              className="rad-card flex items-start gap-3 p-4 min-h-[5.5rem] transition-colors hover:border-[color:var(--rad-accent)]/40"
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
                </span>
              </span>
            </Link>
          );
        })}
      </section>

      <aside
        className="rounded-xl border border-[color:var(--rad-bd)] bg-[color:var(--rad-panel,transparent)] p-4 text-sm leading-relaxed text-[color:var(--rad-tx2)]"
        role="note"
      >
        <p className="font-medium text-[color:var(--rad-tx)] mb-2">
          {ar ? "دليل سريع للفريق" : "Quick ops guide"}
        </p>
        <ol className="list-decimal ps-5 space-y-1.5">
          <li>
            {ar
              ? "نافذة تغيير الرأي لا تُحسب إلا بعد تحديث الشحنة إلى «تم التسليم» (أو التعديل اليدوي من تفاصيل الطلب)."
              : "Change-of-mind only starts after the shipment is marked delivered (or a manual override on the request detail)."}
          </li>
          <li>
            {ar
              ? "رقم الطلب + الهاتف رسالة واحدة عند الفشل — لا تكشف وجود الطلب للغرباء."
              : "Bad order or phone always returns one opaque message — never leak that an order exists."}
          </li>
          <li>
            {ar
              ? "علّم الاستثناء (returnsExcluded) فقط للمصنوع حسب الطلب أو المنقوش — لا للقطع الجاهزة."
              : "Mark returnsExcluded only for true made-to-order / engraved pieces — never ready stock."}
          </li>
        </ol>
      </aside>

      <div
        className="flex flex-wrap gap-2"
        role="navigation"
        aria-label={ar ? "تصفية الحالة" : "Status filter"}
      >
        {RETURN_STATUS_FILTERS.map((s) => {
          const active = statusFilter === s;
          const count = s ? counts[s] || 0 : total;
          return (
            <Link
              key={s || "all"}
              href={s ? `/admin/returns?status=${s}` : "/admin/returns"}
              prefetch={false}
              className={cn(
                "inline-flex min-h-11 items-center gap-2 rounded-full border px-3 py-2 text-sm",
                active
                  ? "border-[color:var(--rad-accent)] bg-[color:var(--rad-accent)]/15 text-[color:var(--rad-tx)]"
                  : "border-[color:var(--rad-bd)] text-[color:var(--rad-tx2)] hover:text-[color:var(--rad-tx)]"
              )}
              title={s ? returnStatusHint(s, ar) : undefined}
            >
              <span>{s ? returnStatusLabel(s, ar) : ar ? "الكل" : "All"}</span>
              <span className="tabular-nums text-xs opacity-70">
                <bdi dir="ltr">{count}</bdi>
              </span>
            </Link>
          );
        })}
      </div>

      {error ? (
        <p role="alert" className={formErrorClass}>
          {error}
        </p>
      ) : null}

      {!rows.length ? (
        <EmptyState
          large
          title={
            statusFilter
              ? ar
                ? "لا طلبات في هذه الحالة"
                : "No requests in this status"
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
                ? "عندما يرسل عميل طلباً من ختم العناية في صفحة المنتج، يظهر هنا للمراجعة. تأكد أن السياسة مفعّلة وأن الشحن يُحدَّث إلى «تم التسليم» في الوقت المناسب."
                : "When a customer submits from the product care seal, it appears here for review. Keep the policy enabled and mark shipments delivered on time."
          }
          icon={<RotateCcw className="size-6" strokeWidth={1.5} />}
          action={
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              {statusFilter ? (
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
        <ul className="space-y-3" aria-label={ar ? "قائمة الطلبات" : "Request list"}>
          {rows.map((row) => {
            const name = ar ? row.product.nameAr : row.product.nameEn;
            return (
              <li key={row.id}>
                <article className="rad-card overflow-hidden">
                  <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[color:var(--rad-bd)] p-4">
                    <div className="min-w-0 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          href={`/admin/returns/${row.id}`}
                          className="font-medium text-[color:var(--rad-tx)] underline-offset-2 hover:underline"
                          prefetch={false}
                        >
                          <bdi dir="ltr">{row.reference}</bdi>
                        </Link>
                        <Pill tone={returnStatusTone(row.status)}>
                          {returnStatusLabel(row.status, ar)}
                        </Pill>
                      </div>
                      <p className="text-sm text-[color:var(--rad-tx2)]">
                        {name}
                        {row.claimKind ? (
                          <>
                            {" · "}
                            {returnClaimLabel(row.claimKind, ar)}
                          </>
                        ) : null}
                        {" · "}
                        {row.customerName}
                        {" · "}
                        <bdi dir="ltr">{row.customerPhone}</bdi>
                      </p>
                      <p className="text-xs text-[color:var(--rad-tx2)]">
                        <bdi dir="ltr">${row.priceUsd}</bdi>
                        {" · "}
                        {row.windowDays}
                        {ar ? " يوم نافذة" : "d window"}
                        {" · "}
                        <bdi dir="ltr">
                          {new Date(row.createdAt).toLocaleString(
                            ar ? "ar" : "en"
                          )}
                        </bdi>
                      </p>
                      <p className="text-xs text-[color:var(--rad-tx2)]">
                        {returnStatusHint(row.status, ar)}
                      </p>
                    </div>
                    <Link
                      href={`/admin/returns/${row.id}`}
                      className="rad-btn rad-ghost rad-sm shrink-0"
                      prefetch={false}
                    >
                      {ar ? "فتح التفاصيل" : "Open detail"}
                    </Link>
                  </div>

                  <form
                    className="grid gap-3 p-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end"
                    onSubmit={(e) => {
                      e.preventDefault();
                      const fd = new FormData(e.currentTarget);
                      fd.set("id", row.id);
                      setError(null);
                      start(async () => {
                        const res = await updateReturnRequestStatusAction(fd);
                        if (!res.ok) setError(res.error);
                        else router.refresh();
                      });
                    }}
                  >
                    <Field label={ar ? "تحديث الحالة" : "Update status"}>
                      <Select name="status" defaultValue={row.status}>
                        {RETURN_REQUEST_STATUSES.map((s) => (
                          <option key={s} value={s}>
                            {returnStatusLabel(s, ar)}
                          </option>
                        ))}
                      </Select>
                    </Field>
                    <TextField
                      name="adminNote"
                      label={ar ? "ملاحظة داخلية" : "Internal note"}
                      dense
                      defaultValue=""
                    />
                    <button
                      type="submit"
                      className="rad-btn rad-pri rad-sm min-h-11"
                      disabled={pending}
                    >
                      {ar ? "حفظ" : "Save"}
                    </button>
                  </form>
                </article>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
