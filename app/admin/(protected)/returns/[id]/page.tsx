import Link from "next/link";
import { notFound } from "next/navigation";
import {
  overrideReturnDeliveryFormAction,
  recordReturnRefundFormAction,
  updateReturnRequestStatusFormAction,
} from "@/app/returns-actions";
import { Pill } from "@/components/ui-kit";
import { getRequestDictionary } from "@/lib/i18n/server";
import {
  returnClaimLabel,
  returnEventKindLabel,
  returnStatusHint,
  returnStatusLabel,
  returnStatusTone,
} from "@/lib/returns/admin-labels";
import { getReturnRequest } from "@/lib/returns/admin-service";
import { RETURN_REQUEST_STATUSES } from "@/lib/returns/types";

export const dynamic = "force-dynamic";

export default async function AdminReturnRequestDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { locale } = await getRequestDictionary();
  const ar = locale === "ar";
  const row = await getReturnRequest(id);
  if (!row) notFound();
  const name = ar ? row.product.nameAr : row.product.nameEn;
  const photos = Array.isArray(row.photoPaths)
    ? (row.photoPaths as string[]).filter((p) => typeof p === "string")
    : [];

  return (
    <div className="space-y-6 max-w-2xl">
      <p>
        <Link
          href="/admin/returns"
          prefetch={false}
          className="text-sm text-[color:var(--rad-tx2)] underline-offset-2 hover:underline"
        >
          {ar ? "← كل الطلبات" : "← All requests"}
        </Link>
      </p>
      <header className="space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-lg font-medium">
            <bdi dir="ltr">{row.reference}</bdi>
          </h2>
          <Pill tone={returnStatusTone(row.status)}>
            {returnStatusLabel(row.status, ar)}
          </Pill>
        </div>
        <p className="text-sm text-[color:var(--rad-tx2)]">
          {name} · <bdi dir="ltr">${Number(row.paidUsd)}</bdi> · {row.windowDays}
          {ar ? " يوم" : " days"}
        </p>
        <p className="text-xs text-[color:var(--rad-tx2)]">
          {returnStatusHint(row.status, ar)}
        </p>
      </header>

      <dl className="grid gap-2 text-sm">
        <div>
          <dt className="text-[color:var(--rad-tx2)]">{ar ? "طلب التجزئة" : "Retail order"}</dt>
          <dd>
            <bdi dir="ltr">{row.orderReference || row.retailRequest?.reference || "—"}</bdi>
          </dd>
        </div>
        <div>
          <dt className="text-[color:var(--rad-tx2)]">{ar ? "النوع" : "Claim"}</dt>
          <dd>{returnClaimLabel(row.claimKind, ar)}</dd>
        </div>
        <div>
          <dt className="text-[color:var(--rad-tx2)]">{ar ? "الاسم" : "Name"}</dt>
          <dd>{row.customerName}</dd>
        </div>
        <div>
          <dt className="text-[color:var(--rad-tx2)]">{ar ? "الهاتف" : "Phone"}</dt>
          <dd>
            <bdi dir="ltr">{row.customerPhone}</bdi>
          </dd>
        </div>
        <div>
          <dt className="text-[color:var(--rad-tx2)]">{ar ? "المدفوع" : "Paid"}</dt>
          <dd>
            <bdi dir="ltr">${Number(row.paidUsd)}</bdi>
          </dd>
        </div>
        <div>
          <dt className="text-[color:var(--rad-tx2)]">{ar ? "التسليم" : "Delivery"}</dt>
          <dd>
            <bdi dir="ltr">{row.deliveryStatus}</bdi>
            {row.windowStartsAt ? (
              <>
                {" · "}
                <bdi dir="ltr">{row.windowStartsAt.toISOString().slice(0, 10)}</bdi>
                {" → "}
                <bdi dir="ltr">{row.windowEndsAt?.toISOString().slice(0, 10) ?? "—"}</bdi>
              </>
            ) : null}
          </dd>
        </div>
        <div>
          <dt className="text-[color:var(--rad-tx2)]">{ar ? "استرداد مسجّل" : "Recorded refund"}</dt>
          <dd>
            {row.refundAmount != null ? (
              <>
                <bdi dir="ltr">${Number(row.refundAmount)}</bdi>
                {row.refundedAt ? (
                  <>
                    {" · "}
                    <bdi dir="ltr">{row.refundedAt.toISOString().slice(0, 10)}</bdi>
                  </>
                ) : null}
                {row.refundedByName ? ` · ${row.refundedByName}` : null}
                {row.refundNote ? ` — ${row.refundNote}` : null}
              </>
            ) : (
              "—"
            )}
          </dd>
        </div>
        <div>
          <dt className="text-[color:var(--rad-tx2)]">{ar ? "السبب" : "Reason"}</dt>
          <dd>{row.reason || "—"}</dd>
        </div>
        <div>
          <dt className="text-[color:var(--rad-tx2)]">{ar ? "التفاصيل" : "Detail"}</dt>
          <dd className="whitespace-pre-wrap">{row.detail || "—"}</dd>
        </div>
        {photos.length ? (
          <div>
            <dt className="text-[color:var(--rad-tx2)]">{ar ? "صور" : "Photos"}</dt>
            <dd className="flex flex-wrap gap-2">
              {photos.map((p) => (
                <a
                  key={p}
                  href={p}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline underline-offset-2"
                >
                  <bdi dir="ltr">{p.split("/").pop()}</bdi>
                </a>
              ))}
            </dd>
          </div>
        ) : null}
        {row.whatsAppDeepLink ? (
          <div>
            <dt className="text-[color:var(--rad-tx2)]">WhatsApp</dt>
            <dd>
              <a
                href={row.whatsAppDeepLink}
                className="underline underline-offset-2"
                target="_blank"
                rel="noopener noreferrer"
              >
                {ar ? "فتح الرابط" : "Open link"}
              </a>
            </dd>
          </div>
        ) : null}
      </dl>

      <form
        action={updateReturnRequestStatusFormAction}
        className="space-y-3 rounded-lg border border-[color:var(--rad-bd)] p-4"
      >
        <h3 className="text-sm font-medium">{ar ? "الحالة" : "Status"}</h3>
        <input type="hidden" name="id" value={row.id} />
        <div className="rad-fx">
          <label className="rad-lb" htmlFor="return-status">
            {ar ? "الحالة" : "Status"}
          </label>
          <select
            id="return-status"
            name="status"
            defaultValue={row.status}
            className="rad-slc w-full"
          >
            {RETURN_REQUEST_STATUSES.map((s) => (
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
            defaultValue={row.adminNote}
            rows={3}
            className="w-full rounded-md border border-[color:var(--rad-bd)] bg-transparent px-3 py-2 text-sm"
          />
        </div>
        <button type="submit" className="rad-btn rad-pri rad-sm">
          {ar ? "حفظ الحالة" : "Save status"}
        </button>
      </form>

      <form
        action={overrideReturnDeliveryFormAction}
        className="space-y-3 rounded-lg border border-[color:var(--rad-bd)] p-4"
      >
        <h3 className="text-sm font-medium">
          {ar ? "تعديل يدوي لتاريخ التسليم" : "Manual delivery date"}
        </h3>
        <p className="text-xs text-[color:var(--rad-tx2)]">
          {ar
            ? "لا ساعة احتياطية تلقائية من الشحن. استخدم هذا عند تأكيد الاستلام يدوياً."
            : "No automatic shippedAt fallback. Use when delivery is confirmed manually."}
        </p>
        <input type="hidden" name="id" value={row.id} />
        <div className="rad-fx">
          <label className="rad-lb" htmlFor="deliveredAt">
            {ar ? "تاريخ التسليم" : "Delivered at"}
          </label>
          <input
            id="deliveredAt"
            name="deliveredAt"
            type="datetime-local"
            required
            className="rad-inp w-full"
            defaultValue={
              row.windowStartsAt
                ? row.windowStartsAt.toISOString().slice(0, 16)
                : ""
            }
          />
        </div>
        <div className="rad-fx">
          <label className="rad-lb" htmlFor="delivery-reason">
            {ar ? "سبب التعديل" : "Reason"}
          </label>
          <textarea
            id="delivery-reason"
            name="reason"
            required
            minLength={3}
            rows={2}
            className="w-full rounded-md border border-[color:var(--rad-bd)] bg-transparent px-3 py-2 text-sm"
            placeholder={ar ? "مثال: العميل أكّد الاستلام واتساباً" : "e.g. customer confirmed on WhatsApp"}
          />
        </div>
        <button type="submit" className="rad-btn rad-sec rad-sm">
          {ar ? "حفظ تاريخ التسليم" : "Save delivery date"}
        </button>
      </form>

      <form
        action={recordReturnRefundFormAction}
        className="space-y-3 rounded-lg border border-[color:var(--rad-bd)] p-4"
      >
        <h3 className="text-sm font-medium">
          {ar ? "تسجيل استرداد يدوي" : "Record manual refund"}
        </h3>
        <input type="hidden" name="id" value={row.id} />
        <div className="rad-fx">
          <label className="rad-lb" htmlFor="refund-amount">
            {ar ? "المبلغ المسترد (USD)" : "Refund amount (USD)"}
          </label>
          <input
            id="refund-amount"
            name="amount"
            type="number"
            step="0.01"
            min="0"
            required
            className="rad-inp w-full"
            defaultValue={row.refundAmount != null ? String(Number(row.refundAmount)) : ""}
          />
        </div>
        <div className="rad-fx">
          <label className="rad-lb" htmlFor="refundedAt">
            {ar ? "تاريخ الاسترداد" : "Refunded at"}
          </label>
          <input
            id="refundedAt"
            name="refundedAt"
            type="datetime-local"
            className="rad-inp w-full"
            defaultValue={
              row.refundedAt ? row.refundedAt.toISOString().slice(0, 16) : ""
            }
          />
        </div>
        <div className="rad-fx">
          <label className="rad-lb" htmlFor="refund-note">
            {ar ? "ملاحظة" : "Note"}
          </label>
          <textarea
            id="refund-note"
            name="note"
            rows={2}
            className="w-full rounded-md border border-[color:var(--rad-bd)] bg-transparent px-3 py-2 text-sm"
            defaultValue={row.refundNote}
          />
        </div>
        <button type="submit" className="rad-btn rad-sec rad-sm">
          {ar ? "حفظ الاسترداد" : "Save refund"}
        </button>
      </form>

      <section className="space-y-2">
        <h3 className="text-sm font-medium">{ar ? "سجل الطلب" : "Request log"}</h3>
        {!row.events.length ? (
          <p className="text-sm text-[color:var(--rad-tx2)]">
            {ar ? "لا أحداث بعد." : "No events yet."}
          </p>
        ) : (
          <ul className="space-y-2 text-sm">
            {row.events.map((ev) => (
              <li
                key={ev.id}
                className="rounded-md border border-[color:var(--rad-bd)] px-3 py-2"
              >
                <div className="flex flex-wrap gap-2 text-[color:var(--rad-tx2)]">
                  <span>{returnEventKindLabel(ev.kind, ar)}</span>
                  <bdi dir="ltr">{ev.createdAt.toISOString().slice(0, 19)}Z</bdi>
                  {ev.actorLabel ? <span>{ev.actorLabel}</span> : null}
                </div>
                <p className="mt-1 whitespace-pre-wrap">{ev.note}</p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
