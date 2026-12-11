"use server";

import { revalidatePath } from "next/cache";
import { writeAdminAudit } from "@/lib/auth/admin-audit";
import { storeAtelierImage } from "@/lib/atelier/media";
import {
  acceptAtelierSpecs,
  cloneAtelierPresentation,
  createAtelierPresentation,
  getAtelierById,
  missingLiveRequirements,
  pickAtelierTheme,
  resetAtelierClientAcceptance,
  updateAtelierPresentation,
  type AtelierStatus,
} from "@/lib/atelier/service";
import type { AtelierJourneyStage, AtelierLocaleLine } from "@/lib/atelier/types";
import { JOURNEY_STAGE_IDS, parseJourney, parseRequestedItems } from "@/lib/atelier/types";
import { oudSpecsFromFormData } from "@/lib/catalog/oud-specs";
import { requireSupportSession } from "@/lib/staff/roles";

export type AtelierActionResult =
  | { ok: true; pageUrl?: string; token?: string; id?: string }
  | { ok: false; error: string };

function asStatus(v: FormDataEntryValue | null): AtelierStatus | undefined {
  const s = String(v ?? "").trim();
  if (s === "draft" || s === "live" || s === "archived") return s;
  return undefined;
}

function parseDateInput(v: FormDataEntryValue | null): Date | null | undefined {
  if (v === null) return undefined;
  const s = String(v).trim();
  if (!s) return null;
  const d = new Date(s);
  if (Number.isNaN(d.getTime())) return undefined;
  return d;
}

function requestedFromForm(formData: FormData): AtelierLocaleLine[] | undefined {
  const raw = String(formData.get("requestedItemsJson") ?? "");
  if (!raw.trim()) return undefined;
  return parseRequestedItems(raw);
}

function journeyFromForm(formData: FormData): AtelierJourneyStage[] | undefined {
  const stages: AtelierJourneyStage[] = [];
  let any = false;
  for (const id of JOURNEY_STAGE_IDS) {
    const titleAr = String(formData.get(`journey_${id}_titleAr`) ?? "");
    const titleEn = String(formData.get(`journey_${id}_titleEn`) ?? "");
    const noteAr = String(formData.get(`journey_${id}_noteAr`) ?? "");
    const noteEn = String(formData.get(`journey_${id}_noteEn`) ?? "");
    const etaAt = String(formData.get(`journey_${id}_etaAt`) ?? "").trim() || null;
    const statusRaw = String(formData.get(`journey_${id}_status`) ?? "upcoming");
    if (titleAr || titleEn || noteAr || noteEn || etaAt || formData.has(`journey_${id}_status`)) {
      any = true;
    }
    const status =
      statusRaw === "active" || statusRaw === "done" ? statusRaw : "upcoming";
    stages.push({ id, titleAr, titleEn, noteAr, noteEn, etaAt, status });
  }
  if (!any) {
    const raw = String(formData.get("journeyJson") ?? "");
    if (raw.trim()) return parseJourney(raw);
    return undefined;
  }
  return stages;
}

function partNotesFromForm(formData: FormData): Record<string, { soundAr?: string; soundEn?: string }> | undefined {
  const ids = ["face", "bowl", "neck", "head", "strings", "bridge"] as const;
  const out: Record<string, { soundAr?: string; soundEn?: string }> = {};
  let any = false;
  for (const id of ids) {
    const soundAr = String(formData.get(`part_${id}_soundAr`) ?? "");
    const soundEn = String(formData.get(`part_${id}_soundEn`) ?? "");
    if (soundAr || soundEn) any = true;
    out[id] = { soundAr, soundEn };
  }
  return any ? out : undefined;
}

export async function saveAtelierPresentationAction(
  formData: FormData
): Promise<AtelierActionResult> {
  let session;
  try {
    session = await requireSupportSession();
  } catch {
    return { ok: false, error: "FORBIDDEN_SUPPORT_ONLY" };
  }

  const id = String(formData.get("id") ?? "").trim();
  if (!id) return { ok: false, error: "MISSING_ID" };

  const current = await getAtelierById(id);
  if (!current) return { ok: false, error: "NOT_FOUND" };

  let heroImagePath = current.heroImagePath;
  let sideImagePath = current.sideImagePath;

  const heroFile = formData.get("heroImage");
  if (heroFile instanceof File && heroFile.size > 0) {
    const stored = await storeAtelierImage(heroFile, "hero");
    if (!stored.ok) return { ok: false, error: `HERO_${stored.error}` };
    heroImagePath = stored.path;
  }

  const sideFile = formData.get("sideImage");
  if (sideFile instanceof File && sideFile.size > 0) {
    const stored = await storeAtelierImage(sideFile, "side");
    if (!stored.ok) return { ok: false, error: `SIDE_${stored.error}` };
    sideImagePath = stored.path;
  }

  const priceRaw = String(formData.get("priceUsd") ?? "").trim();
  const priceUsd = priceRaw === "" ? undefined : Number(priceRaw);
  if (priceUsd !== undefined && (!Number.isFinite(priceUsd) || priceUsd < 0)) {
    return { ok: false, error: "PRICE_INVALID" };
  }

  const oudSpecs = oudSpecsFromFormData(formData);
  const rotateToken = String(formData.get("rotateToken") ?? "") === "1";
  const revoke = String(formData.get("revoke") ?? "") === "1";
  const status = asStatus(formData.get("status"));
  const approvedAt = parseDateInput(formData.get("approvedAt"));
  const deliveryEtaAt = parseDateInput(formData.get("deliveryEtaAt"));
  const linkExpiresAt = parseDateInput(formData.get("linkExpiresAt"));
  if (approvedAt === undefined && String(formData.get("approvedAt") ?? "").trim()) {
    return { ok: false, error: "APPROVED_AT_INVALID" };
  }
  if (deliveryEtaAt === undefined && String(formData.get("deliveryEtaAt") ?? "").trim()) {
    return { ok: false, error: "DELIVERY_ETA_INVALID" };
  }

  const result = await updateAtelierPresentation(id, {
    clientTitleAr: String(formData.get("clientTitleAr") ?? ""),
    clientTitleEn: String(formData.get("clientTitleEn") ?? ""),
    clientNameAr: String(formData.get("clientNameAr") ?? formData.get("clientName") ?? ""),
    clientNameEn: String(formData.get("clientNameEn") ?? ""),
    orderReference: String(formData.get("orderReference") ?? ""),
    approvedAt: approvedAt === undefined ? undefined : approvedAt,
    deliveryEtaAt: deliveryEtaAt === undefined ? undefined : deliveryEtaAt,
    craftsmanNameAr: String(formData.get("craftsmanNameAr") ?? ""),
    craftsmanNameEn: String(formData.get("craftsmanNameEn") ?? ""),
    modelNameAr: String(formData.get("modelNameAr") ?? ""),
    modelNameEn: String(formData.get("modelNameEn") ?? ""),
    modelNumber: String(formData.get("modelNumber") ?? ""),
    workshopNoteAr: String(formData.get("workshopNoteAr") ?? ""),
    workshopNoteEn: String(formData.get("workshopNoteEn") ?? ""),
    requestedItems: requestedFromForm(formData),
    journey: journeyFromForm(formData),
    partNotes: partNotesFromForm(formData),
    agreementAr: String(formData.get("agreementAr") ?? ""),
    agreementEn: String(formData.get("agreementEn") ?? ""),
    paymentTermsAr: String(formData.get("paymentTermsAr") ?? ""),
    paymentTermsEn: String(formData.get("paymentTermsEn") ?? ""),
    deliveryTermsAr: String(formData.get("deliveryTermsAr") ?? ""),
    deliveryTermsEn: String(formData.get("deliveryTermsEn") ?? ""),
    sealTextAr: String(formData.get("sealTextAr") ?? ""),
    sealTextEn: String(formData.get("sealTextEn") ?? ""),
    thanksAr: String(formData.get("thanksAr") ?? ""),
    thanksEn: String(formData.get("thanksEn") ?? ""),
    priceUsd,
    status,
    oudSpecs,
    faceWoodPending: String(formData.get("faceWoodPending") ?? "") === "1",
    returnsExcluded: String(formData.get("returnsExcluded") ?? "") === "1",
    heroImagePath,
    sideImagePath,
    whatsappE164: String(formData.get("whatsappE164") ?? ""),
    linkExpiresAt: linkExpiresAt === undefined ? undefined : linkExpiresAt,
    rotateToken,
    revoke,
  });

  if (!result.row) return { ok: false, error: result.error || "UPDATE_FAILED" };
  const updated = result.row;

  await writeAdminAudit({
    adminId: session.sub,
    action: "atelier.update",
    target: updated.id,
    meta: {
      status: updated.status,
      modelNumber: updated.modelNumber,
      rotated: rotateToken,
      revoked: revoke,
      specsVersion: updated.specsVersion,
    },
  });

  revalidatePath("/admin/atelier");
  revalidatePath(`/atelier/${updated.publicToken}`);
  return {
    ok: true,
    pageUrl: updated.pageUrl,
    token: updated.publicToken,
    id: updated.id,
  };
}

export async function cloneAtelierPresentationAction(
  id: string
): Promise<AtelierActionResult> {
  let session;
  try {
    session = await requireSupportSession();
  } catch {
    return { ok: false, error: "FORBIDDEN_SUPPORT_ONLY" };
  }
  const row = await cloneAtelierPresentation(id);
  if (!row) return { ok: false, error: "CLONE_FAILED" };
  await writeAdminAudit({
    adminId: session.sub,
    action: "atelier.clone",
    target: row.id,
    meta: { from: id },
  });
  revalidatePath("/admin/atelier");
  return { ok: true, pageUrl: row.pageUrl, token: row.publicToken, id: row.id };
}

export async function publishAtelierPresentationAction(
  id: string
): Promise<AtelierActionResult> {
  let session;
  try {
    session = await requireSupportSession();
  } catch {
    return { ok: false, error: "FORBIDDEN_SUPPORT_ONLY" };
  }

  const current = await getAtelierById(id);
  if (!current) return { ok: false, error: "NOT_FOUND" };

  const miss = missingLiveRequirements(current);
  if (miss.length) {
    return { ok: false, error: `LIVE_MISSING:${miss.join(",")}` };
  }

  const result = await updateAtelierPresentation(id, { status: "live" });
  if (!result.row) {
    if (result.error?.startsWith("LIVE_MISSING:")) {
      return { ok: false, error: result.error };
    }
    if (result.error === "REVOKED") {
      return { ok: false, error: "REVOKED_ROTATE_REQUIRED" };
    }
    return { ok: false, error: result.error || "PUBLISH_FAILED" };
  }

  await writeAdminAudit({
    adminId: session.sub,
    action: "atelier.publish",
    target: id,
    meta: { status: "live" },
  });
  revalidatePath("/admin/atelier");
  revalidatePath(`/atelier/${result.row.publicToken}`);
  return {
    ok: true,
    pageUrl: result.row.pageUrl,
    token: result.row.publicToken,
  };
}

export async function unlockAtelierPresentationAction(
  id: string
): Promise<AtelierActionResult> {
  let session;
  try {
    session = await requireSupportSession();
  } catch {
    return { ok: false, error: "FORBIDDEN_SUPPORT_ONLY" };
  }

  const result = await updateAtelierPresentation(id, { unlock: true });
  if (!result.row) return { ok: false, error: result.error || "UNLOCK_FAILED" };

  await writeAdminAudit({
    adminId: session.sub,
    action: "atelier.unlock",
    target: id,
    meta: { status: "draft" },
  });
  revalidatePath("/admin/atelier");
  revalidatePath(`/atelier/${result.row.publicToken}`);
  return {
    ok: true,
    pageUrl: result.row.pageUrl,
    token: result.row.publicToken,
  };
}

export async function revokeAtelierPresentationAction(
  id: string
): Promise<AtelierActionResult> {
  let session;
  try {
    session = await requireSupportSession();
  } catch {
    return { ok: false, error: "FORBIDDEN_SUPPORT_ONLY" };
  }
  const result = await updateAtelierPresentation(id, {
    revoke: true,
    status: "archived",
  });
  if (!result.row) return { ok: false, error: result.error || "REVOKE_FAILED" };
  await writeAdminAudit({
    adminId: session.sub,
    action: "atelier.revoke",
    target: id,
    meta: {},
  });
  revalidatePath("/admin/atelier");
  revalidatePath(`/atelier/${result.row.publicToken}`);
  return { ok: true, pageUrl: result.row.pageUrl, token: result.row.publicToken };
}

export async function acceptAtelierSpecsAction(
  token: string,
  name?: string
): Promise<{ ok: true } | { ok: false; error: string }> {
  const res = await acceptAtelierSpecs({ token, name });
  if (!res.ok) return res;
  revalidatePath(`/atelier/${token}`);
  return { ok: true };
}

export async function resetAtelierClientAcceptanceAction(
  id: string
): Promise<AtelierActionResult> {
  let session;
  try {
    session = await requireSupportSession();
  } catch {
    return { ok: false, error: "FORBIDDEN_SUPPORT_ONLY" };
  }

  const result = await resetAtelierClientAcceptance(id);
  if (!result.row) return { ok: false, error: result.error || "RESET_FAILED" };

  await writeAdminAudit({
    adminId: session.sub,
    action: "atelier.reset_client_acceptance",
    target: id,
    meta: { specsVersion: result.row.specsVersion },
  });
  revalidatePath("/admin/atelier");
  revalidatePath(`/atelier/${result.row.publicToken}`);
  return {
    ok: true,
    pageUrl: result.row.pageUrl,
    token: result.row.publicToken,
  };
}

/** Create a new client page (draft) from the workshop template. */
export async function createAtelierPageAction(
  label: string
): Promise<AtelierActionResult> {
  let session;
  try {
    session = await requireSupportSession();
  } catch {
    return { ok: false, error: "FORBIDDEN_SUPPORT_ONLY" };
  }
  const clean = String(label ?? "").trim().slice(0, 80);
  const row = await createAtelierPresentation(clean);
  if (!row) return { ok: false, error: "CREATE_FAILED" };
  await writeAdminAudit({
    adminId: session.sub,
    action: "atelier.create",
    target: row.id,
    meta: { label: clean },
  });
  revalidatePath("/admin/atelier");
  return { ok: true, pageUrl: row.pageUrl, token: row.publicToken, id: row.id };
}

/** Internal name and client-page look — never touches the link or content. */
export async function saveAtelierPageMetaAction(
  id: string,
  input: { label: string; themeKey: string }
): Promise<AtelierActionResult> {
  let session;
  try {
    session = await requireSupportSession();
  } catch {
    return { ok: false, error: "FORBIDDEN_SUPPORT_ONLY" };
  }
  const themeKey = pickAtelierTheme(input.themeKey);
  const result = await updateAtelierPresentation(id, {
    label: String(input.label ?? ""),
    themeKey,
  });
  if (!result.row) return { ok: false, error: result.error || "UPDATE_FAILED" };
  await writeAdminAudit({
    adminId: session.sub,
    action: "atelier.meta",
    target: id,
    meta: { themeKey },
  });
  revalidatePath("/admin/atelier");
  revalidatePath(`/admin/atelier/${id}`);
  revalidatePath(`/atelier/${result.row.publicToken}`);
  return { ok: true, pageUrl: result.row.pageUrl, token: result.row.publicToken, id };
}
