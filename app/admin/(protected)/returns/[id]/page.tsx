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
import { Pill } from "@/components/ui-kit";
import { requireAdminSession } from "@/lib/auth/admin-session";
import { getRequestDictionary } from "@/lib/i18n/server";
import {
  returnClaimLabel,
  returnStatusHint,
  returnStatusLabel,
  returnStatusTone,
} from "@/lib/returns/admin-labels";
import {
  getReturnRequest,
  listAdminAssignees,
} from "@/lib/returns/admin-service";
import { buildEligibilityStrip } from "@/lib/returns/eligibility";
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

  return (
    <div className="space-y-6 max-w-4xl" data-returns-detail data-returns-workbench>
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
          <SlaBadge
            createdAt={row.createdAt}
            responseSlaDays={bundle.copy.responseSlaDays}
            status={row.status}
            ar={ar}
          />
        </div>
        <p className="text-sm text-[color:var(--rad-tx2)]">
          {name} · <bdi dir="ltr">${paidUsd}</bdi> ·{" "}
          {returnClaimLabel(row.claimKind, ar)}
        </p>
        <p className="text-xs text-[color:var(--rad-tx2)]">
          {returnStatusHint(row.status, ar)}
        </p>
        <TimelineBar ar={ar} status={row.status} />
      </header>

      {/* 1. Order match first */}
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

      <EligibilityStripPanel ar={ar} strip={strip} />

      {/* Phase 1 tools — keep visible and clear */}
      <ReturnTrackShareTools
        returnId={row.id}
        locale={locale}
        customerPhone={row.customerPhone}
      />

      {/* 2. Quick decisions */}
      <QuickDecisionPanel
        ar={ar}
        requestId={row.id}
        currentStatus={row.status}
        adminNote={row.adminNote}
      />

      {/* 3. Photo gallery */}
      <PhotoGallery ar={ar} photos={photos} />

      {/* 4. Real activity timeline */}
      <ActivityTimeline ar={ar} events={row.events} />

      <ReplyTemplatesPanel ar={ar} requestId={row.id} locale={locale} />

      {/* 5. Secondary: assignee + refund + delivery override + policy */}
      <section
        className="space-y-4 border-t border-[color:var(--rad-bd)] pt-6"
        aria-labelledby="returns-secondary-heading"
      >
        <h2
          id="returns-secondary-heading"
          className="text-sm font-medium text-[color:var(--rad-tx2)]"
        >
          {ar ? "ثانوي — تعيين واسترداد وتسليم" : "Secondary — assignee, refund, delivery"}
        </h2>

        <AssigneePanel
          ar={ar}
          requestId={row.id}
          currentAssigneeId={row.assigneeAdminId}
          currentAssigneeName={row.assigneeName}
          admins={admins}
        />

        <PolicySnapshotPanel
          ar={ar}
          snapshot={row.policySnapshot}
          windowDays={row.windowDays}
        />

        <form
          action={overrideReturnDeliveryFormAction}
          className="space-y-3 rounded-lg border border-[color:var(--rad-bd)] p-4"
        >
          <h3 className="text-sm font-medium">
            {ar ? "تعديل يدوي لتاريخ التسليم" : "Manual delivery date"}
          </h3>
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

        <form
          action={recordReturnRefundFormAction}
          className="space-y-3 rounded-lg border border-[color:var(--rad-bd)] p-4"
        >
          <h3 className="text-sm font-medium">
            {ar ? "تسجيل استرداد يدوي" : "Record manual refund"}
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
      </section>
    </div>
  );
}
