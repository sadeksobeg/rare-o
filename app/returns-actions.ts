"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";

import { requireAdminSession } from "@/lib/auth/admin-session";
import { consumeRateLimit } from "@/lib/auth/public-rate-limit";
import { writeAdminAudit } from "@/lib/auth/admin-audit";
import {
  assignReturnRequest,
  bulkUpdateReturnRequests,
  overrideReturnDelivery,
  postReturnTemplateReply,
  recordReturnRefund,
  replaceReturnPolicyTiers,
  updateReturnPolicyConfig,
  updateReturnRequestStatus,
} from "@/lib/returns/admin-service";
import {
  canDecideOrRefundAmount,
  canEditReturnPolicy,
  supportRefundLimitUsd,
} from "@/lib/returns/permissions";
import {
  RETURN_BASELINE_VERSION,
  baselineCopy,
  baselineTiers,
  detectBaselineWarnings,
} from "@/lib/returns/baseline";
import {
  collectReturnPhotoFiles,
  preflightReturnPhotos,
  saveReturnPhotos,
} from "@/lib/returns/media";
import { createReturnRequest } from "@/lib/returns/request-service";
import { prisma } from "@/lib/db/prisma";
import { getAdminRole } from "@/lib/staff/roles";
import {
  returnPolicyConfigSchema,
  returnPolicyTierSchema,
  returnRequestCreateSchema,
  returnRequestStatusSchema,
} from "@/lib/validation/schemas";

export type ReturnsActionResult =
  | {
      ok: true;
      reference?: string;
      deepLink?: string | null;
      messageText?: string;
    }
  | { ok: false; error: string };

function handleAdminSessionError(e: unknown): ReturnsActionResult {
  const msg = e instanceof Error ? e.message : "";
  if (msg === "UNAUTHORIZED" || msg === "FORBIDDEN") return { ok: false, error: msg };
  return { ok: false, error: "GENERIC" };
}

export async function createReturnRequestAction(
  formData: FormData
): Promise<ReturnsActionResult> {
  const h = await headers();
  const clientKey =
    h.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    h.get("x-real-ip")?.trim() ||
    "local";
  const phone = String(formData.get("customerPhone") || "");
  const rl = consumeRateLimit({
    scope: "return-request",
    identity: `${clientKey}|${phone.replace(/\D/g, "").slice(-12)}`,
    max: 5,
    windowMs: 15 * 60 * 1000,
  });
  if (!rl.allowed) {
    return { ok: false, error: "RATE_LIMIT" };
  }

  const photos = collectReturnPhotoFiles(formData);
  const pre = preflightReturnPhotos(photos);
  if (!pre.ok) return { ok: false, error: pre.error };

  const parsed = returnRequestCreateSchema.safeParse({
    productId: formData.get("productId"),
    orderReference: formData.get("orderReference"),
    customerName: formData.get("customerName"),
    customerPhone: formData.get("customerPhone"),
    customerEmail: formData.get("customerEmail") || "",
    claimKind: formData.get("claimKind") || "CHANGE_OF_MIND",
    reason: formData.get("reason"),
    detail: formData.get("detail") || "",
    locale: formData.get("locale") || "ar",
    conditionOk:
      formData.get("conditionOk") === "1" || formData.get("conditionOk") === "true",
    packagingOk:
      formData.get("packagingOk") === "1" || formData.get("packagingOk") === "true",
    accessoriesOk:
      formData.get("accessoriesOk") === "1" ||
      formData.get("accessoriesOk") === "true",
    photoPaths: [],
  });
  if (!parsed.success) return { ok: false, error: "INVALID" };

  const result = await createReturnRequest(parsed.data);
  if (!result.ok) return { ok: false, error: result.error };

  if (photos.length) {
    const saved = await saveReturnPhotos(result.id, photos);
    if (saved.ok && saved.paths.length) {
      await prisma.returnRequest.update({
        where: { id: result.id },
        data: { photoPaths: saved.paths },
      });
    }
  }

  revalidatePath("/admin/returns");
  return {
    ok: true,
    reference: result.reference,
    deepLink: result.deepLink,
    messageText: result.messageText,
  };
}

export async function updateReturnRequestStatusAction(
  formData: FormData
): Promise<ReturnsActionResult> {
  let session;
  try {
    session = await requireAdminSession();
  } catch (e) {
    return handleAdminSessionError(e);
  }
  const parsed = returnRequestStatusSchema.safeParse({
    id: formData.get("id"),
    status: formData.get("status"),
    adminNote: formData.get("adminNote") || "",
  });
  if (!parsed.success) return { ok: false, error: "INVALID" };

  const result = await updateReturnRequestStatus({
    ...parsed.data,
    actorAdminId: session.sub,
    actorLabel: session.email || session.sub,
  });
  if (!result.ok) return { ok: false, error: result.error };

  revalidatePath("/admin/returns");
  revalidatePath(`/admin/returns/${parsed.data.id}`);
  return { ok: true };
}

/** Form-action friendly wrapper (must return void). */
export async function updateReturnRequestStatusFormAction(
  formData: FormData
): Promise<void> {
  await updateReturnRequestStatusAction(formData);
}

export async function overrideReturnDeliveryFormAction(
  formData: FormData
): Promise<void> {
  const session = await requireAdminSession();
  const id = String(formData.get("id") || "");
  const reason = String(formData.get("reason") || "");
  const raw = String(formData.get("deliveredAt") || "");
  const deliveredAt = new Date(raw);
  await overrideReturnDelivery({
    id,
    deliveredAt,
    reason,
    actorAdminId: session.sub,
    actorLabel: session.email || session.sub,
  });
  revalidatePath(`/admin/returns/${id}`);
  revalidatePath("/admin/returns");
}

export async function recordReturnRefundFormAction(
  formData: FormData
): Promise<void> {
  const session = await requireAdminSession();
  const role = await getAdminRole(session.sub);
  const id = String(formData.get("id") || "");
  const amount = Number(formData.get("amount"));
  const raw = String(formData.get("refundedAt") || "");
  const refundedAt = raw ? new Date(raw) : new Date();
  const note = String(formData.get("note") || "");
  if (!canDecideOrRefundAmount(role, amount, supportRefundLimitUsd())) {
    return;
  }
  await recordReturnRefund({
    id,
    amount,
    refundedAt,
    note,
    actorAdminId: session.sub,
    actorLabel: session.email || session.sub,
  });
  revalidatePath(`/admin/returns/${id}`);
  revalidatePath("/admin/returns");
}

export async function assignReturnRequestAction(
  formData: FormData
): Promise<ReturnsActionResult> {
  let session;
  try {
    session = await requireAdminSession();
  } catch (e) {
    return handleAdminSessionError(e);
  }
  const id = String(formData.get("id") || "");
  const assigneeAdminIdRaw = String(formData.get("assigneeAdminId") || "");
  if (!id) return { ok: false, error: "INVALID" };
  let assigneeName = String(formData.get("assigneeName") || "");
  if (assigneeAdminIdRaw && !assigneeName) {
    const admin = await prisma.adminUser.findUnique({
      where: { id: assigneeAdminIdRaw },
      select: { name: true, email: true },
    });
    assigneeName = admin?.name || admin?.email || "";
  }
  const result = await assignReturnRequest({
    id,
    assigneeAdminId: assigneeAdminIdRaw || null,
    assigneeName: assigneeAdminIdRaw ? assigneeName : "",
    actorAdminId: session.sub,
    actorLabel: session.email || session.sub,
  });
  if (!result.ok) return { ok: false, error: result.error };
  revalidatePath("/admin/returns");
  revalidatePath(`/admin/returns/${id}`);
  return { ok: true };
}

export async function bulkReturnRequestsAction(
  formData: FormData
): Promise<ReturnsActionResult> {
  let session;
  try {
    session = await requireAdminSession();
  } catch (e) {
    return handleAdminSessionError(e);
  }
  const idsRaw = String(formData.get("ids") || "");
  const ids = idsRaw
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const status = String(formData.get("status") || "").trim() || undefined;
  const assigneeAdminIdRaw = String(formData.get("assigneeAdminId") || "");
  const touchAssignee = Boolean(assigneeAdminIdRaw);
  const clearAssignee = assigneeAdminIdRaw === "__clear__";
  let assigneeName = "";
  if (touchAssignee && !clearAssignee) {
    const admin = await prisma.adminUser.findUnique({
      where: { id: assigneeAdminIdRaw },
      select: { name: true, email: true },
    });
    assigneeName = admin?.name || admin?.email || "";
  }
  const result = await bulkUpdateReturnRequests({
    ids,
    status,
    assigneeAdminId: touchAssignee
      ? clearAssignee
        ? null
        : assigneeAdminIdRaw
      : undefined,
    assigneeName: touchAssignee ? (clearAssignee ? "" : assigneeName) : undefined,
    actorAdminId: session.sub,
    actorLabel: session.email || session.sub,
  });
  if (!result.ok) return { ok: false, error: result.error };
  revalidatePath("/admin/returns");
  return { ok: true };
}

export async function postReturnTemplateReplyAction(
  formData: FormData
): Promise<ReturnsActionResult> {
  let session;
  try {
    session = await requireAdminSession();
  } catch (e) {
    return handleAdminSessionError(e);
  }
  const id = String(formData.get("id") || "");
  const templateId = String(formData.get("templateId") || "");
  const locale = String(formData.get("locale") || "ar") === "en" ? "en" : "ar";
  const result = await postReturnTemplateReply({
    id,
    templateId,
    locale,
    actorAdminId: session.sub,
    actorLabel: session.email || session.sub,
  });
  if (!result.ok) return { ok: false, error: result.error };
  revalidatePath(`/admin/returns/${id}`);
  return { ok: true };
}

export async function postReturnTemplateReplyFormAction(
  formData: FormData
): Promise<void> {
  await postReturnTemplateReplyAction(formData);
}

export async function assignReturnRequestFormAction(
  formData: FormData
): Promise<void> {
  await assignReturnRequestAction(formData);
}

export async function saveReturnPolicyConfigAction(
  formData: FormData
): Promise<ReturnsActionResult> {
  let session;
  try {
    session = await requireAdminSession();
  } catch (e) {
    return handleAdminSessionError(e);
  }
  const role = await getAdminRole(session.sub);
  if (!canEditReturnPolicy(role)) return { ok: false, error: "FORBIDDEN" };
  const parsed = returnPolicyConfigSchema.safeParse({
    enabled: formData.get("enabled") === "1" || formData.get("enabled") === "true",
    introAr: formData.get("introAr") || "",
    introEn: formData.get("introEn") || "",
    defectCoverAr: formData.get("defectCoverAr") || "",
    defectCoverEn: formData.get("defectCoverEn") || "",
    changeOfMindAr: formData.get("changeOfMindAr") || "",
    changeOfMindEn: formData.get("changeOfMindEn") || "",
    remedyAr: formData.get("remedyAr") || "",
    remedyEn: formData.get("remedyEn") || "",
    misuseAr: formData.get("misuseAr") || "",
    misuseEn: formData.get("misuseEn") || "",
    expertAr: formData.get("expertAr") || "",
    expertEn: formData.get("expertEn") || "",
    forceMajeureAr: formData.get("forceMajeureAr") || "",
    forceMajeureEn: formData.get("forceMajeureEn") || "",
    conditionAr: formData.get("conditionAr") || "",
    conditionEn: formData.get("conditionEn") || "",
    packagingAr: formData.get("packagingAr") || "",
    packagingEn: formData.get("packagingEn") || "",
    accessoriesAr: formData.get("accessoriesAr") || "",
    accessoriesEn: formData.get("accessoriesEn") || "",
    returnShippingPayer: formData.get("returnShippingPayer") || "customer",
    returnShippingAr: formData.get("returnShippingAr") || "",
    returnShippingEn: formData.get("returnShippingEn") || "",
    responseSlaDays: Number(formData.get("responseSlaDays") || 3),
    responseSlaAr: formData.get("responseSlaAr") || "",
    responseSlaEn: formData.get("responseSlaEn") || "",
    noteAr: formData.get("noteAr") || "",
    noteEn: formData.get("noteEn") || "",
  });
  if (!parsed.success) return { ok: false, error: "INVALID" };

  const { enabled, ...copy } = parsed.data;
  const warnReason = String(formData.get("baselineWarnReason") || "").trim();
  const warnings = detectBaselineWarnings({
    tiers: [],
    copy,
    enabled,
  });
  if (warnings.length && warnReason.length < 3) {
    return { ok: false, error: "BASELINE_WARN_REASON_REQUIRED" };
  }
  await updateReturnPolicyConfig({ enabled, copy });
  if (warnings.length) {
    await writeAdminAudit({
      adminId: session.sub,
      action: "returns.policy.baseline_warn_ack",
      targetType: "ReturnPolicyConfig",
      targetId: "default",
      meta: { warnings, reason: warnReason, version: RETURN_BASELINE_VERSION },
    });
  }
  await writeAdminAudit({
    adminId: session.sub,
    action: "returns.policy.config_saved",
    targetType: "ReturnPolicyConfig",
    targetId: "default",
    meta: { enabled },
  });
  revalidatePath("/admin/returns/config");
  revalidatePath("/catalog");
  revalidatePath("/");
  return { ok: true };
}

export async function saveReturnPolicyTiersAction(
  rawJson: string,
  warnReason = ""
): Promise<ReturnsActionResult> {
  let session;
  try {
    session = await requireAdminSession();
  } catch (e) {
    return handleAdminSessionError(e);
  }
  const role = await getAdminRole(session.sub);
  if (!canEditReturnPolicy(role)) return { ok: false, error: "FORBIDDEN" };
  let data: unknown;
  try {
    data = JSON.parse(rawJson);
  } catch {
    return { ok: false, error: "INVALID" };
  }
  const parsed = returnPolicyTierSchema.safeParse(data);
  if (!parsed.success) return { ok: false, error: "INVALID" };

  const warnings = detectBaselineWarnings({
    tiers: parsed.data,
    copy: {
      returnShippingAr: "أصلية",
      returnShippingEn: "original",
      defectCoverAr: "تالف 7",
      defectCoverEn: "damaged 7",
    },
    enabled: true,
  });
  if (warnings.some((w) => w.startsWith("COM_WINDOW_BELOW_14")) && warnReason.trim().length < 3) {
    return { ok: false, error: "BASELINE_WARN_REASON_REQUIRED" };
  }
  await replaceReturnPolicyTiers(parsed.data);
  if (warnings.some((w) => w.startsWith("COM_WINDOW_BELOW_14"))) {
    await writeAdminAudit({
      adminId: session.sub,
      action: "returns.policy.baseline_warn_ack",
      targetType: "ReturnPolicyTier",
      targetId: "all",
      meta: { warnings, reason: warnReason.trim(), version: RETURN_BASELINE_VERSION },
    });
  }
  await writeAdminAudit({
    adminId: session.sub,
    action: "returns.policy.tiers_saved",
    targetType: "ReturnPolicyTier",
    targetId: "all",
    meta: { count: parsed.data.length },
  });
  revalidatePath("/admin/returns/config");
  revalidatePath("/catalog");
  revalidatePath("/");
  return { ok: true };
}

/** Owner-only restore of seed baseline v1.0 into live config + tiers. */
export async function restoreReturnPolicyBaselineAction(): Promise<ReturnsActionResult> {
  let session;
  try {
    session = await requireAdminSession();
  } catch (e) {
    return handleAdminSessionError(e);
  }
  const role = await getAdminRole(session.sub);
  if (!canEditReturnPolicy(role)) return { ok: false, error: "FORBIDDEN" };
  await updateReturnPolicyConfig({ enabled: true, copy: baselineCopy() });
  await replaceReturnPolicyTiers(
    baselineTiers().map((t, i) => ({
      id: i === 0 ? "rpt_under_100" : "rpt_100_plus",
      ...t,
    }))
  );
  await writeAdminAudit({
    adminId: session.sub,
    action: "returns.policy.restore_baseline",
    targetType: "ReturnPolicyConfig",
    targetId: "default",
    meta: { version: RETURN_BASELINE_VERSION },
  });
  revalidatePath("/admin/returns/config");
  revalidatePath("/catalog");
  revalidatePath("/returns");
  revalidatePath("/");
  return { ok: true };
}
