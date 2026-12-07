"use server";

import { revalidatePath } from "next/cache";
import { writeAdminAudit } from "@/lib/auth/admin-audit";
import { storeAtelierImage } from "@/lib/atelier/media";
import {
  getAtelierById,
  updateAtelierPresentation,
  type AtelierStatus,
} from "@/lib/atelier/service";
import { oudSpecsFromFormData } from "@/lib/catalog/oud-specs";
import { requireSupportSession } from "@/lib/staff/roles";

export type AtelierActionResult =
  | { ok: true; pageUrl?: string; token?: string }
  | { ok: false; error: string };

function asStatus(v: FormDataEntryValue | null): AtelierStatus | undefined {
  const s = String(v ?? "").trim();
  if (s === "draft" || s === "live" || s === "archived") return s;
  return undefined;
}

export async function saveAtelierPresentationAction(
  formData: FormData
): Promise<AtelierActionResult> {
  let session;
  try {
    // Tech-support gate — same family as support plan / support console.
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
  const status = asStatus(formData.get("status"));

  const updated = await updateAtelierPresentation(id, {
    clientName: String(formData.get("clientName") ?? ""),
    modelNameAr: String(formData.get("modelNameAr") ?? ""),
    modelNameEn: String(formData.get("modelNameEn") ?? ""),
    modelNumber: String(formData.get("modelNumber") ?? ""),
    headlineAr: String(formData.get("headlineAr") ?? ""),
    headlineEn: String(formData.get("headlineEn") ?? ""),
    leadAr: String(formData.get("leadAr") ?? ""),
    leadEn: String(formData.get("leadEn") ?? ""),
    workshopNoteAr: String(formData.get("workshopNoteAr") ?? ""),
    workshopNoteEn: String(formData.get("workshopNoteEn") ?? ""),
    priceUsd,
    status,
    oudSpecs,
    heroImagePath,
    sideImagePath,
    whatsappE164: String(formData.get("whatsappE164") ?? ""),
    rotateToken,
  });

  if (!updated) return { ok: false, error: "UPDATE_FAILED" };

  await writeAdminAudit({
    adminId: session.sub,
    action: "atelier.update",
    target: updated.id,
    meta: {
      status: updated.status,
      modelNumber: updated.modelNumber,
      rotated: rotateToken,
    },
  });

  revalidatePath("/admin/atelier");
  revalidatePath(`/atelier/${updated.publicToken}`);
  return {
    ok: true,
    pageUrl: updated.pageUrl,
    token: updated.publicToken,
  };
}
