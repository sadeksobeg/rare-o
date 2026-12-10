import Link from "next/link";
import { notFound } from "next/navigation";
import {
  overrideReturnDeliveryFormAction,
  recordReturnRefundFormAction,
} from "@/app/returns-actions";
import {
  ActivityTimeline,
  AssigneePanel,
  EligibilityStripPanel,
  OrderMatchCard,
  PhotoGallery,
  PolicySnapshotPanel,
  QuickDecisionPanel,
  ReplyTemplatesPanel,
  TimelineBar,
} from "@/components/admin/returns/request-detail-panels";
import { ReturnTrackShareTools } from "@/components/admin/returns/track-share-tools";
import { SlaBadge } from "@/components/admin/returns/sla-badge";
import { DetailBack, DetailGrid, DetailHeader } from "@/components/ui-kit";
import { requireAdminSession } from "@/lib/auth/admin-session";
import { getRequestDictionary } from "@/lib/i18n/server";
import {
  returnClaimLabel,
  returnNextAction,
  returnStatusHint,
  returnStatusLabel,
  returnStatusTone,
} from "@/lib/returns/admin-labels";
import {
  getReturnRequest,
  listAdminAssignees,
} from "@/lib/returns/admin-service";
import { buildEligibilityStrip } from "@/lib/returns/eligibility";
import { listReturnWhatsAppPhotos } from "@/lib/returns/whatsapp-photos";
import { loadReturnPolicyBundle } from "@/lib/returns/ensure";
import {
  canDecideOrRefundAmount,
  supportRefundLimitUsd,
} from "@/lib/returns/permissions";
import {
  maxRefundUsd,
  RETURN_REFUNDABLE_STATUSES,
} from "@/lib/returns/status-flow";
import { getAdminRole } from "@/lib/staff/roles";

export const dynamic = "force-dynamic";

export default async function AdminReturnRequestDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { locale } = await getRequestDictionary();
  const ar = locale === "ar";
  const session = await requireAdminSession();
  const role = await getAdminRole(session.sub);
  const refundLimit = supportRefundLimitUsd();
  const [row, bundle, admins] = await Promise.all([
    getReturnRequest(id),
    loadReturnPolicyBundle(),
    listAdminAssignees(),
  ]);
  if (!row) notFound();
  const waPhotos = await listReturnWhatsAppPhotos({
    customerPhone: row.customerPhone,
    retailRequestId: row.retailRequest?.id ?? null,
    createdAt: row.createdAt,
  });
  const name = ar ? row.product.nameAr : row.product.nameEn;
  const photos = Array.isArray(row.photoPaths)
    ? (row.photoPaths as string[]).filter((p) => typeof p === "string")
    : [];
  const paidUsd = Number(row.paidUsd);
  const strip = buildEligibilityStrip({
    claimKind: row.claimKind,
    windowDays: row.windowDays,
    paidUsd,
    deliveryStatus: row.deliveryStatus,
    windowStartsAt: row.windowStartsAt,
    windowEndsAt: row.windowEndsAt,
    policySnapshot: row.policySnapshot,
  });
  const refundStatusOk = (RETURN_REFUNDABLE_STATUSES as readonly string[]).includes(
    row.status
  );
  const shipping = row.retailRequest;
  const refundCapUsd = maxRefundUsd({
    paidUsd,
    claimKind: row.claimKind,
    outboundShippingUsd:
      shipping?.shippingCostAmount != null &&
      (shipping.shippingCostCurrency || "USD").toUpperCase() === "USD"
        ? Number(shipping.shippingCostAmount)
        : null,
  });
  const canRefundHere =
    refundStatusOk && canDecideOrRefundAmount(role, paidUsd, refundLimit);

  const next = returnNextAction(row.status, ar);
  const closed = row.status === "COMPLETED" || row.status === "CANCELLED";

  return (
    <div className="space-y-5" data-returns-detail data-returns-workbench>
      <DetailBack href="/admin/returns">{ar ? "كل ملفات الإرجاع" : "All return files"}</DetailBack>

      <DetailHeader
        reference={row.reference}
        status={returnStatusLabel(row.status, ar)}
        statusTone={returnStatusTone(row.status)}
        meta={
          <span className="inline-flex flex-wrap items-center gap-x-2 gap-y-1">
            <span>{name}</span>
            <span aria-hidden>·</span>
            <bdi dir="ltr">${paidUsd}</bdi>
            <span aria-hidden>·</span>
            <span>{returnClaimLabel(row.claimKind, ar)}</span>
            <span aria-hidden>·</span>
            <span>{row.customerName}</span>
            <SlaBadge
              createdAt={row.createdAt}
              responseSlaDays={bundle.copy.responseSlaDays}
              status={row.status}
              ar={ar}
            />
          </span>
        }
      />

      <section
        className="rad-card rt-next p-4"
        data-closed={closed ? "true" : undefined}
        aria-labelledby="rt-next-h"
      >
        <p className="text-xs text-[color:var(--rad-tx2)]">{ar ? "الخطوة التالية" : "Next step"}</p>
        <h2 id="rt-next-h" className="mt-1 text-lg font-semibold text-[color:var(--rad-tx)]">
          {next}
        </h2>
        <p className="mt-1 text-sm leading-relaxed text-[color:var(--rad-tx2)]">
          {returnStatusHint(row.status, ar)}
        </p>
        <div className="mt-4">
          <TimelineBar ar={ar} status={row.status} />
        </div>
      </section>

      <DetailGrid
        main={
          <>
            <QuickDecisionPanel
              ar={ar}
              requestId={row.id}
              currentStatus={row.status}
              adminNote={row.adminNote}
            />
            <ReplyTemplatesPanel ar={ar} requestId={row.id} locale={locale} />
            <PhotoGallery
              ar={ar}
              photos={photos}
              waPhotos={waPhotos}
              chatId={waPhotos[0]?.conversationId ?? null}
            />
            <ActivityTimeline ar={ar} events={row.events} />
          </>
        }
        rail={
          <>
            <OrderMatchCard
              ar={ar}
              orderReference={row.orderReference}
              retailRequestId={row.retailRequest?.id}
              retailReference={row.retailRequest?.reference}
              deliveryStatus={row.deliveryStatus}
              paidUsd={paidUsd}
              customerName={row.customerName}
              customerPhone={row.customerPhone}
              windowStartsAt={row.windowStartsAt}
              windowEndsAt={row.windowEndsAt}
              reason={row.reason}
              detail={row.detail}
            />
            <ReturnTrackShareTools
              returnId={row.id}
              locale={locale}
              customerPhone={row.customerPhone}
            />
            <EligibilityStripPanel ar={ar} strip={strip} />
            <AssigneePanel
              ar={ar}
              requestId={row.id}
              currentAssigneeId={row.assigneeAdminId}
              currentAssigneeName={row.assigneeName}
              admins={admins}
            />
        <form
          action={recordReturnRefundFormAction}
          className="rad-card space-y-3 p-4"
          aria-labelledby="rt-refund"
        >
          <h3 id="rt-refund" className="text-sm font-medium">
            {ar ? "تسجيل استرداد" : "Record a refund"}
          </h3>
          {row.refundAmount != null ? (
            <p className="text-xs text-[color:var(--rad-tx2)]">
              {ar ? "مسجّل:" : "Recorded:"}{" "}
              <bdi dir="ltr">${Number(row.refundAmount)}</bdi>
              {row.refundedAt ? (
                <>
                  {" · "}
                  <bdi dir="ltr">{row.refundedAt.toISOString().slice(0, 10)}</bdi>
                </>
              ) : null}
              {row.refundedByName ? ` · ${row.refundedByName}` : null}
              {row.refundNote ? ` — ${row.refundNote}` : null}
            </p>
          ) : null}
          <p className="text-xs text-[color:var(--rad-tx2)]">
            {ar ? "الحد الأقصى للاسترداد:" : "Refund ceiling:"}{" "}
            <bdi dir="ltr">${refundCapUsd}</bdi>
            {ar
              ? " — المدفوع على القطعة، ويُضاف الشحن الأصلي في التلف/عدم المطابقة. تسجيل الاسترداد ينقل الملف إلى «مُسترد»."
              : " — paid for the piece, plus original shipping for defect / not as described. Recording moves the file to Refunded."}
          </p>
          {!refundStatusOk ? (
            <p className="text-xs text-[color:var(--rad-tx2)]" role="status">
              {ar
                ? "الاسترداد متاح بعد الموافقة فقط."
                : "Refunds open only after approval."}
            </p>
          ) : null}
          {refundStatusOk && !canRefundHere ? (
            <p
              className="text-xs text-[color:var(--rad-warn,#fbbf24)]"
              role="status"
            >
              {ar
                ? `مبلغ القطعة فوق حد الدعم الفني (${refundLimit}$). يلزم مالك أو مدير.`
                : `Piece amount exceeds support limit ($${refundLimit}). Owner or manager required.`}
            </p>
          ) : null}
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
              min="0.01"
              max={refundCapUsd}
              required
              disabled={!canRefundHere}
              className="rad-inp w-full"
              defaultValue={
                row.refundAmount != null
                  ? String(Number(row.refundAmount))
                  : String(paidUsd)
              }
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
              disabled={!canRefundHere}
              className="rad-inp w-full"
              defaultValue={
                row.refundedAt ? row.refundedAt.toISOString().slice(0, 16) : ""
              }
            />
          </div>
          <div className="rad-fx">
            <label className="rad-lb" htmlFor="refund-note">
              {ar ? "ملاحظة / خصم تلف" : "Note / damage deduction"}
            </label>
            <textarea
              id="refund-note"
              name="note"
              rows={2}
              disabled={!canRefundHere}
              className="w-full rounded-md border border-[color:var(--rad-bd)] bg-transparent px-3 py-2 text-sm"
              defaultValue={row.refundNote}
            />
          </div>
          <button
            type="submit"
            className="rad-btn rad-sec rad-sm min-h-11"
            disabled={!canRefundHere}
          >
            {ar ? "حفظ الاسترداد" : "Save refund"}
          </button>
        </form>
        <details className="rad-card p-4">
          <summary className="cursor-pointer text-sm font-medium min-h-11 flex items-center">
            {ar ? "تعديل تاريخ التسليم يدوياً" : "Correct the delivery date"}
          </summary>
        <form
          action={overrideReturnDeliveryFormAction}
          className="space-y-3 pt-3"
        >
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
            />
          </div>
          <button type="submit" className="rad-btn rad-sec rad-sm min-h-11">
            {ar ? "حفظ تاريخ التسليم" : "Save delivery date"}
          </button>
        </form>

        </details>
            <PolicySnapshotPanel
              ar={ar}
              snapshot={row.policySnapshot}
              windowDays={row.windowDays}
            />
          </>
        }
      />
    </div>
  );
}
