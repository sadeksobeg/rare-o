"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";

import { requireAdminSession } from "@/lib/auth/admin-session";
import { consumeRateLimit } from "@/lib/auth/public-rate-limit";
import { writeAdminAudit } from "@/lib/auth/admin-audit";
import { whatsAppGreetingLinkAsync } from "@/lib/config/contact";
import { prisma } from "@/lib/db/prisma";
import {
  adminCreateReturnFromRetail,
  searchRetailForReturn,
  type AdminRetailMatchView,
} from "@/lib/returns/admin-create";
import {
  assignReturnRequest,
  auditReturnTrackLinkCopy,
  auditReturnTrackWaOpen,
  bulkUpdateReturnRequests,
  overrideReturnDelivery,
  postReturnTemplateReply,
  publishReturnPolicyDraft,
  recordReturnRefund,
  replaceReturnPolicyTiers,
  restoreReturnPolicyPrevious,
  saveReturnPolicyDraft,
  updateProductReturnException,
  updateReturnPolicyConfig,
  updateReturnRequestStatus,
  upsertReturnReplyTemplate,
} from "@/lib/returns/admin-service";
import {
  auditBeforeAfterMeta,
  policyAuditSnapshot,
} from "@/lib/returns/audit-diff";
import {
  RETURN_BASELINE,
  RETURN_BASELINE_VERSION,
  baselineCopy,
  baselineTiers,
  detectBaselineWarnings,
} from "@/lib/returns/baseline";
import type { ReturnPolicyPayload } from "@/lib/returns/control-center";
import { payloadFingerprint } from "@/lib/returns/control-center";
import {
  checkOrderReturnEligibility,
  loadCustomerReturnTrack,
  postCustomerReturnMessage,
  type CustomerMessageView,
  type CustomerTrackView,
  type EligibilityResult,
} from "@/lib/returns/customer-service";
import {
  largeRefundThresholdUsd,
  notifyOpsReturnEvent,
} from "@/lib/returns/notify-ops";
import {
  canDecideOrRefundAmount,
  canEditReturnPolicy,
  supportRefundLimitUsd,
} from "@/lib/returns/permissions";
import { ensureTrackToken } from "@/lib/returns/track-token";
import {
  buildAdminTrackShareMessage,
  buildReturnsWaHandoffMessage,
  returnTrackAbsoluteUrl,
  type ReturnsWaIntent,
} from "@/lib/returns/wa-handoff";
import { getAdminRole } from "@/lib/staff/roles";
import {
  productReturnExceptionSchema,
  returnCustomerMessageSchema,
  returnEligibilityCheckSchema,
  returnPolicyConfigSchema,
  returnPolicyDraftPayloadSchema,
  returnPolicyTierSchema,
  returnReplyTemplateSchema,
  returnRequestStatusSchema,
  returnTrackVerifySchema,
} from "@/lib/validation/schemas";

export type ReturnsActionResult =
  | {
      ok: true;
      reference?: string;
      deepLink?: string | null;
      messageText?: string;
    }
  | { ok: false; error: string };

export type ReturnEligibilityActionResult =
  | Extract<EligibilityResult, { ok: true }>
  | { ok: false; error: string };

export type ReturnTrackActionResult =
  | { ok: true; view: CustomerTrackView }
  | { ok: false; error: string };

export type ReturnCustomerMessageActionResult =
  | { ok: true; message: CustomerMessageView }
  | { ok: false; error: string };

function clientKeyFromHeaders(h: Headers): string {
  return (
    h.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    h.get("x-real-ip")?.trim() ||
    "local"
  );
}

function returnVerifyRateLimit(clientKey: string, phone: string) {
  return consumeRateLimit({
    scope: "return-verify",
    identity: `${clientKey}|${phone.replace(/\D/g, "").slice(-12)}`,
    max: RETURN_BASELINE.verifyMaxAttempts,
    windowMs: RETURN_BASELINE.verifyWindowMinutes * 60 * 1000,
  });
}

function handleAdminSessionError(e: unknown): ReturnsActionResult {
  const msg = e instanceof Error ? e.message : "";
  if (msg === "UNAUTHORIZED" || msg === "FORBIDDEN") return { ok: false, error: msg };
  return { ok: false, error: "GENERIC" };
}

/**
 * Public self-serve create is retired (WA-first Phase 1).
 * Customers hand off via WhatsApp; admins create ReturnRequest in admin UI.
 */
export async function createReturnRequestAction(
  _formData: FormData
): Promise<ReturnsActionResult> {
  void _formData;
  return { ok: false, error: "PUBLIC_DISABLED" };
}

/** Builds wa.me link only — never looks up orders or returns order payloads. */
export async function buildReturnsWaHandoffAction(
  formData: FormData
): Promise<
  | { ok: true; deepLink: string; messageText: string }
  | { ok: false; error: string }
> {
  const h = await headers();
  const clientKey = clientKeyFromHeaders(h);
  const rl = consumeRateLimit({
    scope: "return-wa-handoff",
    identity: clientKey,
    max: 20,
    windowMs: 15 * 60 * 1000,
  });
  if (!rl.allowed) return { ok: false, error: "RATE_LIMIT" };

  const intentRaw = String(formData.get("intent") || "QUESTION");
  const intents: ReturnsWaIntent[] = [
    "DEFECT",
    "NOT_AS_DESCRIBED",
    "CHANGE_OF_MIND",
    "QUESTION",
    "TRACK",
  ];
  const intent = intents.includes(intentRaw as ReturnsWaIntent)
    ? (intentRaw as ReturnsWaIntent)
    : "QUESTION";
  const locale = String(formData.get("locale") || "ar") === "en" ? "en" : "ar";

  const messageText = buildReturnsWaHandoffMessage({
    locale,
    intent,
    orderReference: String(formData.get("orderReference") || "").slice(0, 40),
    customerName: String(formData.get("customerName") || "").slice(0, 120),
    customerPhone: String(formData.get("customerPhone") || "").slice(0, 32),
    productName: String(formData.get("productName") || "").slice(0, 160),
    productSlug: String(formData.get("productSlug") || "").slice(0, 120),
    note: String(formData.get("note") || "").slice(0, 500),
  });

  const deepLink = await whatsAppGreetingLinkAsync(messageText);
  if (!deepLink) return { ok: false, error: "WHATSAPP_UNAVAILABLE" };
  return { ok: true, deepLink, messageText };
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

  await writeAdminAudit({
    adminId: session.sub,
    action: "returns.request.status",
    targetType: "ReturnRequest",
    targetId: parsed.data.id,
    meta: auditBeforeAfterMeta({
      before: result.before,
      after: result.after,
      extra: { reference: result.reference },
    }),
  });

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
  const result = await recordReturnRefund({
    id,
    amount,
    refundedAt,
    note,
    actorAdminId: session.sub,
    actorLabel: session.email || session.sub,
  });
  if (result.ok) {
    await writeAdminAudit({
      adminId: session.sub,
      action: "returns.request.refund",
      targetType: "ReturnRequest",
      targetId: id,
      meta: auditBeforeAfterMeta({
        before: result.before,
        after: result.after,
        extra: { reference: result.reference },
      }),
    });
    if (amount >= largeRefundThresholdUsd()) {
      notifyOpsReturnEvent({
        event: "return_request.refund_recorded",
        reference: result.reference,
        claimKind: result.claimKind,
        status: result.status,
        amountUsd: amount,
      });
    }
  }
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
  await writeAdminAudit({
    adminId: session.sub,
    action: "returns.request.assign",
    targetType: "ReturnRequest",
    targetId: id,
    meta: auditBeforeAfterMeta({
      before: result.before,
      after: result.after,
    }),
  });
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
  const copy = baselineCopy();
  const tiers = baselineTiers().map((t, i) => ({
    id: i === 0 ? "rpt_under_100" : "rpt_100_plus",
    ...t,
  }));
  const payload: ReturnPolicyPayload = {
    enabled: true,
    showOnPdp: true,
    photosEnabled: true,
    maxPhotos: 4,
    inspectSlaDays: 3,
    refundSlaDays: 14,
    slaWarnPercent: 80,
    alertBadgeEnabled: true,
    alertEmailEnabled: false,
    copy,
    tiers,
  };
  await saveReturnPolicyDraft(payload);
  const published = await publishReturnPolicyDraft();
  if (!published.ok) {
    await updateReturnPolicyConfig({ enabled: true, copy, ops: payload });
    await replaceReturnPolicyTiers(tiers);
  }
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

/** Phase B — save Control Center draft (buyer-invisible). */
export async function saveReturnPolicyDraftAction(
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
  const parsed = returnPolicyDraftPayloadSchema.safeParse(data);
  if (!parsed.success) return { ok: false, error: "INVALID" };

  const payload = parsed.data as ReturnPolicyPayload;
  const warnings = detectBaselineWarnings({
    tiers: payload.tiers,
    copy: payload.copy,
    enabled: payload.enabled,
  });
  if (warnings.length && warnReason.trim().length < 3) {
    return { ok: false, error: "BASELINE_WARN_REASON_REQUIRED" };
  }

  await saveReturnPolicyDraft(payload);
  if (warnings.length) {
    await writeAdminAudit({
      adminId: session.sub,
      action: "returns.policy.baseline_warn_ack",
      targetType: "ReturnPolicyConfig",
      targetId: "default",
      meta: { warnings, reason: warnReason.trim(), version: RETURN_BASELINE_VERSION, stage: "draft" },
    });
  }
  await writeAdminAudit({
    adminId: session.sub,
    action: "returns.policy.draft_saved",
    targetType: "ReturnPolicyConfig",
    targetId: "default",
    meta: auditBeforeAfterMeta({
      after: policyAuditSnapshot({
        enabled: payload.enabled,
        showOnPdp: payload.showOnPdp,
        photosEnabled: payload.photosEnabled,
        maxPhotos: payload.maxPhotos,
        responseSlaDays: payload.copy.responseSlaDays,
        inspectSlaDays: payload.inspectSlaDays,
        refundSlaDays: payload.refundSlaDays,
        slaWarnPercent: payload.slaWarnPercent,
        alertBadgeEnabled: payload.alertBadgeEnabled,
        alertEmailEnabled: payload.alertEmailEnabled,
        returnShippingPayer: payload.copy.returnShippingPayer,
        tierCount: payload.tiers.length,
        fingerprint: payloadFingerprint(payload),
      }),
      extra: { stage: "draft" },
    }),
  });
  revalidatePath("/admin/returns/config");
  return { ok: true };
}

/** Phase B — publish draft to storefront; previous live kept for restore. */
export async function publishReturnPolicyDraftAction(): Promise<ReturnsActionResult> {
  let session;
  try {
    session = await requireAdminSession();
  } catch (e) {
    return handleAdminSessionError(e);
  }
  const role = await getAdminRole(session.sub);
  if (!canEditReturnPolicy(role)) return { ok: false, error: "FORBIDDEN" };

  const result = await publishReturnPolicyDraft();
  if (!result.ok) return { ok: false, error: result.error };
  await writeAdminAudit({
    adminId: session.sub,
    action: "returns.policy.published",
    targetType: "ReturnPolicyConfig",
    targetId: "default",
    meta: auditBeforeAfterMeta({
      before: policyAuditSnapshot({
        enabled: result.before.enabled,
        showOnPdp: result.before.showOnPdp,
        photosEnabled: result.before.photosEnabled,
        maxPhotos: result.before.maxPhotos,
        responseSlaDays: result.before.copy.responseSlaDays,
        inspectSlaDays: result.before.inspectSlaDays,
        refundSlaDays: result.before.refundSlaDays,
        slaWarnPercent: result.before.slaWarnPercent,
        alertBadgeEnabled: result.before.alertBadgeEnabled,
        alertEmailEnabled: result.before.alertEmailEnabled,
        returnShippingPayer: result.before.copy.returnShippingPayer,
        tierCount: result.before.tiers.length,
        fingerprint: payloadFingerprint(result.before),
      }),
      after: policyAuditSnapshot({
        enabled: result.after.enabled,
        showOnPdp: result.after.showOnPdp,
        photosEnabled: result.after.photosEnabled,
        maxPhotos: result.after.maxPhotos,
        responseSlaDays: result.after.copy.responseSlaDays,
        inspectSlaDays: result.after.inspectSlaDays,
        refundSlaDays: result.after.refundSlaDays,
        slaWarnPercent: result.after.slaWarnPercent,
        alertBadgeEnabled: result.after.alertBadgeEnabled,
        alertEmailEnabled: result.after.alertEmailEnabled,
        returnShippingPayer: result.after.copy.returnShippingPayer,
        tierCount: result.after.tiers.length,
        fingerprint: payloadFingerprint(result.after),
      }),
    }),
  });
  revalidatePath("/admin/returns/config");
  revalidatePath("/catalog");
  revalidatePath("/returns");
  revalidatePath("/");
  return { ok: true };
}

/** Phase B — restore previous published snapshot into live. */
export async function restoreReturnPolicyPreviousAction(): Promise<ReturnsActionResult> {
  let session;
  try {
    session = await requireAdminSession();
  } catch (e) {
    return handleAdminSessionError(e);
  }
  const role = await getAdminRole(session.sub);
  if (!canEditReturnPolicy(role)) return { ok: false, error: "FORBIDDEN" };

  const result = await restoreReturnPolicyPrevious();
  if (!result.ok) return { ok: false, error: result.error };
  await writeAdminAudit({
    adminId: session.sub,
    action: "returns.policy.restore_previous",
    targetType: "ReturnPolicyConfig",
    targetId: "default",
    meta: auditBeforeAfterMeta({
      before: policyAuditSnapshot({
        enabled: result.before.enabled,
        responseSlaDays: result.before.copy.responseSlaDays,
        alertEmailEnabled: result.before.alertEmailEnabled,
        tierCount: result.before.tiers.length,
        fingerprint: payloadFingerprint(result.before),
      }),
      after: policyAuditSnapshot({
        enabled: result.after.enabled,
        responseSlaDays: result.after.copy.responseSlaDays,
        alertEmailEnabled: result.after.alertEmailEnabled,
        tierCount: result.after.tiers.length,
        fingerprint: payloadFingerprint(result.after),
      }),
    }),
  });
  revalidatePath("/admin/returns/config");
  revalidatePath("/catalog");
  revalidatePath("/returns");
  revalidatePath("/");
  return { ok: true };
}

export async function saveReturnReplyTemplateAction(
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

  const parsed = returnReplyTemplateSchema.safeParse({
    id: formData.get("id") || undefined,
    key: formData.get("key") || undefined,
    labelAr: formData.get("labelAr") || "",
    labelEn: formData.get("labelEn") || "",
    bodyAr: formData.get("bodyAr") || "",
    bodyEn: formData.get("bodyEn") || "",
    sortOrder: formData.get("sortOrder") || undefined,
    active:
      formData.get("active") === "1" ||
      formData.get("active") === "true" ||
      formData.get("active") === "on",
  });
  if (!parsed.success) return { ok: false, error: "INVALID" };

  const result = await upsertReturnReplyTemplate(parsed.data);
  if (!result.ok) return { ok: false, error: result.error };
  await writeAdminAudit({
    adminId: session.sub,
    action: "returns.template.saved",
    targetType: "ReturnReplyTemplate",
    targetId: result.id,
    meta: {},
  });
  revalidatePath("/admin/returns/config");
  return { ok: true };
}

export async function saveProductReturnExceptionAction(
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

  const rawDays = String(formData.get("returnCustomWindowDays") ?? "").trim();
  const parsed = productReturnExceptionSchema.safeParse({
    productId: formData.get("productId"),
    returnsExcluded:
      formData.get("returnsExcluded") === "1" ||
      formData.get("returnsExcluded") === "true" ||
      formData.get("returnsExcluded") === "on",
    returnCustomWindowDays: rawDays === "" ? null : Number(rawDays),
  });
  if (!parsed.success) return { ok: false, error: "INVALID" };

  const result = await updateProductReturnException(parsed.data);
  if (!result.ok) return { ok: false, error: result.error };
  await writeAdminAudit({
    adminId: session.sub,
    action: "returns.product_exception.saved",
    targetType: "Product",
    targetId: parsed.data.productId,
    meta: auditBeforeAfterMeta({
      before: result.before,
      after: result.after,
    }),
  });
  revalidatePath("/admin/returns/config");
  revalidatePath(`/admin/products/${parsed.data.productId}`);
  return { ok: true };
}

/** Public eligibility — fail closed (WA-first). Never returns order payload. */
export async function checkReturnEligibilityAction(
  formData: FormData
): Promise<ReturnEligibilityActionResult> {
  const h = await headers();
  const phone = String(formData.get("customerPhone") || "");
  const rl = returnVerifyRateLimit(clientKeyFromHeaders(h), phone);
  if (!rl.allowed) return { ok: false, error: "RATE_LIMIT" };

  const parsed = returnEligibilityCheckSchema.safeParse({
    orderReference: formData.get("orderReference"),
    customerPhone: formData.get("customerPhone"),
    locale: formData.get("locale") || "ar",
  });
  if (!parsed.success) return { ok: false, error: "INVALID" };

  const result = await checkOrderReturnEligibility(parsed.data);
  if (!result.ok) return { ok: false, error: result.error };
  // Defense in depth: never surface lines even if service regresses.
  return { ok: false, error: "ORDER_VERIFY_FAILED" };
}

/** Public track-by-phone — fail closed (WA-first). Use /returns/t/{token}. */
export async function trackReturnRequestAction(
  formData: FormData
): Promise<ReturnTrackActionResult> {
  const h = await headers();
  const phone = String(formData.get("customerPhone") || "");
  const rl = returnVerifyRateLimit(clientKeyFromHeaders(h), phone);
  if (!rl.allowed) return { ok: false, error: "RATE_LIMIT" };

  const parsed = returnTrackVerifySchema.safeParse({
    returnReference: formData.get("returnReference"),
    customerPhone: formData.get("customerPhone"),
    locale: formData.get("locale") || "ar",
  });
  if (!parsed.success) return { ok: false, error: "INVALID" };

  const result = await loadCustomerReturnTrack(parsed.data);
  if (!result.ok) return { ok: false, error: result.error };
  return { ok: false, error: "ORDER_VERIFY_FAILED" };
}

/** Public customer message-by-phone — fail closed (WA-first). */
export async function postCustomerReturnMessageAction(
  formData: FormData
): Promise<ReturnCustomerMessageActionResult> {
  const h = await headers();
  const phone = String(formData.get("customerPhone") || "");
  const rl = returnVerifyRateLimit(clientKeyFromHeaders(h), phone);
  if (!rl.allowed) return { ok: false, error: "RATE_LIMIT" };

  const parsed = returnCustomerMessageSchema.safeParse({
    returnReference: formData.get("returnReference"),
    customerPhone: formData.get("customerPhone"),
    body: formData.get("body"),
  });
  if (!parsed.success) return { ok: false, error: "INVALID" };

  const result = await postCustomerReturnMessage(parsed.data);
  if (!result.ok) return { ok: false, error: result.error };
  return { ok: false, error: "ORDER_VERIFY_FAILED" };
}

export type AdminRetailSearchResult =
  | { ok: true; view: AdminRetailMatchView }
  | { ok: false; error: string };

export async function searchRetailForReturnAction(
  formData: FormData
): Promise<AdminRetailSearchResult> {
  try {
    await requireAdminSession();
  } catch (e) {
    return handleAdminSessionError(e) as AdminRetailSearchResult;
  }
  const ref = String(formData.get("orderReference") || "");
  const result = await searchRetailForReturn(ref);
  if (!result.ok) return { ok: false, error: result.error };
  return result;
}

export async function adminCreateReturnFromRetailAction(
  formData: FormData
): Promise<
  | { ok: true; id: string; reference: string; trackPath: string }
  | { ok: false; error: string }
> {
  let session;
  try {
    session = await requireAdminSession();
  } catch (e) {
    return handleAdminSessionError(e) as { ok: false; error: string };
  }

  const claimKind = String(formData.get("claimKind") || "DEFECT");
  const allowed = ["CHANGE_OF_MIND", "DEFECT", "NOT_AS_DESCRIBED"] as const;
  if (!allowed.includes(claimKind as (typeof allowed)[number])) {
    return { ok: false, error: "INVALID" };
  }

  const result = await adminCreateReturnFromRetail({
    retailRequestId: String(formData.get("retailRequestId") || ""),
    productId: String(formData.get("productId") || ""),
    claimKind: claimKind as (typeof allowed)[number],
    reason: String(formData.get("reason") || "Admin-created return"),
    detail: String(formData.get("detail") || ""),
    locale: String(formData.get("locale") || "ar") === "en" ? "en" : "ar",
    actorAdminId: session.sub,
    actorLabel: session.email || session.sub,
  });
  if (!result.ok) {
    return {
      ok: false,
      error:
        result.error === "DUPLICATE_OPEN" && result.existingReference
          ? `DUPLICATE_OPEN:${result.existingReference}`
          : result.error,
    };
  }

  await writeAdminAudit({
    adminId: session.sub,
    action: "returns.request.admin_created",
    targetType: "ReturnRequest",
    targetId: result.id,
    meta: { reference: result.reference },
  });
  revalidatePath("/admin/returns");
  revalidatePath(`/admin/returns/${result.id}`);
  return {
    ok: true,
    id: result.id,
    reference: result.reference,
    trackPath: `/returns/t/${result.publicToken}`,
  };
}

export async function ensureReturnTrackTokenAction(
  formData: FormData
): Promise<
  | {
      ok: true;
      token: string;
      trackPath: string;
      trackUrl: string;
      deepLink: string | null;
      messageText: string;
    }
  | { ok: false; error: string }
> {
  let session;
  try {
    session = await requireAdminSession();
  } catch (e) {
    return handleAdminSessionError(e) as { ok: false; error: string };
  }
  const id = String(formData.get("id") || "");
  if (!id) return { ok: false, error: "INVALID" };

  const ensured = await ensureTrackToken(id);
  if (!ensured.ok) return { ok: false, error: ensured.error };

  const row = await prisma.returnRequest.findUnique({
    where: { id },
    select: {
      reference: true,
      customerName: true,
      locale: true,
      customerPhone: true,
    },
  });
  if (!row) return { ok: false, error: "NOT_FOUND" };

  const trackUrl = returnTrackAbsoluteUrl(ensured.token);
  const locale = row.locale === "en" ? "en" : "ar";
  const messageText = buildAdminTrackShareMessage({
    locale,
    returnReference: row.reference,
    trackUrl,
    customerName: row.customerName,
  });
  const deepLink = await whatsAppGreetingLinkAsync(messageText);

  return {
    ok: true,
    token: ensured.token,
    trackPath: `/returns/t/${ensured.token}`,
    trackUrl,
    deepLink,
    messageText,
  };
}

export async function auditReturnTrackLinkCopyAction(
  formData: FormData
): Promise<ReturnsActionResult> {
  let session;
  try {
    session = await requireAdminSession();
  } catch (e) {
    return handleAdminSessionError(e);
  }
  const id = String(formData.get("id") || "");
  const result = await auditReturnTrackLinkCopy({
    id,
    actorAdminId: session.sub,
    actorLabel: session.email || session.sub,
  });
  if (!result.ok) return { ok: false, error: result.error };
  await writeAdminAudit({
    adminId: session.sub,
    action: "returns.track_link.copied",
    targetType: "ReturnRequest",
    targetId: id,
  });
  revalidatePath(`/admin/returns/${id}`);
  return { ok: true };
}

export async function auditReturnTrackWaOpenAction(
  formData: FormData
): Promise<ReturnsActionResult> {
  let session;
  try {
    session = await requireAdminSession();
  } catch (e) {
    return handleAdminSessionError(e);
  }
  const id = String(formData.get("id") || "");
  const result = await auditReturnTrackWaOpen({
    id,
    actorAdminId: session.sub,
    actorLabel: session.email || session.sub,
  });
  if (!result.ok) return { ok: false, error: result.error };
  await writeAdminAudit({
    adminId: session.sub,
    action: "returns.track_link.wa_opened",
    targetType: "ReturnRequest",
    targetId: id,
  });
  revalidatePath(`/admin/returns/${id}`);
  return { ok: true };
}
