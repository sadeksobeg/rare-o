import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, Package } from "lucide-react";
import { BrokerageAppointmentCard } from "@/components/brokerage/appointment-card";
import { BrokerageHeroStrip } from "@/components/brokerage/hero-strip";
import { brokerageStatusLabel } from "@/components/brokerage/labels";
import { BrokerageLifecycleRail } from "@/components/brokerage/lifecycle-rail";
import { BrokerageStatusBadge } from "@/components/brokerage/status-badge";
import { BrokeragePhotoGallery } from "@/components/brokerage/photo-gallery";
import { BrokerageStatusBrief } from "@/components/brokerage/status-brief";
import { BrokerageTimeline } from "@/components/brokerage/timeline";
import { BrokerageNeedsInfoActions } from "@/components/trader/brokerage-needs-info-actions";
import { BrokerageQuoteActions } from "@/components/trader/brokerage-quote-actions";
import { InspectionTable } from "@/components/brokerage/inspection-table";
import { ScoreVerdict } from "@/components/brokerage/score-verdict";
import { checklistScore, parseChecklist } from "@/lib/brokerage/inspection";
import { BrokerageApprovalCard } from "@/components/trader/brokerage-approval-card";
import { BrokeragePaymentCard } from "@/components/trader/brokerage-payment-card";
import { traderBrokerageDecisionAction } from "@/app/brokerage-actions";
import { DecisionButton } from "@/components/trader/decision-button";
import { RefundNotice } from "@/components/trader/refund-notice";
import { canTraderTransition } from "@/lib/brokerage/status";
import { resolveBusinessE164OrNull } from "@/lib/whatsapp/business-number";
import { BrokeragePhotoRequests } from "@/components/trader/brokerage-photo-requests";
import { getBrokerageForTrader, listBrokeragePhotoRequests } from "@/lib/brokerage/service";
import { invoiceTotals } from "@/lib/invoices/content";
import { publicInvoice } from "@/lib/invoices/service";
import { parsePhotoPaths } from "@/lib/brokerage/media-shared";
import { getTraderSession } from "@/lib/auth/trader-session";
import { getRequestDictionary } from "@/lib/i18n/server";
import { formatMoney } from "@/lib/ui/trader-labels";
import { localizedName } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function TraderBrokerageDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await getTraderSession();
  if (!session) redirect("/trader/login");
  const { id } = await params;
  const row = await getBrokerageForTrader(id, session.sub);
  if (!row) notFound();
  const { locale, dict } = await getRequestDictionary();
  const t = dict.trader;

  const quote = row.quote;
  const requestPhotos = parsePhotoPaths(row.photoPaths);
  const inspectionPhotos = parsePhotoPaths(row.inspection?.photoPaths);
  const invoice = row.status === "AWAITING_PAYMENT" ? await publicInvoice("brokerage", row.id) : null;
  const photoBatches = await listBrokeragePhotoRequests(row.id);
  const bizWa = row.status === "INSPECTED" && !row.inspectionApprovedAt ? await resolveBusinessE164OrNull() : null;
  const approvalWaLink = bizWa
    ? `https://wa.me/${bizWa}?text=${encodeURIComponent(`أوافق على نتيجة المعاينة لطلب الوساطة ${row.reference} ونتابع الشراء.`)}`
    : null;

  return (
    <section className="space-y-6 pb-[calc(120px+env(safe-area-inset-bottom,0px))] min-[901px]:pb-0">
      <Link
        href="/trader/brokerage"
        className="inline-flex min-h-11 items-center gap-1.5 text-sm text-[color:var(--rad-ac)] underline-offset-2 hover:underline"
      >
        <ArrowLeft className="size-4 rtl:-scale-x-100" strokeWidth={1.5} />
        {t.brokerageMyRequests}
      </Link>

      <BrokerageHeroStrip
        eyebrow={t.brokerageYourRequest}
        title={localizedName(locale, row.descriptionAr, row.descriptionEn)}
        subtitle={
          <span className="inline-flex flex-wrap items-center gap-2">
            <span className="font-mono" dir="ltr">
              <bdi dir="ltr">{row.reference}</bdi>
            </span>
            <BrokerageStatusBadge
              status={row.status}
              label={brokerageStatusLabel(row.status, locale)}
            />
          </span>
        }
      />

      <div data-tour="brokerage-status">
      <BrokerageStatusBrief
        status={row.status}
        locale={locale}
        audience="trader"
      />
      </div>

      {row.inspectionAt ? (
        <BrokerageAppointmentCard
          when={row.inspectionAt}
          location={row.inspectionLocation}
          assignee={row.inspectionAssignee}
          locale={locale}
        />
      ) : null}

      <div className="rad-card px-4 py-5 sm:px-6" data-tour="brokerage-rail">
        <p className="mb-3 text-[0.65rem] font-medium text-[color:var(--rad-tx3)]">
          {t.brokeragePath}
        </p>
        <BrokerageLifecycleRail status={row.status} locale={locale} />
      </div>

      {(row.cityAr || row.cityEn) ? (
        <div className="rad-card p-4 sm:p-5">
          <p className="text-[0.65rem] text-[color:var(--rad-tx3)]">{locale === "en" ? "City where the piece is" : "المدينة التي توجد فيها القطعة"}</p>
          <p className="mt-1 text-lg font-semibold text-[color:var(--rad-tx)]">
            {localizedName(locale, row.cityAr, row.cityEn)}
            {row.placeNameAr || row.placeNameEn
              ? ` — ${localizedName(locale, row.placeNameAr, row.placeNameEn)}`
              : ""}
          </p>
        </div>
      ) : null}

      {row.inspection ? (
        <ScoreVerdict score={checklistScore(parseChecklist(row.inspection.checklist) ?? [])} />
      ) : null}

      {row.modelNumber?.trim() || row.statedPriceUsd != null ? (
        <div className="rad-card grid gap-3 p-5 text-sm sm:grid-cols-2">
          {row.modelNumber?.trim() ? (
            <div>
              <p className="text-[0.65rem] text-[color:var(--rad-tx3)]">
                {t.modelNumberLabel}
              </p>
              <p
                className="mt-1 font-semibold text-[color:var(--rad-tx)]"
                dir="ltr"
              >
                <bdi dir="ltr">{row.modelNumber}</bdi>
              </p>
            </div>
          ) : null}
          {row.statedPriceUsd != null ? (
            <div>
              <p className="text-[0.65rem] text-[color:var(--rad-tx3)]">
                {t.brokerageFieldBudgetMin}
              </p>
              <p
                className="mt-1 font-semibold tabular-nums text-[color:var(--rad-tx)]"
                dir="ltr"
              >
                <bdi dir="ltr">
                  {formatMoney(
                    row.statedPriceUsd,
                    row.statedPriceCurrency === "SYP" ? "SYP" : "USD",
                    locale
                  )}
                </bdi>
              </p>
            </div>
          ) : null}
        </div>
      ) : null}

      {row.status === "AWAITING_PAYMENT" ? (
        <div data-tour="brokerage-decision">
        <BrokeragePaymentCard
          requestId={row.id}
          invoiceUrl={row.invoiceToken ? `/brokerage-invoice/${row.invoiceToken}` : null}
          whatsAppDeepLink={row.whatsAppDeepLink}
          claimed={Boolean(row.paymentClaimedAt)}
          locale={locale}
          amount={invoice ? { ...invoiceTotals(invoice.content), percent: invoice.content.commissionPercent, currency: invoice.content.currency } : null}
        />
        </div>
      ) : null}

      {row.status === "INSPECTED" ? (
        <div data-tour="brokerage-decision">
        <BrokerageApprovalCard
          requestId={row.id}
          whatsAppLink={approvalWaLink}
          locale={locale}
          approved={row.inspectionApprovedAt ? { via: row.inspectionApprovedVia } : null}
        />
        </div>
      ) : null}

      <RefundNotice due={Boolean(row.refundDueAt)} refunded={Boolean(row.refundedAt)} note={row.refundNote} />

      {row.status === "SHIPPED" ? (
        <div className="rad-card flex flex-wrap items-center justify-between gap-3 p-5">
          <p className="text-sm text-[color:var(--rad-tx2)]">
            {row.carrier
              ? `${locale === "en" ? "Carrier" : "الناقل"}: ${row.carrier}`
              : locale === "en"
                ? "Your piece is on its way"
                : "قطعتك في الطريق"}
            {row.trackingRef ? (
              <>
                {" · "}{locale === "en" ? "Tracking" : "رقم التتبع"}: <bdi dir="ltr">{row.trackingRef}</bdi>
              </>
            ) : null}
          </p>
          <DecisionButton
            action={traderBrokerageDecisionAction}
            fields={{ id: row.id, decision: "received" }}
            label={locale === "en" ? "I received the piece" : "استلمت القطعة"}
            title={locale === "en" ? "Confirm you received the piece?" : "تأكيد استلام القطعة؟"}
            body={locale === "en" ? "Confirm once the piece has reached you and you have checked it." : "أكّد بعد وصول القطعة إليك وتفقّدها."}
            confirmLabel={locale === "en" ? "Yes, I received it" : "نعم، استلمتها"}
          />
        </div>
      ) : null}

      {canTraderTransition(row.status, "CANCELLED") && !row.purchasedAt ? (
        <div className="flex flex-wrap items-center gap-3">
          <DecisionButton
            action={traderBrokerageDecisionAction}
            fields={{ id: row.id, decision: "cancel" }}
            label={
              row.status === "INSPECTED"
                ? locale === "en"
                  ? "I don’t accept the result — cancel the request"
                  : "لا أوافق على النتيجة — إلغاء الطلب"
                : locale === "en"
                  ? "Cancel request"
                  : "إلغاء الطلب"
            }
            title={locale === "en" ? "Cancel this inspection request?" : "إلغاء طلب الوساطة؟"}
            body={
              row.paymentConfirmedAt
                ? locale === "en"
                  ? "The request stops, the piece is not bought, and your payment is recorded for refund."
                  : "يتوقف الطلب ولا تُشترى القطعة، ويُسجَّل مبلغك للإعادة."
                : locale === "en"
                  ? "The request stops and cannot be reopened."
                  : "يتوقف الطلب ولا يمكن إعادة فتحه."
            }
            confirmLabel={locale === "en" ? "Cancel request" : "إلغاء الطلب"}
            destructive
            withReason
          />
        </div>
      ) : null}

      <BrokeragePhotoRequests
        requestId={row.id}
        locale={locale}
        canSend={!["DELIVERED", "CLOSED", "DECLINED", "REJECTED", "CANCELLED"].includes(row.status)}
        batches={photoBatches.map((b) => ({
          id: b.id,
          note: b.note,
          requestedBy: b.requestedBy,
          traderNote: b.traderNote,
          photos: parsePhotoPaths(b.photoPaths),
          fulfilled: Boolean(b.fulfilledAt),
          createdAt: b.createdAt.toLocaleDateString(locale === "en" ? "en-GB" : "ar"),
        }))}
      />

      <BrokeragePhotoGallery
        paths={requestPhotos}
        title={t.brokerageYourPhotos}
        emptyLabel={t.brokerageNoPhotos}
      />

      {row.status === "NEEDS_INFO" ? (
        <div className="rad-card border-[color-mix(in_srgb,var(--rad-warn)_40%,var(--rad-bd))] bg-[color:var(--rad-warns)] p-5">
          <h2 className="mb-3 text-lg font-semibold text-[color:var(--rad-tx)]">
            {t.brokerageInfoNeeded}
          </h2>
          {(() => {
            const ask = [...row.events].reverse().find((e) => e.toStatus === "NEEDS_INFO")?.messageAr;
            return ask && !ask.startsWith("الحالة") ? (
              <p className="mb-3 whitespace-pre-line text-sm text-[color:var(--rad-tx)]">«{ask}»</p>
            ) : null;
          })()}
          <div data-tour="brokerage-decision">
          <BrokerageNeedsInfoActions
            requestId={row.id}
            locale={locale}
            alreadyPhotoCount={requestPhotos.length}
          />
          </div>
        </div>
      ) : null}

      {row.status === "QUOTE_SENT" && quote ? (
        <div className="rad-card overflow-hidden border-[color-mix(in_srgb,var(--rad-ac)_35%,var(--rad-bd))]">
          <div className="border-b border-[color:var(--rad-bd)] bg-[color-mix(in_srgb,var(--rad-ac)_8%,var(--rad-surface))] px-5 py-4">
            <h2 className="text-lg font-semibold text-[color:var(--rad-tx)]">
              {t.brokerageQuoteTitle}
            </h2>
            <p className="mt-1 text-sm text-[color:var(--rad-tx2)]">
              {t.brokerageQuoteAwaiting}
            </p>
          </div>
          <div className="grid gap-4 p-5 sm:grid-cols-3">
            <div>
              <p className="text-[0.65rem] text-[color:var(--rad-tx3)]">
                {t.brokerageGoodsValue}
              </p>
              <p className="mt-1 text-xl font-semibold tabular-nums text-[color:var(--rad-tx)]">
                <bdi dir="ltr">
                  {formatMoney(quote.goodsValueUsd, "USD", locale)}
                </bdi>
              </p>
            </div>
            <div>
              <p className="text-[0.65rem] text-[color:var(--rad-tx3)]">
                {t.brokerageCommission}
              </p>
              <p className="mt-1 text-xl font-semibold tabular-nums text-[color:var(--rad-tx)]">
                <bdi dir="ltr">{quote.commissionRate}%</bdi>
              </p>
            </div>
            <div>
              <p className="text-[0.65rem] text-[color:var(--rad-tx3)]">
                {t.brokerageShipping}
              </p>
              <p className="mt-1 text-xl font-semibold tabular-nums text-[color:var(--rad-tx)]">
                <bdi dir="ltr">
                  {formatMoney(quote.shippingUsd, "USD", locale)}
                </bdi>
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[color:var(--rad-bd)] bg-[color:var(--rad-surface3)] px-5 py-4">
            <div>
              <p className="text-[0.65rem] text-[color:var(--rad-tx3)]">
                {t.brokerageQuoteTotal}
              </p>
              <p className="text-2xl font-semibold tabular-nums text-[color:var(--rad-ac)]">
                <bdi dir="ltr">
                  {formatMoney(
                    quote.goodsValueUsd +
                      quote.goodsValueUsd * (quote.commissionRate / 100) +
                      quote.shippingUsd,
                    "USD",
                    locale
                  )}
                </bdi>
              </p>
            </div>
            <div data-tour="brokerage-decision">
              <BrokerageQuoteActions requestId={row.id} labels={dict.trader} />
            </div>
          </div>
        </div>
      ) : null}

      {row.inspection ? (
        <InspectionTable
          grade={row.inspection.grade}
          checklist={row.inspection.checklist}
          verdict={localizedName(locale, row.inspection.verdictAr, row.inspection.verdictEn)}
          notes={localizedName(locale, row.inspection.notesAr, row.inspection.notesEn)}
        />
      ) : null}
      {inspectionPhotos.length > 0 ? (
        <BrokeragePhotoGallery paths={inspectionPhotos} title={t.brokerageInspectionPhotos} />
      ) : null}

      {(row.carrier || row.trackingRef) && (
        <div
          className="rad-card flex items-center gap-3 px-5 py-4 text-sm"
          dir="ltr"
        >
          <Package
            className="size-4 shrink-0 text-[color:var(--rad-ac)]"
            strokeWidth={1.5}
          />
          <span className="font-mono">
            <bdi dir="ltr">
              {row.carrier} · {row.trackingRef}
            </bdi>
          </span>
        </div>
      )}

      <div data-tour="brokerage-timeline">
      <BrokerageTimeline
        events={row.events}
        locale={locale}
        title={t.brokerageTimeline}
      />
      </div>
      <div
        aria-hidden
        className="pointer-events-none h-[calc(96px+env(safe-area-inset-bottom,0px))] min-[901px]:hidden"
      />
    </section>
  );
}
