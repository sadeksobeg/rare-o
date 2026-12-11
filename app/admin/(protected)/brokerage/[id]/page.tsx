import { ChannelRecordLink } from "@/components/admin/staff/channel-record-link";
import { notFound } from "next/navigation";
import { MapPin, Package, User } from "lucide-react";
import { TraderChatCard, loadTraderChatLinks } from "@/components/admin/trader-chat-card";
import { RefundCard } from "@/components/admin/refund-card";
import { BrokerageConsole } from "@/components/admin/brokerage-console";
import { InspectionTable } from "@/components/brokerage/inspection-table";
import { ScoreVerdict } from "@/components/brokerage/score-verdict";
import { checklistScore, parseChecklist } from "@/lib/brokerage/inspection";
import { listBrokeragePhotoRequests } from "@/lib/brokerage/service";
import { brokerageStatusLabel } from "@/components/brokerage/labels";
import { BrokerageAppointmentCard } from "@/components/brokerage/appointment-card";
import { BrokerageLifecycleRail } from "@/components/brokerage/lifecycle-rail";
import { BrokeragePhotoGallery } from "@/components/brokerage/photo-gallery";
import { brokeragePillTone } from "@/components/brokerage/status-badge";
import { BrokerageStatusBrief } from "@/components/brokerage/status-brief";
import { BrokerageTimeline } from "@/components/brokerage/timeline";
import {
  Card,
  CardHeader,
  DetailBack,
  DetailGrid,
  DetailHeader,
  KeyValue,
  Pill,
} from "@/components/ui-kit";
import { getBrokerageForAdmin } from "@/lib/brokerage/service";
import { parsePhotoPaths } from "@/lib/brokerage/media-shared";
import { formatAdminMoney, formatAdminNumber } from "@/lib/i18n/admin-format";
import { getRequestDictionary } from "@/lib/i18n/server";
import { localizedName } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AdminBrokerageDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const row = await getBrokerageForAdmin(id);
  if (!row) notFound();
  const { locale } = await getRequestDictionary();
  const ar = locale === "ar";
  const chat = await loadTraderChatLinks(row.traderId, {
    reference: row.reference,
    contextLabel: ar ? "وساطة" : "Brokerage",
  });
  const requestPhotos = parsePhotoPaths(row.photoPaths);
  const inspectionPhotos = parsePhotoPaths(row.inspection?.photoPaths);
  const statusLabel = brokerageStatusLabel(row.status, locale);
  const photoBatches = await listBrokeragePhotoRequests(row.id);
  const openPhotoReqs = photoBatches.filter((b) => b.requestedBy === "admin" && !b.fulfilledAt);

  return (
    <section data-admin-brokerage-detail="" className="pb-8">
      <DetailBack href="/admin/brokerage">
        {ar ? "الوساطة" : "Brokerage"}
      </DetailBack>
      <ChannelRecordLink type="brokerage" id={row.id} label={row.reference} locale={locale} />

      <DetailHeader
        reference={row.reference}
        status={statusLabel}
        statusTone={brokeragePillTone(row.status)}
        meta={localizedName(locale, row.descriptionAr, row.descriptionEn)}
      />

      <div className="mb-4">
        <BrokerageStatusBrief
          status={row.status}
          locale={locale}
          audience="admin"
        />
      </div>

      <RefundCard kind="brokerage" id={row.id} due={Boolean(row.refundDueAt)} refunded={Boolean(row.refundedAt)} note={row.refundNote} />

      {row.inspectionAt ? (
        <div className="mb-4">
          <BrokerageAppointmentCard
            when={row.inspectionAt}
            location={row.inspectionLocation}
            assignee={row.inspectionAssignee}
            locale={locale}
          />
        </div>
      ) : null}

      <Card padded={false} className="mb-4">
        <CardHeader title={ar ? "مسار الوساطة" : "Brokerage path"} />
        <div className="rad-cb2">
          <BrokerageLifecycleRail status={row.status} locale={locale} />
        </div>
      </Card>

      <DetailGrid
        main={
          <>
            <Card padded={false}>
              <CardHeader title={ar ? "تفاصيل القطعة" : "Piece details"} />
              <div className="rad-cb2">
                <KeyValue
                  items={[
                    {
                      label: ar ? "رقم الموديل" : "Model number",
                      value: (
                        <bdi dir="ltr">{row.modelNumber || "—"}</bdi>
                      ),
                    },
                    {
                      label: ar ? "سعر التاجر" : "Trader price",
                      value:
                        row.statedPriceUsd != null ? (
                          <bdi dir="ltr">
                            {formatAdminMoney(
                              row.statedPriceUsd,
                              row.statedPriceCurrency === "SYP" ? "SYP" : "USD",
                              locale
                            )}
                          </bdi>
                        ) : (
                          "—"
                        ),
                    },
                    {
                      label: ar ? "المدينة" : "City",
                      value:
                        localizedName(locale, row.cityAr, row.cityEn) || "—",
                    },
                    {
                      label: ar ? "المكان" : "Place",
                      value:
                        localizedName(
                          locale,
                          row.placeNameAr,
                          row.placeNameEn
                        ) || "—",
                    },
                    {
                      label: ar ? "الكمية" : "Qty",
                      value: String(row.quantity),
                    },
                    ...(row.quote
                      ? [
                          {
                            label: ar ? "العرض" : "Quote",
                            value: (
                              <span className="rad-mono" style={{ fontSize: 12 }}>
                                <bdi dir="ltr">
                                  {formatAdminMoney(
                                    row.quote.goodsValueUsd,
                                    "USD",
                                    locale
                                  )}{" "}
                                  +{" "}
                                  {formatAdminNumber(
                                    row.quote.commissionRate,
                                    locale,
                                    { maximumFractionDigits: 1 }
                                  )}
                                  % +{" "}
                                  {formatAdminMoney(
                                    row.quote.shippingUsd,
                                    "USD",
                                    locale
                                  )}
                                </bdi>
                              </span>
                            ),
                            full: true as const,
                          },
                        ]
                      : []),
                    ...(row.inspection
                      ? [
                          {
                            label: ar ? "معاينة" : "Inspection",
                            value: `${row.inspection.grade} — ${localizedName(
                              locale,
                              row.inspection.verdictAr,
                              row.inspection.verdictEn
                            )}`,
                            full: true as const,
                          },
                        ]
                      : []),
                    ...(row.trackingRef
                      ? [
                          {
                            label: ar ? "الشحن" : "Shipping",
                            value: (
                              <span className="inline-flex items-center gap-2">
                                <Package
                                  width={14}
                                  height={14}
                                  strokeWidth={1.5}
                                  aria-hidden
                                />
                                <bdi dir="ltr">
                                  {row.carrier} · {row.trackingRef}
                                </bdi>
                              </span>
                            ),
                            full: true as const,
                          },
                        ]
                      : []),
                  ]}
                />
              </div>
            </Card>

            <BrokeragePhotoGallery
              paths={requestPhotos}
              title={ar ? "صور الطلب" : "Request photos"}
              emptyLabel={
                ar ? "لم يرفق التاجر صوراً بعد" : "No trader photos yet"
              }
            />
            {photoBatches.length > 0 ? (
              <Card padded={false}>
                <CardHeader title="طلبات الصور من التاجر" count={photoBatches.length} />
                <div className="rad-cb2 space-y-5">
                  {photoBatches.map((b) => (
                    <div key={b.id} className="space-y-2">
                      <p className="text-sm">
                        <span
                          className="me-2 rounded-full px-2.5 py-0.5 text-xs font-bold"
                          style={{
                            background: b.fulfilledAt ? "rgba(46,157,106,.16)" : "rgba(224,160,48,.2)",
                            color: b.fulfilledAt ? "#2e9d6a" : "#c98a1a",
                          }}
                        >
                          {b.fulfilledAt ? "وصلت الصور" : "بانتظار التاجر"}
                        </span>
                        {b.requestedBy === "admin" ? `طلبتَ: ${b.note}` : "صور أرسلها التاجر بمبادرته"}
                      </p>
                      {b.traderNote ? <p className="text-sm opacity-80">«{b.traderNote}»</p> : null}
                      <BrokeragePhotoGallery pathsJson={b.photoPaths} title="" />
                    </div>
                  ))}
                </div>
              </Card>
            ) : null}
            {row.inspection ? (
              <>
                <ScoreVerdict score={checklistScore(parseChecklist(row.inspection.checklist) ?? [])} />
                <InspectionTable
                grade={row.inspection.grade}
                checklist={row.inspection.checklist}
                verdict={localizedName(locale, row.inspection.verdictAr, row.inspection.verdictEn)}
                notes={localizedName(locale, row.inspection.notesAr, row.inspection.notesEn)}
              />
              </>
            ) : null}
            {inspectionPhotos.length > 0 ? (
              <BrokeragePhotoGallery
                paths={inspectionPhotos}
                title={ar ? "صور المعاينة" : "Inspection photos"}
              />
            ) : null}

            <BrokerageTimeline
              events={row.events}
              locale={locale}
              title={ar ? "الخط الزمني" : "Timeline"}
            />
          </>
        }
        rail={
          <>
            <TraderChatCard
              traderId={row.traderId}
              traderName={row.trader.displayName}
              links={chat}
              reference={row.reference}
              contextLabel={ar ? "وساطة" : "Brokerage"}
            />
            <Card padded={false}>
              <CardHeader title={ar ? "التاجر" : "Trader"} />
              <div className="rad-cb2">
                <div
                  style={{
                    display: "flex",
                    gap: 12,
                    alignItems: "center",
                  }}
                >
                  <span className="rad-chip rad-c-ac">
                    <User width={16} height={16} strokeWidth={1.5} aria-hidden />
                  </span>
                  <div>
                    <b>{row.trader.displayName}</b>
                    <div style={{ color: "var(--rad-tx3)", fontSize: 12.5 }}>
                      <bdi dir="ltr">{row.trader.email}</bdi>
                    </div>
                  </div>
                </div>
                <div
                  className="mt-3 flex items-center gap-2 text-sm"
                  style={{ color: "var(--rad-tx2)" }}
                >
                  <MapPin width={14} height={14} strokeWidth={1.5} aria-hidden />
                  {localizedName(locale, row.cityAr, row.cityEn) || "—"}
                </div>
                <div className="mt-3">
                  <Pill tone={brokeragePillTone(row.status)}>{statusLabel}</Pill>
                </div>
              </div>
            </Card>

            <Card padded={false}>
              <CardHeader title={ar ? "إجراءات الإدارة" : "Admin actions"} />
              <div className="rad-cb2">
                <BrokerageConsole
                  requestId={row.id}
                  status={row.status}
                  invoiceUrl={row.invoiceToken ? `/brokerage-invoice/${row.invoiceToken}` : null}
                  paidClaimed={row.paymentClaimedAt ? { via: row.paymentClaimedVia } : null}
                  inspection={
                    row.inspection
                      ? {
                          grade: row.inspection.grade,
                          notesAr: row.inspection.notesAr,
                          verdictAr: row.inspection.verdictAr,
                          checklist: row.inspection.checklist,
                        }
                      : null
                  }
                  inspectionApproved={row.inspectionApprovedAt ? { via: row.inspectionApprovedVia } : null}
                  hasPurchased={Boolean(row.purchasedAt)}
                  paymentConfirmed={Boolean(row.paymentConfirmedAt)}
                />
              </div>
            </Card>
          </>
        }
      />
    </section>
  );
}
