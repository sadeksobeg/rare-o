import { prisma } from "@/lib/db/prisma";
import {
  ATHEER_CHAMP_COPY,
  ATHEER_CHAMP_DELIVERY_ETA_ISO,
  ATHEER_CHAMP_SPECS,
} from "@/lib/atelier/defaults";
import {
  atelierPageUrl,
  isPlausibleAtelierToken,
  newAtelierToken,
} from "@/lib/atelier/token";
import {
  defaultJourneyStages,
  parseGallery,
  parseJourney,
  parsePartNotes,
  parseRequestedItems,
  type AtelierJourneyStage,
  type AtelierLocaleLine,
  type AtelierPartNote,
} from "@/lib/atelier/types";
import type { OudSpecs } from "@/lib/catalog/oud-specs";
import { parseOudSpecs } from "@/lib/catalog/oud-specs";
import { Prisma } from "@prisma/client";

export type AtelierStatus = "draft" | "live" | "archived";

/** Client-page looks; `night` is the original dossier. */
export const ATELIER_THEMES = ["night", "plum", "sand"] as const;
export type AtelierTheme = (typeof ATELIER_THEMES)[number];
export function pickAtelierTheme(v: string | null | undefined): AtelierTheme {
  return v === "plum" || v === "sand" ? v : "night";
}

export type AtelierRow = {
  id: string;
  publicToken: string;
  label: string;
  themeKey: AtelierTheme;
  status: AtelierStatus;
  clientName: string;
  clientTitleAr: string;
  clientTitleEn: string;
  clientNameAr: string;
  clientNameEn: string;
  orderReference: string;
  approvedAt: Date | null;
  deliveryEtaAt: Date | null;
  craftsmanNameAr: string;
  craftsmanNameEn: string;
  modelNameAr: string;
  modelNameEn: string;
  modelNumber: string;
  headlineAr: string;
  headlineEn: string;
  leadAr: string;
  leadEn: string;
  workshopNoteAr: string;
  workshopNoteEn: string;
  requestedItems: AtelierLocaleLine[];
  journey: AtelierJourneyStage[];
  partNotes: Record<string, AtelierPartNote>;
  gallery: string[];
  agreementAr: string;
  agreementEn: string;
  paymentTermsAr: string;
  paymentTermsEn: string;
  deliveryTermsAr: string;
  deliveryTermsEn: string;
  sealTextAr: string;
  sealTextEn: string;
  thanksAr: string;
  thanksEn: string;
  priceUsd: number;
  currency: string;
  oudSpecs: OudSpecs | null;
  specsVersion: number;
  faceWoodPending: boolean;
  returnsExcluded: boolean;
  heroImagePath: string;
  sideImagePath: string;
  whatsappE164: string;
  linkExpiresAt: Date | null;
  revokedAt: Date | null;
  firstViewedAt: Date | null;
  lastViewedAt: Date | null;
  viewCount: number;
  clientAcceptedAt: Date | null;
  clientAcceptedName: string;
  clientAcceptedSpecsVersion: number | null;
  publishedAt: Date | null;
  updatedAt: Date;
  pageUrl: string;
};

function asStatus(v: string): AtelierStatus {
  if (v === "live" || v === "archived" || v === "draft") return v;
  return "draft";
}

type DbRow = {
  id: string;
  publicToken: string;
  label: string;
  themeKey: string;
  status: string;
  clientName: string;
  clientTitleAr: string;
  clientTitleEn: string;
  clientNameAr: string;
  clientNameEn: string;
  orderReference: string;
  approvedAt: Date | null;
  deliveryEtaAt: Date | null;
  craftsmanNameAr: string;
  craftsmanNameEn: string;
  modelNameAr: string;
  modelNameEn: string;
  modelNumber: string;
  headlineAr: string;
  headlineEn: string;
  leadAr: string;
  leadEn: string;
  workshopNoteAr: string;
  workshopNoteEn: string;
  requestedItemsJson: string;
  journeyJson: string;
  partNotesJson: string;
  galleryJson: string;
  agreementAr: string;
  agreementEn: string;
  paymentTermsAr: string;
  paymentTermsEn: string;
  deliveryTermsAr: string;
  deliveryTermsEn: string;
  sealTextAr: string;
  sealTextEn: string;
  thanksAr: string;
  thanksEn: string;
  priceUsd: number;
  currency: string;
  oudSpecs: unknown;
  specsVersion: number;
  faceWoodPending: boolean;
  returnsExcluded: boolean;
  heroImagePath: string;
  sideImagePath: string;
  whatsappE164: string;
  linkExpiresAt: Date | null;
  revokedAt: Date | null;
  firstViewedAt: Date | null;
  lastViewedAt: Date | null;
  viewCount: number;
  clientAcceptedAt: Date | null;
  clientAcceptedName: string;
  clientAcceptedSpecsVersion: number | null;
  publishedAt: Date | null;
  updatedAt: Date;
};

function mapRow(row: DbRow): AtelierRow {
  return {
    id: row.id,
    publicToken: row.publicToken,
    label: row.label ?? "",
    themeKey: pickAtelierTheme(row.themeKey),
    status: asStatus(row.status),
    clientName: row.clientName,
    clientTitleAr: row.clientTitleAr,
    clientTitleEn: row.clientTitleEn,
    clientNameAr: row.clientNameAr || row.clientName,
    clientNameEn: row.clientNameEn,
    orderReference: row.orderReference || row.modelNumber,
    approvedAt: row.approvedAt,
    deliveryEtaAt: row.deliveryEtaAt,
    craftsmanNameAr: row.craftsmanNameAr,
    craftsmanNameEn: row.craftsmanNameEn,
    modelNameAr: row.modelNameAr,
    modelNameEn: row.modelNameEn,
    modelNumber: row.modelNumber,
    headlineAr: row.headlineAr,
    headlineEn: row.headlineEn,
    leadAr: row.leadAr,
    leadEn: row.leadEn,
    workshopNoteAr: row.workshopNoteAr,
    workshopNoteEn: row.workshopNoteEn,
    requestedItems: parseRequestedItems(row.requestedItemsJson),
    journey: parseJourney(row.journeyJson),
    partNotes: parsePartNotes(row.partNotesJson),
    gallery: parseGallery(row.galleryJson),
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
    currency: row.currency,
    oudSpecs: parseOudSpecs(row.oudSpecs),
    specsVersion: row.specsVersion,
    faceWoodPending: row.faceWoodPending,
    returnsExcluded: row.returnsExcluded,
    heroImagePath: row.heroImagePath,
    sideImagePath: row.sideImagePath,
    whatsappE164: row.whatsappE164,
    linkExpiresAt: row.linkExpiresAt,
    revokedAt: row.revokedAt,
    firstViewedAt: row.firstViewedAt,
    lastViewedAt: row.lastViewedAt,
    viewCount: row.viewCount,
    clientAcceptedAt: row.clientAcceptedAt,
    clientAcceptedName: row.clientAcceptedName,
    clientAcceptedSpecsVersion: row.clientAcceptedSpecsVersion,
    publishedAt: row.publishedAt,
    updatedAt: row.updatedAt,
    pageUrl: atelierPageUrl(row.publicToken),
  };
}

/** Required before status can become live. */
export function missingLiveRequirements(row: {
  clientTitleAr: string;
  clientNameAr: string;
  clientNameEn: string;
  orderReference: string;
  approvedAt: Date | null;
}): string[] {
  const miss: string[] = [];
  if (!row.clientTitleAr.trim()) miss.push("clientTitleAr");
  if (!row.clientNameAr.trim()) miss.push("clientNameAr");
  if (!row.clientNameEn.trim()) miss.push("clientNameEn");
  if (!row.orderReference.trim()) miss.push("orderReference");
  if (!row.approvedAt) miss.push("approvedAt");
  return miss;
}

export function isPubliclyVisible(row: {
  status: string;
  revokedAt: Date | null;
  linkExpiresAt: Date | null;
}): boolean {
  if (row.status !== "live") return false;
  if (row.revokedAt) return false;
  if (row.linkExpiresAt && row.linkExpiresAt.getTime() < Date.now()) return false;
  return true;
}

/** Fill empty dossier fields on an existing RO-ATH-01 row (additive backfill). */
async function backfillAtheerIfNeeded(existing: DbRow): Promise<AtelierRow> {
  const data: Prisma.AtelierPresentationUpdateInput = {};
  if (!existing.clientTitleAr) data.clientTitleAr = ATHEER_CHAMP_COPY.clientTitleAr;
  if (!existing.clientNameAr) {
    data.clientNameAr = ATHEER_CHAMP_COPY.clientNameAr;
    data.clientName = ATHEER_CHAMP_COPY.clientNameAr;
  }
  if (!existing.orderReference) data.orderReference = ATHEER_CHAMP_COPY.orderReference;
  if (!existing.modelNameAr) data.modelNameAr = ATHEER_CHAMP_COPY.modelNameAr;
  if (!existing.modelNameEn) data.modelNameEn = ATHEER_CHAMP_COPY.modelNameEn;
  if (!existing.workshopNoteAr) data.workshopNoteAr = ATHEER_CHAMP_COPY.workshopNoteAr;
  if (!existing.workshopNoteEn) data.workshopNoteEn = ATHEER_CHAMP_COPY.workshopNoteEn;
  if (!existing.requestedItemsJson || existing.requestedItemsJson === "[]") {
    data.requestedItemsJson = JSON.stringify(ATHEER_CHAMP_COPY.requestedItems);
  }
  if (!existing.journeyJson || existing.journeyJson === "[]") {
    data.journeyJson = JSON.stringify(ATHEER_CHAMP_COPY.journey);
  }
  if (!existing.agreementAr) data.agreementAr = ATHEER_CHAMP_COPY.agreementAr;
  if (!existing.agreementEn) data.agreementEn = ATHEER_CHAMP_COPY.agreementEn;
  if (!existing.paymentTermsAr) data.paymentTermsAr = ATHEER_CHAMP_COPY.paymentTermsAr;
  if (!existing.paymentTermsEn) data.paymentTermsEn = ATHEER_CHAMP_COPY.paymentTermsEn;
  if (!existing.deliveryTermsAr) data.deliveryTermsAr = ATHEER_CHAMP_COPY.deliveryTermsAr;
  if (!existing.deliveryTermsEn) data.deliveryTermsEn = ATHEER_CHAMP_COPY.deliveryTermsEn;
  if (!existing.sealTextAr) data.sealTextAr = ATHEER_CHAMP_COPY.sealTextAr;
  if (!existing.sealTextEn) data.sealTextEn = ATHEER_CHAMP_COPY.sealTextEn;
  if (!existing.thanksAr) data.thanksAr = ATHEER_CHAMP_COPY.thanksAr;
  if (!existing.thanksEn) data.thanksEn = ATHEER_CHAMP_COPY.thanksEn;
  if (!existing.heroImagePath) data.heroImagePath = ATHEER_CHAMP_COPY.heroImagePath;
  if (!existing.sideImagePath) data.sideImagePath = ATHEER_CHAMP_COPY.sideImagePath;
  if (!existing.oudSpecs) data.oudSpecs = ATHEER_CHAMP_SPECS as Prisma.InputJsonValue;
  if (existing.priceUsd === 0) data.priceUsd = ATHEER_CHAMP_COPY.priceUsd;
  if (!existing.deliveryEtaAt) {
    data.deliveryEtaAt = new Date(ATHEER_CHAMP_DELIVERY_ETA_ISO);
  }
  if (Object.keys(data).length === 0) return mapRow(existing);
  const updated = await prisma.atelierPresentation.update({
    where: { id: existing.id },
    data,
  });
  return mapRow(updated as unknown as DbRow);
}

export async function ensureAtheerChampPresentation(): Promise<AtelierRow> {
  const existing = await prisma.atelierPresentation.findFirst({
    where: { modelNumber: ATHEER_CHAMP_COPY.modelNumber },
  });
  if (existing) return backfillAtheerIfNeeded(existing as unknown as DbRow);

  const created = await prisma.atelierPresentation.create({
    data: {
      publicToken: newAtelierToken(),
      status: "draft",
      clientName: ATHEER_CHAMP_COPY.clientNameAr,
      clientTitleAr: ATHEER_CHAMP_COPY.clientTitleAr,
      clientTitleEn: ATHEER_CHAMP_COPY.clientTitleEn,
      clientNameAr: ATHEER_CHAMP_COPY.clientNameAr,
      clientNameEn: ATHEER_CHAMP_COPY.clientNameEn,
      orderReference: ATHEER_CHAMP_COPY.orderReference,
      craftsmanNameAr: ATHEER_CHAMP_COPY.craftsmanNameAr,
      craftsmanNameEn: ATHEER_CHAMP_COPY.craftsmanNameEn,
      modelNameAr: ATHEER_CHAMP_COPY.modelNameAr,
      modelNameEn: ATHEER_CHAMP_COPY.modelNameEn,
      modelNumber: ATHEER_CHAMP_COPY.modelNumber,
      workshopNoteAr: ATHEER_CHAMP_COPY.workshopNoteAr,
      workshopNoteEn: ATHEER_CHAMP_COPY.workshopNoteEn,
      requestedItemsJson: JSON.stringify(ATHEER_CHAMP_COPY.requestedItems),
      journeyJson: JSON.stringify(ATHEER_CHAMP_COPY.journey),
      agreementAr: ATHEER_CHAMP_COPY.agreementAr,
      agreementEn: ATHEER_CHAMP_COPY.agreementEn,
      paymentTermsAr: ATHEER_CHAMP_COPY.paymentTermsAr,
      paymentTermsEn: ATHEER_CHAMP_COPY.paymentTermsEn,
      deliveryTermsAr: ATHEER_CHAMP_COPY.deliveryTermsAr,
      deliveryTermsEn: ATHEER_CHAMP_COPY.deliveryTermsEn,
      sealTextAr: ATHEER_CHAMP_COPY.sealTextAr,
      sealTextEn: ATHEER_CHAMP_COPY.sealTextEn,
      thanksAr: ATHEER_CHAMP_COPY.thanksAr,
      thanksEn: ATHEER_CHAMP_COPY.thanksEn,
      priceUsd: ATHEER_CHAMP_COPY.priceUsd,
      currency: "USD",
      oudSpecs: ATHEER_CHAMP_SPECS as Prisma.InputJsonValue,
      faceWoodPending: true,
      returnsExcluded: true,
      heroImagePath: ATHEER_CHAMP_COPY.heroImagePath,
      sideImagePath: ATHEER_CHAMP_COPY.sideImagePath,
      galleryJson: "[]",
      deliveryEtaAt: new Date(ATHEER_CHAMP_DELIVERY_ETA_ISO),
    },
  });
  return mapRow(created as unknown as DbRow);
}

export async function listAtelierPresentations(): Promise<AtelierRow[]> {
  await ensureAtheerChampPresentation();
  const rows = await prisma.atelierPresentation.findMany({
    orderBy: { updatedAt: "desc" },
  });
  return rows.map((r) => mapRow(r as DbRow));
}

/** A new client page, started from the workshop's reference dossier. */
export async function createAtelierPresentation(label: string): Promise<AtelierRow | null> {
  const base = await ensureAtheerChampPresentation();
  return cloneAtelierPresentation(base.id, label);
}

export async function getAtelierById(id: string): Promise<AtelierRow | null> {
  const row = await prisma.atelierPresentation.findUnique({ where: { id } });
  return row ? mapRow(row as DbRow) : null;
}

export async function getLiveAtelierByToken(
  token: string
): Promise<AtelierRow | null> {
  if (!isPlausibleAtelierToken(token)) return null;
  const row = await prisma.atelierPresentation.findUnique({
    where: { publicToken: token },
  });
  if (!row || !isPubliclyVisible(row)) return null;
  const mapped = mapRow(row as unknown as DbRow);
  // Defense in depth: never expose live without owner-required fields.
  if (missingLiveRequirements(mapped).length) return null;
  return mapped;
}

/** Admin/preview by token regardless of live (still blocks revoked). */
export async function getAtelierByTokenForAdmin(
  token: string
): Promise<AtelierRow | null> {
  if (!isPlausibleAtelierToken(token)) return null;
  const row = await prisma.atelierPresentation.findUnique({
    where: { publicToken: token },
  });
  if (!row || row.revokedAt) return null;
  return mapRow(row as DbRow);
}

export async function recordAtelierView(id: string): Promise<void> {
  const now = new Date();
  await prisma.atelierPresentation.update({
    where: { id },
    data: {
      viewCount: { increment: 1 },
      lastViewedAt: now,
      firstViewedAt: undefined,
    },
  });
  await prisma.atelierPresentation.updateMany({
    where: { id, firstViewedAt: null },
    data: { firstViewedAt: now },
  });
}

export type AtelierUpdateInput = {
  label?: string;
  themeKey?: AtelierTheme;
  clientTitleAr?: string;
  clientTitleEn?: string;
  clientNameAr?: string;
  clientNameEn?: string;
  orderReference?: string;
  approvedAt?: Date | null;
  deliveryEtaAt?: Date | null;
  craftsmanNameAr?: string;
  craftsmanNameEn?: string;
  modelNameAr?: string;
  modelNameEn?: string;
  modelNumber?: string;
  workshopNoteAr?: string;
  workshopNoteEn?: string;
  requestedItems?: AtelierLocaleLine[];
  journey?: AtelierJourneyStage[];
  partNotes?: Record<string, AtelierPartNote>;
  gallery?: string[];
  agreementAr?: string;
  agreementEn?: string;
  paymentTermsAr?: string;
  paymentTermsEn?: string;
  deliveryTermsAr?: string;
  deliveryTermsEn?: string;
  sealTextAr?: string;
  sealTextEn?: string;
  thanksAr?: string;
  thanksEn?: string;
  priceUsd?: number;
  status?: AtelierStatus;
  oudSpecs?: OudSpecs | null;
  faceWoodPending?: boolean;
  returnsExcluded?: boolean;
  heroImagePath?: string;
  sideImagePath?: string;
  whatsappE164?: string;
  linkExpiresAt?: Date | null;
  rotateToken?: boolean;
  revoke?: boolean;
  /** Restore archived/revoked row to editable draft (clears revokedAt). */
  unlock?: boolean;
  bumpSpecsVersion?: boolean;
};

export async function updateAtelierPresentation(
  id: string,
  input: AtelierUpdateInput
): Promise<{ row: AtelierRow | null; error?: string }> {
  const current = await prisma.atelierPresentation.findUnique({ where: { id } });
  if (!current) return { row: null, error: "NOT_FOUND" };

  const data: Prisma.AtelierPresentationUpdateInput = {};
  const set = (k: keyof Prisma.AtelierPresentationUpdateInput, v: string, max: number) => {
    data[k] = v.slice(0, max) as never;
  };

  if (input.label !== undefined) set("label", input.label.trim(), 80);
  if (input.themeKey !== undefined) data.themeKey = pickAtelierTheme(input.themeKey);
  if (input.clientTitleAr !== undefined) set("clientTitleAr", input.clientTitleAr, 40);
  if (input.clientTitleEn !== undefined) set("clientTitleEn", input.clientTitleEn, 40);
  if (input.clientNameAr !== undefined) {
    set("clientNameAr", input.clientNameAr, 120);
    set("clientName", input.clientNameAr, 120);
  }
  if (input.clientNameEn !== undefined) set("clientNameEn", input.clientNameEn, 120);
  if (input.orderReference !== undefined) set("orderReference", input.orderReference, 60);
  if (input.approvedAt !== undefined) data.approvedAt = input.approvedAt;
  if (input.deliveryEtaAt !== undefined) data.deliveryEtaAt = input.deliveryEtaAt;
  if (input.craftsmanNameAr !== undefined) set("craftsmanNameAr", input.craftsmanNameAr, 120);
  if (input.craftsmanNameEn !== undefined) set("craftsmanNameEn", input.craftsmanNameEn, 120);
  if (input.modelNameAr !== undefined) set("modelNameAr", input.modelNameAr, 120);
  if (input.modelNameEn !== undefined) set("modelNameEn", input.modelNameEn, 120);
  if (input.modelNumber !== undefined) set("modelNumber", input.modelNumber, 40);
  if (input.workshopNoteAr !== undefined) set("workshopNoteAr", input.workshopNoteAr, 2000);
  if (input.workshopNoteEn !== undefined) set("workshopNoteEn", input.workshopNoteEn, 2000);
  if (input.requestedItems !== undefined)
    data.requestedItemsJson = JSON.stringify(input.requestedItems.slice(0, 20));
  if (input.journey !== undefined)
    data.journeyJson = JSON.stringify(input.journey.slice(0, 12));
  if (input.partNotes !== undefined) data.partNotesJson = JSON.stringify(input.partNotes);
  if (input.gallery !== undefined)
    data.galleryJson = JSON.stringify(input.gallery.filter((p) => p.startsWith("/uploads/")).slice(0, 12));
  if (input.agreementAr !== undefined) set("agreementAr", input.agreementAr, 4000);
  if (input.agreementEn !== undefined) set("agreementEn", input.agreementEn, 4000);
  if (input.paymentTermsAr !== undefined) set("paymentTermsAr", input.paymentTermsAr, 2000);
  if (input.paymentTermsEn !== undefined) set("paymentTermsEn", input.paymentTermsEn, 2000);
  if (input.deliveryTermsAr !== undefined) set("deliveryTermsAr", input.deliveryTermsAr, 2000);
  if (input.deliveryTermsEn !== undefined) set("deliveryTermsEn", input.deliveryTermsEn, 2000);
  if (input.sealTextAr !== undefined) set("sealTextAr", input.sealTextAr, 120);
  if (input.sealTextEn !== undefined) set("sealTextEn", input.sealTextEn, 120);
  if (input.thanksAr !== undefined) set("thanksAr", input.thanksAr, 400);
  if (input.thanksEn !== undefined) set("thanksEn", input.thanksEn, 400);
  if (input.priceUsd !== undefined)
    data.priceUsd = Math.max(0, Math.min(1_000_000, Math.round(input.priceUsd)));
  if (input.faceWoodPending !== undefined) data.faceWoodPending = input.faceWoodPending;
  if (input.returnsExcluded !== undefined) data.returnsExcluded = input.returnsExcluded;
  if (input.heroImagePath !== undefined) set("heroImagePath", input.heroImagePath, 400);
  if (input.sideImagePath !== undefined) set("sideImagePath", input.sideImagePath, 400);
  if (input.whatsappE164 !== undefined)
    data.whatsappE164 = input.whatsappE164.replace(/[^\d]/g, "").slice(0, 20);
  if (input.linkExpiresAt !== undefined) data.linkExpiresAt = input.linkExpiresAt;

  let specsChanged = false;
  if (input.oudSpecs !== undefined) {
    specsChanged = true;
    data.oudSpecs =
      input.oudSpecs === null
        ? Prisma.DbNull
        : (input.oudSpecs as Prisma.InputJsonValue);
  }
  if (input.bumpSpecsVersion || specsChanged) {
    data.specsVersion = current.specsVersion + 1;
    data.clientAcceptedAt = null;
    data.clientAcceptedName = "";
    data.clientAcceptedSpecsVersion = null;
  }

  if (input.unlock) {
    data.revokedAt = null;
    data.status = "draft";
  }

  if (input.revoke) {
    data.revokedAt = new Date();
    data.status = "archived";
  }
  if (input.rotateToken) {
    data.publicToken = newAtelierToken();
    data.revokedAt = null;
  }

  if (input.status !== undefined) {
    if (input.status === "live") {
      const next = {
        clientTitleAr: String(input.clientTitleAr ?? current.clientTitleAr),
        clientNameAr: String(input.clientNameAr ?? current.clientNameAr),
        clientNameEn: String(input.clientNameEn ?? current.clientNameEn),
        orderReference: String(input.orderReference ?? current.orderReference),
        approvedAt:
          input.approvedAt !== undefined ? input.approvedAt : current.approvedAt,
      };
      const miss = missingLiveRequirements(next);
      if (miss.length) return { row: null, error: `LIVE_MISSING:${miss.join(",")}` };
      if (current.revokedAt && !input.rotateToken && input.revoke !== false) {
        /* allow re-live only after rotate clears revoke via rotateToken */
      }
      if (current.revokedAt && !input.rotateToken) {
        return { row: null, error: "REVOKED" };
      }
      data.status = "live";
      if (!current.publishedAt) data.publishedAt = new Date();
    } else {
      data.status = input.status;
    }
  }

  const updated = await prisma.atelierPresentation.update({
    where: { id },
    data,
  });
  return { row: mapRow(updated as DbRow) };
}

export async function cloneAtelierPresentation(
  id: string,
  label?: string
): Promise<AtelierRow | null> {
  const src = await prisma.atelierPresentation.findUnique({ where: { id } });
  if (!src) return null;
  const created = await prisma.atelierPresentation.create({
    data: {
      publicToken: newAtelierToken(),
      status: "draft",
      label: (label ?? (src.label ? `${src.label} · نسخة` : "")).slice(0, 80),
      themeKey: pickAtelierTheme(src.themeKey),
      clientName: "",
      clientTitleAr: "",
      clientTitleEn: "",
      clientNameAr: "",
      clientNameEn: "",
      orderReference: "",
      craftsmanNameAr: src.craftsmanNameAr,
      craftsmanNameEn: src.craftsmanNameEn,
      modelNameAr: src.modelNameAr,
      modelNameEn: src.modelNameEn,
      modelNumber: "",
      workshopNoteAr: src.workshopNoteAr,
      workshopNoteEn: src.workshopNoteEn,
      requestedItemsJson: src.requestedItemsJson,
      journeyJson: JSON.stringify(defaultJourneyStages()),
      partNotesJson: src.partNotesJson,
      galleryJson: "[]",
      agreementAr: src.agreementAr,
      agreementEn: src.agreementEn,
      paymentTermsAr: src.paymentTermsAr,
      paymentTermsEn: src.paymentTermsEn,
      deliveryTermsAr: src.deliveryTermsAr,
      deliveryTermsEn: src.deliveryTermsEn,
      sealTextAr: src.sealTextAr,
      sealTextEn: src.sealTextEn,
      thanksAr: src.thanksAr,
      thanksEn: src.thanksEn,
      priceUsd: src.priceUsd,
      currency: src.currency,
      oudSpecs: src.oudSpecs ?? Prisma.JsonNull,
      faceWoodPending: true,
      returnsExcluded: true,
      heroImagePath: "",
      sideImagePath: "",
      whatsappE164: src.whatsappE164,
      specsVersion: 1,
    },
  });
  return mapRow(created as DbRow);
}

export async function acceptAtelierSpecs(input: {
  token: string;
  name?: string;
}): Promise<{ ok: true; row: AtelierRow } | { ok: false; error: string }> {
  const row = await getLiveAtelierByToken(input.token);
  if (!row) return { ok: false, error: "NOT_FOUND" };
  if (
    row.clientAcceptedAt &&
    row.clientAcceptedSpecsVersion === row.specsVersion
  ) {
    return { ok: true, row };
  }
  const updated = await prisma.atelierPresentation.update({
    where: { id: row.id },
    data: {
      clientAcceptedAt: new Date(),
      clientAcceptedName: (input.name ?? "").trim().slice(0, 120),
      clientAcceptedSpecsVersion: row.specsVersion,
    },
  });
  return { ok: true, row: mapRow(updated as DbRow) };
}

/** Support-only: clear client confirmation so the live Confirm button works again. */
export async function resetAtelierClientAcceptance(
  id: string
): Promise<{ row: AtelierRow | null; error?: string }> {
  const current = await prisma.atelierPresentation.findUnique({ where: { id } });
  if (!current) return { row: null, error: "NOT_FOUND" };
  const updated = await prisma.atelierPresentation.update({
    where: { id },
    data: {
      clientAcceptedAt: null,
      clientAcceptedName: "",
      clientAcceptedSpecsVersion: null,
    },
  });
  return { row: mapRow(updated as DbRow) };
}
