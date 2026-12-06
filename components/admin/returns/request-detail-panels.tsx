import {
  assignReturnRequestFormAction,
  postReturnTemplateReplyFormAction,
} from "@/app/returns-actions";
import {
  RETURN_TIMELINE_STEPS,
  returnClaimLabel,
  returnStatusLabel,
} from "@/lib/returns/admin-labels";
import type { EligibilityStrip } from "@/lib/returns/eligibility";
import { RETURN_REPLY_TEMPLATES } from "@/lib/returns/templates";
import { cn } from "@/lib/utils";

export function EligibilityStripPanel({
  ar,
  strip,
}: {
  ar: boolean;
  strip: EligibilityStrip;
}) {
  const tone =
    strip.verdict === "eligible"
      ? "border-[color:var(--rad-ok,#86efac)]/40 bg-[color:var(--rad-ok,#86efac)]/10"
      : strip.verdict === "unknown"
        ? "border-[color:var(--rad-bd)]"
        : "border-[color:var(--rad-warn,#fbbf24)]/40 bg-[color:var(--rad-warn,#fbbf24)]/10";

  return (
    <section
      className={cn("rounded-xl border p-4 space-y-2", tone)}
      aria-label={ar ? "الأحقية" : "Eligibility"}
    >
      <h3 className="text-sm font-medium text-[color:var(--rad-tx)]">
        {ar ? "القطعة والأحقية" : "Piece & eligibility"}
      </h3>
      <p className="text-sm text-[color:var(--rad-tx)]">
        {ar ? strip.labels.ar : strip.labels.en}
      </p>
      <dl className="grid gap-1 text-xs text-[color:var(--rad-tx2)] sm:grid-cols-2">
        <div>
          <dt className="inline">{ar ? "النوع: " : "Claim: "}</dt>
          <dd className="inline">{returnClaimLabel(strip.claimKind, ar)}</dd>
        </div>
        <div>
          <dt className="inline">{ar ? "المدفوع: " : "Paid: "}</dt>
          <dd className="inline">
            <bdi dir="ltr">${strip.paidUsd}</bdi>
          </dd>
        </div>
        <div>
          <dt className="inline">{ar ? "النافذة: " : "Window: "}</dt>
          <dd className="inline">
            <bdi dir="ltr">{strip.windowDays}</bdi>
            {ar ? " يوم" : " days"}
            {strip.dayInWindow != null ? (
              <>
                {" · "}
                {ar ? `اليوم ${strip.dayInWindow}` : `day ${strip.dayInWindow}`}
              </>
            ) : null}
          </dd>
        </div>
        <div>
          <dt className="inline">{ar ? "التسليم: " : "Delivery: "}</dt>
          <dd className="inline">
            <bdi dir="ltr">{strip.deliveryStatus}</bdi>
          </dd>
        </div>
      </dl>
    </section>
  );
}

export function TimelineBar({ ar, status }: { ar: boolean; status: string }) {
  const idx = Math.max(0, RETURN_TIMELINE_STEPS.findIndex((s) => s === status));
  const activeIdx =
    status === "REJECTED" || status === "CANCELLED" || status === "COMPLETED"
      ? RETURN_TIMELINE_STEPS.length - 1
      : idx >= 0
        ? idx
        : 0;

  return (
    <section aria-label={ar ? "شريط التقدم" : "Progress timeline"}>
      <ol className="flex flex-wrap gap-2">
        {RETURN_TIMELINE_STEPS.map((step, i) => {
          const done = i <= activeIdx;
          return (
            <li
              key={step}
              className={cn(
                "inline-flex min-h-9 items-center rounded-full border px-3 py-1 text-xs",
                done
                  ? "border-[color:var(--returns-purple-500,#7c5cff)]/50 bg-[color:var(--returns-purple-500,#7c5cff)]/15 text-[color:var(--rad-tx)]"
                  : "border-[color:var(--rad-bd)] text-[color:var(--rad-tx2)]"
              )}
            >
              <span className="me-1.5 tabular-nums opacity-70">
                <bdi dir="ltr">{i + 1}</bdi>
              </span>
              {returnStatusLabel(step, ar)}
            </li>
          );
        })}
      </ol>
    </section>
  );
}

export function PolicySnapshotPanel({
  ar,
  snapshot,
  windowDays,
}: {
  ar: boolean;
  snapshot: unknown;
  windowDays: number;
}) {
  const snap =
    snapshot && typeof snapshot === "object"
      ? (snapshot as Record<string, unknown>)
      : null;
  return (
    <section className="rounded-xl border border-[color:var(--rad-bd)] bg-[color:var(--returns-ivory,transparent)]/5 p-4 space-y-2">
      <h3 className="text-sm font-medium text-[color:var(--rad-tx)]">
        {ar ? "لقطة السياسة وقت الشراء" : "Policy snapshot at purchase"}
      </h3>
      {!snap ? (
        <p className="text-sm text-[color:var(--rad-tx2)]">
          {ar
            ? "لا لقطة محفوظة — تُعرض نافذة الطلب الحالية فقط."
            : "No snapshot stored — showing the request window only."}
        </p>
      ) : (
        <dl className="grid gap-1 text-xs text-[color:var(--rad-tx2)] sm:grid-cols-2">
          <div>
            <dt className="inline">{ar ? "التقطت: " : "Captured: "}</dt>
            <dd className="inline">
              <bdi dir="ltr">{String(snap.capturedAt || "—")}</bdi>
            </dd>
          </div>
          <div>
            <dt className="inline">{ar ? "مهلة الرد: " : "Response SLA: "}</dt>
            <dd className="inline">
              <bdi dir="ltr">{String(snap.responseSlaDays ?? "—")}</bdi>
              {ar ? " يوم" : "d"}
            </dd>
          </div>
          <div>
            <dt className="inline">{ar ? "نافذة الطلب: " : "Request window: "}</dt>
            <dd className="inline">
              <bdi dir="ltr">{windowDays}</bdi>
              {ar ? " يوم" : " days"}
            </dd>
          </div>
          <div>
            <dt className="inline">{ar ? "شحن الإرجاع: " : "Return shipping: "}</dt>
            <dd className="inline">
              <bdi dir="ltr">{String(snap.returnShippingPayer || "—")}</bdi>
            </dd>
          </div>
        </dl>
      )}
    </section>
  );
}

export function ReplyTemplatesPanel({
  ar,
  requestId,
  locale,
}: {
  ar: boolean;
  requestId: string;
  locale: string;
}) {
  return (
    <section className="rounded-xl border border-[color:var(--rad-bd)] p-4 space-y-3">
      <h3 className="text-sm font-medium text-[color:var(--rad-tx)]">
        {ar ? "قوالب الرد" : "Reply templates"}
      </h3>
      <p className="text-xs text-[color:var(--rad-tx2)]">
        {ar
          ? "يُسجَّل القالب في سجل الطلب (إرسال واتساب الخارجي ما زال مطفأ)."
          : "Logs the template on the request trail (external WhatsApp send stays off)."}
      </p>
      <ul className="space-y-2">
        {RETURN_REPLY_TEMPLATES.map((t) => (
          <li key={t.id}>
            <form
              action={postReturnTemplateReplyFormAction}
              className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[color:var(--rad-bd)] px-3 py-2"
            >
              <input type="hidden" name="id" value={requestId} />
              <input type="hidden" name="templateId" value={t.id} />
              <input type="hidden" name="locale" value={locale === "en" ? "en" : "ar"} />
              <span className="text-sm text-[color:var(--rad-tx)]">
                {ar ? t.labelAr : t.labelEn}
              </span>
              <button type="submit" className="rad-btn rad-ghost rad-sm min-h-11">
                {ar ? "تسجيل في السجل" : "Log to trail"}
              </button>
            </form>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function AssigneePanel({
  ar,
  requestId,
  currentAssigneeId,
  currentAssigneeName,
  admins,
}: {
  ar: boolean;
  requestId: string;
  currentAssigneeId: string | null;
  currentAssigneeName: string;
  admins: { id: string; name: string; email: string }[];
}) {
  return (
    <form
      action={assignReturnRequestFormAction}
      className="rounded-xl border border-[color:var(--rad-bd)] p-4 space-y-3"
    >
      <h3 className="text-sm font-medium text-[color:var(--rad-tx)]">
        {ar ? "المسؤول" : "Assignee"}
      </h3>
      <input type="hidden" name="id" value={requestId} />
      <div className="rad-fx">
        <label className="rad-lb" htmlFor="assigneeAdminId">
          {ar ? "تعيين" : "Assign"}
        </label>
        <select
          id="assigneeAdminId"
          name="assigneeAdminId"
          className="rad-slc w-full"
          defaultValue={currentAssigneeId || ""}
        >
          <option value="">{ar ? "غير معيّن" : "Unassigned"}</option>
          {admins.map((a) => (
            <option key={a.id} value={a.id}>
              {a.name || a.email}
            </option>
          ))}
        </select>
        {currentAssigneeName ? (
          <p className="mt-1 text-xs text-[color:var(--rad-tx2)]">
            {ar ? "الحالي: " : "Current: "}
            {currentAssigneeName}
          </p>
        ) : null}
      </div>
      <button type="submit" className="rad-btn rad-sec rad-sm min-h-11">
        {ar ? "حفظ المسؤول" : "Save assignee"}
      </button>
    </form>
  );
}
