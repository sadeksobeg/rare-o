import { prisma } from "@/lib/db/prisma";
import {
  ATHEER_CHAMP_COPY,
  ATHEER_CHAMP_SPECS,
} from "@/lib/atelier/defaults";
import {
  atelierPageUrl,
  isPlausibleAtelierToken,
  newAtelierToken,
} from "@/lib/atelier/token";
import type { OudSpecs } from "@/lib/catalog/oud-specs";
import { parseOudSpecs } from "@/lib/catalog/oud-specs";
import { Prisma } from "@prisma/client";

export type AtelierStatus = "draft" | "live" | "archived";

export type AtelierRow = {
  id: string;
  publicToken: string;
  status: AtelierStatus;
  clientName: string;
  modelNameAr: string;
  modelNameEn: string;
  modelNumber: string;
  headlineAr: string;
  headlineEn: string;
  leadAr: string;
  leadEn: string;
  workshopNoteAr: string;
  workshopNoteEn: string;
  priceUsd: number;
  currency: string;
  oudSpecs: OudSpecs | null;
  heroImagePath: string;
  sideImagePath: string;
  whatsappE164: string;
  publishedAt: Date | null;
  updatedAt: Date;
  pageUrl: string;
};

function asStatus(v: string): AtelierStatus {
  if (v === "live" || v === "archived" || v === "draft") return v;
  return "draft";
}

function mapRow(row: {
  id: string;
  publicToken: string;
  status: string;
  clientName: string;
  modelNameAr: string;
  modelNameEn: string;
  modelNumber: string;
  headlineAr: string;
  headlineEn: string;
  leadAr: string;
  leadEn: string;
  workshopNoteAr: string;
  workshopNoteEn: string;
  priceUsd: number;
  currency: string;
  oudSpecs: unknown;
  heroImagePath: string;
  sideImagePath: string;
  whatsappE164: string;
  publishedAt: Date | null;
  updatedAt: Date;
}): AtelierRow {
  return {
    id: row.id,
    publicToken: row.publicToken,
    status: asStatus(row.status),
    clientName: row.clientName,
    modelNameAr: row.modelNameAr,
    modelNameEn: row.modelNameEn,
    modelNumber: row.modelNumber,
    headlineAr: row.headlineAr,
    headlineEn: row.headlineEn,
    leadAr: row.leadAr,
    leadEn: row.leadEn,
    workshopNoteAr: row.workshopNoteAr,
    workshopNoteEn: row.workshopNoteEn,
    priceUsd: row.priceUsd,
    currency: row.currency,
    oudSpecs: parseOudSpecs(row.oudSpecs),
    heroImagePath: row.heroImagePath,
    sideImagePath: row.sideImagePath,
    whatsappE164: row.whatsappE164,
    publishedAt: row.publishedAt,
    updatedAt: row.updatedAt,
    pageUrl: atelierPageUrl(row.publicToken),
  };
}

/** Ensures the Atheer Champ commission row exists (idempotent). */
export async function ensureAtheerChampPresentation(): Promise<AtelierRow> {
  const existing = await prisma.atelierPresentation.findFirst({
    where: { modelNumber: ATHEER_CHAMP_COPY.modelNumber },
  });
  if (existing) return mapRow(existing);

  const created = await prisma.atelierPresentation.create({
    data: {
      publicToken: newAtelierToken(),
      status: "live",
      clientName: "",
      modelNameAr: ATHEER_CHAMP_COPY.modelNameAr,
      modelNameEn: ATHEER_CHAMP_COPY.modelNameEn,
      modelNumber: ATHEER_CHAMP_COPY.modelNumber,
      headlineAr: ATHEER_CHAMP_COPY.headlineAr,
      headlineEn: ATHEER_CHAMP_COPY.headlineEn,
      leadAr: ATHEER_CHAMP_COPY.leadAr,
      leadEn: ATHEER_CHAMP_COPY.leadEn,
      workshopNoteAr: ATHEER_CHAMP_COPY.workshopNoteAr,
      workshopNoteEn: ATHEER_CHAMP_COPY.workshopNoteEn,
      priceUsd: ATHEER_CHAMP_COPY.priceUsd,
      currency: "USD",
      oudSpecs: ATHEER_CHAMP_SPECS as Prisma.InputJsonValue,
      heroImagePath: ATHEER_CHAMP_COPY.heroImagePath,
      sideImagePath: ATHEER_CHAMP_COPY.sideImagePath,
      whatsappE164: "",
      publishedAt: new Date(),
    },
  });
  return mapRow(created);
}

export async function listAtelierPresentations(): Promise<AtelierRow[]> {
  await ensureAtheerChampPresentation();
  const rows = await prisma.atelierPresentation.findMany({
    orderBy: { updatedAt: "desc" },
  });
  return rows.map(mapRow);
}

export async function getAtelierById(id: string): Promise<AtelierRow | null> {
  const row = await prisma.atelierPresentation.findUnique({ where: { id } });
  return row ? mapRow(row) : null;
}

/** Public gate: live only + plausible token. */
export async function getLiveAtelierByToken(
  token: string
): Promise<AtelierRow | null> {
  if (!isPlausibleAtelierToken(token)) return null;
  const row = await prisma.atelierPresentation.findUnique({
    where: { publicToken: token },
  });
  if (!row || row.status !== "live") return null;
  return mapRow(row);
}

export type AtelierUpdateInput = {
  clientName?: string;
  modelNameAr?: string;
  modelNameEn?: string;
  modelNumber?: string;
  headlineAr?: string;
  headlineEn?: string;
  leadAr?: string;
  leadEn?: string;
  workshopNoteAr?: string;
  workshopNoteEn?: string;
  priceUsd?: number;
  status?: AtelierStatus;
  oudSpecs?: OudSpecs | null;
  heroImagePath?: string;
  sideImagePath?: string;
  whatsappE164?: string;
  rotateToken?: boolean;
};

export async function updateAtelierPresentation(
  id: string,
  input: AtelierUpdateInput
): Promise<AtelierRow | null> {
  const current = await prisma.atelierPresentation.findUnique({ where: { id } });
  if (!current) return null;

  const data: Prisma.AtelierPresentationUpdateInput = {};
  if (input.clientName !== undefined) data.clientName = input.clientName.slice(0, 120);
  if (input.modelNameAr !== undefined) data.modelNameAr = input.modelNameAr.slice(0, 120);
  if (input.modelNameEn !== undefined) data.modelNameEn = input.modelNameEn.slice(0, 120);
  if (input.modelNumber !== undefined) data.modelNumber = input.modelNumber.slice(0, 40);
  if (input.headlineAr !== undefined) data.headlineAr = input.headlineAr.slice(0, 200);
  if (input.headlineEn !== undefined) data.headlineEn = input.headlineEn.slice(0, 200);
  if (input.leadAr !== undefined) data.leadAr = input.leadAr.slice(0, 2000);
  if (input.leadEn !== undefined) data.leadEn = input.leadEn.slice(0, 2000);
  if (input.workshopNoteAr !== undefined)
    data.workshopNoteAr = input.workshopNoteAr.slice(0, 2000);
  if (input.workshopNoteEn !== undefined)
    data.workshopNoteEn = input.workshopNoteEn.slice(0, 2000);
  if (input.priceUsd !== undefined) {
    data.priceUsd = Math.max(0, Math.min(1_000_000, Math.round(input.priceUsd)));
  }
  if (input.status !== undefined) {
    data.status = input.status;
    if (input.status === "live" && !current.publishedAt) {
      data.publishedAt = new Date();
    }
  }
  if (input.oudSpecs !== undefined) {
    data.oudSpecs =
      input.oudSpecs === null
        ? Prisma.DbNull
        : (input.oudSpecs as Prisma.InputJsonValue);
  }
  if (input.heroImagePath !== undefined)
    data.heroImagePath = input.heroImagePath.slice(0, 400);
  if (input.sideImagePath !== undefined)
    data.sideImagePath = input.sideImagePath.slice(0, 400);
  if (input.whatsappE164 !== undefined) {
    data.whatsappE164 = input.whatsappE164.replace(/[^\d]/g, "").slice(0, 20);
  }
  if (input.rotateToken) {
    data.publicToken = newAtelierToken();
  }

  const updated = await prisma.atelierPresentation.update({
    where: { id },
    data,
  });
  return mapRow(updated);
}
