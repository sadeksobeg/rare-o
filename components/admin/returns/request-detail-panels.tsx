import type { ReturnWhatsAppPhoto } from "@/lib/returns/whatsapp-photos";
import Link from "next/link";
import {
  assignReturnRequestFormAction,
  postReturnTemplateReplyFormAction,
  updateReturnRequestStatusFormAction,
} from "@/app/returns-actions";
import {
  RETURN_TIMELINE_STEPS,
  returnClaimLabel,
  returnEventKindLabel,
  returnStatusLabel,
} from "@/lib/returns/admin-labels";
import type { EligibilityStrip } from "@/lib/returns/eligibility";
import { RETURN_REPLY_TEMPLATES } from "@/lib/returns/templates";
import {
  allowedNextReturnStatuses,
  canMoveReturnStatus,
} from "@/lib/returns/status-flow";
import { cn } from "@/lib/utils";

export function OrderMatchCard({
  ar,
  orderReference,
  retailRequestId,
  retailReference,
  deliveryStatus,
  paidUsd,
  customerName,
  customerPhone,
  windowStartsAt,
  windowEndsAt,
  reason,
  detail,
}: {
  ar: boolean;
  orderReference: string;
  retailRequestId?: string | null;
  retailReference?: string | null;
  deliveryStatus: string;
  paidUsd: number;
  customerName: string;
  customerPhone: string;
  windowStartsAt?: Date | null;
  windowEndsAt?: Date | null;
  reason?: string;
  detail?: string;
}) {
  const refLabel = orderReference || retailReference || "—";
  return (
    <section
      className="rad-card space-y-3 p-4"
      aria-label={ar ? "مطابقة الطلب" : "Order match"}
      data-returns-order-match
    >
      <header className="space-y-1">
        <h3 className="text-sm font-medium text-[color:var(--rad-tx)]">
          {ar ? "مطابقة الطلب الأصلي" : "Original order match"}
        </h3>
        <p className="text-xs text-[color:var(--rad-tx2)]">
          {ar
            ? "المطابقة الاحترافية هنا فقط — راجع الطلب والتسليم والمبلغ قبل القرار."
            : "Professional matching lives here — review order, delivery, and amount before deciding."}
        </p>
      </header>
      <dl className="grid gap-3 text-sm sm:grid-cols-2">
        <div>
          <dt className="text-xs text-[color:var(--rad-tx2)]">
            {ar ? "طلب التجزئة" : "Retail order"}
          </dt>
          <dd className="mt-0.5">
            {retailRequestId ? (
              <Link
                href={`/admin/requests/${retailRequestId}`}
                prefetch={false}
                className="font-medium underline-offset-2 hover:underline"
              >
                <bdi dir="ltr">{refLabel}</bdi>
              </Link>
            ) : (
              <bdi dir="ltr">{refLabel}</bdi>
            )}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-[color:var(--rad-tx2)]">
            {ar ? "المبلغ المدفوع" : "Paid amount"}
          </dt>
          <dd className="mt-0.5 font-medium">
            <bdi dir="ltr">${paidUsd}</bdi>
          </dd>
        </div>
        <div>
          <dt className="text-xs text-[color:var(--rad-tx2)]">
            {ar ? "التسليم" : "Delivery"}
          </dt>
          <dd className="mt-0.5">
            <bdi dir="ltr">{deliveryStatus}</bdi>
            {windowStartsAt ? (
              <>
                {" · "}
                <bdi dir="ltr">{windowStartsAt.toISOString().slice(0, 10)}</bdi>
                {" → "}
                <bdi dir="ltr">
                  {windowEndsAt?.toISOString().slice(0, 10) ?? "—"}
                </bdi>
              </>
            ) : null}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-[color:var(--rad-tx2)]">
            {ar ? "العميل" : "Customer"}
          </dt>
          <dd className="mt-0.5">
            {customerName}
            {" · "}
            <bdi dir="ltr">{customerPhone}</bdi>
          </dd>
        </div>
        {reason ? (
          <div className="sm:col-span-2">
            <dt className="text-xs text-[color:var(--rad-tx2)]">
              {ar ? "السبب" : "Reason"}
            </dt>
            <dd className="mt-0.5">{reason}</dd>
          </div>
        ) : null}
        {detail ? (
          <div className="sm:col-span-2">
            <dt className="text-xs text-[color:var(--rad-tx2)]">
              {ar ? "التفاصيل" : "Detail"}
            </dt>
            <dd className="mt-0.5 whitespace-pre-wrap">{detail}</dd>
          </div>
        ) : null}
      </dl>
    </section>
  );
}

const QUICK_DECISIONS: Array<{
  status: string;
  ar: string;
  en: string;
  tone: "pri" | "sec" | "ghost";
}> = [
  { status: "APPROVED", ar: "موافقة", en: "Approve", tone: "pri" },
  { status: "AWAITING_INFO", ar: "بانتظار معلومات", en: "Awaiting info", tone: "sec" },
  { status: "UNDER_REVIEW", ar: "قيد المراجعة", en: "Under review", tone: "sec" },
  { status: "REJECTED", ar: "رفض", en: "Reject", tone: "ghost" },
];

export function QuickDecisionPanel({
  ar,
  requestId,
  currentStatus,
  adminNote,
}: {
  ar: boolean;
  requestId: string;
  currentStatus: string;
  adminNote: string;
}) {
  return (
    <section
      className="rad-card space-y-4 p-4"
      aria-label={ar ? "قرار سريع" : "Quick decision"}
      data-returns-quick-decision
    >
      <header className="space-y-1">
        <h3 className="text-sm font-medium text-[color:var(--rad-tx)]">
          {ar ? "قرار سريع" : "Quick decision"}
        </h3>
        <p className="text-xs text-[color:var(--rad-tx2)]">
          {ar
            ? "اختصارات للحالات الشائعة، أو اختر الحالة الكاملة أدناه."
            : "Shortcuts for common outcomes, or set the full status below."}
        </p>
      </header>

      <div className="flex flex-wrap gap-2">
        {QUICK_DECISIONS.map((d) => (
          <form key={d.status} action={updateReturnRequestStatusFormAction}>
            <input type="hidden" name="id" value={requestId} />
            <input type="hidden" name="status" value={d.status} />
            <input type="hidden" name="adminNote" value={adminNote} />
            <button
              type="submit"
              className={cn(
                "rad-btn rad-sm min-h-11",
                d.tone === "pri" && "rad-pri",
                d.tone === "sec" && "rad-sec",
                d.tone === "ghost" && "rad-ghost",
                currentStatus === d.status && "ring-1 ring-[color:var(--rad-ac)]"
              )}
              disabled={!canMoveReturnStatus(currentStatus, d.status)}
            >
              {ar ? d.ar : d.en}
            </button>
          </form>
        ))}
      </div>

      <form
        action={updateReturnRequestStatusFormAction}
        className="space-y-3 border-t border-[color:var(--rad-bd)] pt-4"
      >
        <input type="hidden" name="id" value={requestId} />
        <div className="rad-fx">
          <label className="rad-lb" htmlFor="return-status">
            {ar ? "الحالة الكاملة" : "Full status"}
          </label>
          <select
            id="return-status"
            name="status"
            defaultValue={currentStatus}
            className="rad-slc w-full"
          >
            {[currentStatus, ...allowedNextReturnStatuses(currentStatus)].map((s) => (
              <option key={s} value={s}>
                {returnStatusLabel(s, ar)}
              </option>
            ))}
          </select>
        </div>
        <div className="rad-fx">
          <label className="rad-lb" htmlFor="return-admin-note">
            {ar ? "ملاحظة داخلية" : "Admin note"}
          </label>
          <textarea
            id="return-admin-note"
            name="adminNote"
            defaultValue={adminNote}
            rows={3}
            className="w-full rounded-md border border-[color:var(--rad-bd)] bg-transparent px-3 py-2 text-sm"
          />
        </div>
        {allowedNextReturnStatuses(currentStatus).length === 0 ? (
          <p className="text-xs text-[color:var(--rad-tx2)]" role="status">
            {ar
              ? "الملف مغلق — يمكن تعديل الملاحظة فقط."
              : "This file is closed — only the note can change."}
          </p>
        ) : null}
        <button type="submit" className="rad-btn rad-pri rad-sm min-h-11">
          {ar ? "حفظ" : "Save"}
        </button>
      </form>
    </section>
  );
}

export function PhotoGallery({
  ar,
  photos,
  waPhotos = [],
  chatId = null,
}: {
  ar: boolean;
  /** Legacy uploaded paths (older files). */
  photos: string[];
  /** Pictures the customer sent on WhatsApp, read live from the inbox. */
  waPhotos?: ReturnWhatsAppPhoto[];
  /** Conversation to open from the gallery header. */
  chatId?: string | null;
}) {
  const fmt = new Intl.DateTimeFormat(ar ? "ar" : "en", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    numberingSystem: "latn",
  });
  const total = waPhotos.length + photos.length;
  return (
    <section
      className="rad-card space-y-3 p-4"
      aria-labelledby="rt-photos-h"
      data-returns-photo-gallery
    >
      <header className="flex flex-wrap items-center justify-between gap-2">
        <h3 id="rt-photos-h" className="text-sm font-medium text-[color:var(--rad-tx)]">
          {ar ? "صور العميل" : "Customer photos"}
          {total ? (
            <span className="ms-2 tabular-nums text-[color:var(--rad-tx2)]">
              <bdi dir="ltr">{total}</bdi>
            </span>
          ) : null}
        </h3>
        {chatId ? (
          <a
            href={`/admin/inbox/${chatId}`}
            className="text-sm text-[color:var(--rad-ac)] underline-offset-2 hover:underline"
          >
            {ar ? "فتح المحادثة" : "Open the chat"}
          </a>
        ) : null}
      </header>

      {total === 0 ? (
        <p className="text-sm leading-relaxed text-[color:var(--rad-tx2)]">
          {ar
            ? "لم يرسل العميل صوراً على واتساب بعد. اطلبها برسالة «طلب صور» من الرسائل الجاهزة — تظهر هنا تلقائياً فور وصولها."
            : "The customer hasn't sent photos on WhatsApp yet. Ask with the “Request photos” template — they appear here as soon as they arrive."}
        </p>
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {waPhotos.map((p) => (
            <li key={p.id}>
              <a
                href={p.url}
                target="_blank"
                rel="noopener noreferrer"
                className="group block overflow-hidden rounded-lg border border-[color:var(--rad-bd)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--rad-ac)]"
                aria-label={
                  (p.kind === "video" ? (ar ? "فيديو من العميل، " : "Video from the customer, ") : ar ? "صورة من العميل، " : "Photo from the customer, ") +
                  fmt.format(new Date(p.at))
                }
              >
                <span className="relative block aspect-[4/3] bg-[color:var(--rad-bd)]">
                  {p.kind === "image" || p.thumbUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element -- admin-gated media route
                    <img
                      src={p.kind === "image" ? p.thumbUrl || p.url : p.thumbUrl || ""}
                      alt=""
                      className="h-full w-full object-cover"
                      loading="lazy"
                    />
                  ) : null}
                  {p.kind === "video" ? (
                    <span className="absolute inset-0 grid place-items-center text-xs font-medium text-[color:var(--rad-tx)]">
                      <span className="rounded-full bg-[color:var(--rad-bg,transparent)] px-2 py-1">
                        {ar ? "فيديو ▶" : "Video ▶"}
                      </span>
                    </span>
                  ) : null}
                </span>
                <span className="block border-t border-[color:var(--rad-bd)] px-2 py-1.5 text-[11px] text-[color:var(--rad-tx2)]">
                  <span className="block tabular-nums">{fmt.format(new Date(p.at))}</span>
                  {p.caption ? <span className="block truncate">{p.caption}</span> : null}
                </span>
              </a>
            </li>
          ))}
          {photos.map((p) => {
            const file = p.split("/").pop() || p;
            const isImage = /\.(jpe?g|png|webp|gif|avif)$/i.test(file);
            return (
              <li key={p}>
                <a
                  href={p}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block overflow-hidden rounded-lg border border-[color:var(--rad-bd)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--rad-ac)]"
                >
                  {isImage ? (
                    // eslint-disable-next-line @next/next/no-img-element -- admin evidence preview
                    <img src={p} alt={file} className="aspect-[4/3] w-full object-cover" loading="lazy" />
                  ) : (
                    <span className="flex min-h-24 items-center justify-center px-3 py-4 text-xs text-[color:var(--rad-tx2)]">
                      <bdi dir="ltr">{file}</bdi>
                    </span>
                  )}
                </a>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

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
                  ? "border-[color:var(--rad-ac)]/50 bg-[color:var(--rad-ac)]/15 text-[color:var(--rad-tx)]"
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

export function ActivityTimeline({
  ar,
  events,
}: {
  ar: boolean;
  events: Array<{
    id: string;
    kind: string;
    note: string;
    actorLabel?: string | null;
    createdAt: Date;
  }>;
}) {
  return (
    <section
      className="rad-card space-y-3 p-4"
      aria-label={ar ? "سجل النشاط" : "Activity log"}
      data-returns-activity-timeline
    >
      <h3 className="text-sm font-medium text-[color:var(--rad-tx)]">
        {ar ? "السجل الزمني" : "Activity timeline"}
      </h3>
      {!events.length ? (
        <p className="text-sm text-[color:var(--rad-tx2)]">
          {ar ? "لا أحداث بعد." : "No events yet."}
        </p>
      ) : (
        <ol className="relative space-y-0 border-s border-[color:var(--rad-bd)] ms-2 ps-4">
          {events.map((ev) => (
            <li key={ev.id} className="relative pb-4 last:pb-0">
              <span
                className="absolute -start-[1.28rem] top-1.5 size-2.5 rounded-full border border-[color:var(--rad-ac)] bg-[color:var(--rad-surface,var(--rad-bg,#111))]"
                aria-hidden
              />
              <div className="flex flex-wrap gap-2 text-xs text-[color:var(--rad-tx2)]">
                <span className="font-medium text-[color:var(--rad-tx)]">
                  {returnEventKindLabel(ev.kind, ar)}
                </span>
                <bdi dir="ltr">{ev.createdAt.toISOString().slice(0, 19)}Z</bdi>
                {ev.actorLabel ? <span>{ev.actorLabel}</span> : null}
              </div>
              {ev.note ? (
                <p className="mt-1 whitespace-pre-wrap text-sm text-[color:var(--rad-tx)]">
                  {ev.note}
                </p>
              ) : null}
            </li>
          ))}
        </ol>
      )}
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
    <section className="rounded-xl border border-[color:var(--rad-bd)] bg-[color:var(--rad-surface2,transparent)]/40 p-4 space-y-2">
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
              <input
                type="hidden"
                name="locale"
                value={locale === "en" ? "en" : "ar"}
              />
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
