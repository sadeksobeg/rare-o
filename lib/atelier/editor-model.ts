import type { AtelierEditorModel } from "@/components/admin/atelier-editor";
import { oudSpecsFormDefaults } from "@/lib/catalog/oud-specs";
import { missingLiveRequirements, type AtelierRow } from "@/lib/atelier/service";

function isoDate(d: Date | null): string {
  if (!d) return "";
  return d.toISOString().slice(0, 10);
}

function isoStamp(d: Date | null): string | null {
  if (!d) return null;
  return d.toISOString();
}

/** The editor's form model for one atelier page. */
export function atelierEditorModel(row: AtelierRow): AtelierEditorModel {
  return {
    id: row.id,
    publicToken: row.publicToken,
    pageUrl: row.pageUrl,
    status: row.status,
    clientTitleAr: row.clientTitleAr,
    clientTitleEn: row.clientTitleEn,
    clientNameAr: row.clientNameAr,
    clientNameEn: row.clientNameEn,
    orderReference: row.orderReference,
    approvedAt: isoDate(row.approvedAt),
    deliveryEtaAt: isoDate(row.deliveryEtaAt),
    craftsmanNameAr: row.craftsmanNameAr,
    craftsmanNameEn: row.craftsmanNameEn,
    modelNameAr: row.modelNameAr,
    modelNameEn: row.modelNameEn,
    modelNumber: row.modelNumber,
    workshopNoteAr: row.workshopNoteAr,
    workshopNoteEn: row.workshopNoteEn,
    requestedItems: row.requestedItems,
    journey: row.journey,
    partNotes: row.partNotes,
    agreementAr: row.agreementAr,
    agreementEn: row.agreementEn,
    paymentTermsAr: row.paymentTermsAr,
    paymentTermsEn: row.paymentTermsEn,
    deliveryTermsAr: row.deliveryTermsAr,
    deliveryTermsEn: row.deliveryTermsEn,
    sealTextAr: row.sealTextAr,
    sealTextEn: row.sealTextEn,
    thanksAr: row.thanksAr,
    thanksEn: row.thanksEn,
    priceUsd: row.priceUsd,
    whatsappE164: row.whatsappE164,
    linkExpiresAt: isoDate(row.linkExpiresAt),
    faceWoodPending: row.faceWoodPending,
    returnsExcluded: row.returnsExcluded,
    heroImagePath: row.heroImagePath,
    sideImagePath: row.sideImagePath,
    specsVersion: row.specsVersion,
    clientAcceptedAt: isoStamp(row.clientAcceptedAt),
    clientAcceptedName: row.clientAcceptedName,
    clientAcceptedSpecsVersion: row.clientAcceptedSpecsVersion,
    viewCount: row.viewCount,
    firstViewedAt: isoStamp(row.firstViewedAt),
    lastViewedAt: isoStamp(row.lastViewedAt),
    revokedAt: isoStamp(row.revokedAt),
    liveMissing: missingLiveRequirements(row),
    oudForm: oudSpecsFormDefaults(row.oudSpecs),
  };
}
