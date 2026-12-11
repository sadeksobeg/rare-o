"use server";

import { auditAdmin } from "@/lib/auth/admin-audit";

import { isSupportViewer, SUPPORT_READ_ONLY } from "@/lib/staff/roles";
import { applyPhoneVisibility, stripPairingSecrets, viewerSeesFullPhones } from "@/lib/whatsapp/messaging/phone-visibility";

import { revalidatePath } from "next/cache";
import { randomUUID } from "node:crypto";

import type { ActionResult } from "@/app/actions";
import {
  handleAdminSessionError,
  requireAdminSession,
} from "@/lib/auth/admin-session";
import {
  addInboxNote,
  addInboxTag,
  getInboxConversation,
  getInboxHealthView,
  listInboxConversations,
  markConversationRead,
  removeInboxTag,
} from "@/lib/whatsapp/messaging/inbox";
import {
  enqueueOutboundMedia,
  enqueueOutboundText,
} from "@/lib/whatsapp/messaging/service";
import { conversationReach } from "@/lib/trader/contact";
import { sendAdminPlatformMessage } from "@/lib/whatsapp/messaging/trader-channel";
import {
  isPlatformOnlyChatId,
  isWhatsAppLive,
  parseReplyChannel,
  resolveReplyRoute,
} from "@/lib/whatsapp/messaging/reply-route";
import { previewManualTraderLink } from "@/lib/whatsapp/messaging/trader-unify";
import {
  applyFakeLogout,
  applyFakePairing,
  applyFakeReconnect,
  normalizePairingPhone,
  setLinkCommand,
} from "@/lib/whatsapp/messaging/pairing";
import { isFakeWhatsAppAdapter } from "@/lib/whatsapp/types";
import { MAX_OUTBOUND_TEXT_LENGTH } from "@/lib/whatsapp/messaging/constants";
import {
  clearConversationBusinessLink,
  getBusinessContextForConversation,
  linkConversationToBusinessRecord,
  setConversationCrmParty,
  suggestCrmPartiesForConversation,
} from "@/lib/whatsapp/messaging/linking";
import {
  maxBytesForMediaKind,
  mediaKindFromMime,
  normalizeOutboundMime,
  WHATSAPP_MAX_MEDIA_BYTES,
  WHATSAPP_OUTBOUND_MIME,
} from "@/lib/whatsapp/media-shared";
import { prisma } from "@/lib/db/prisma";
import { containsCI } from "@/lib/db/search";
import {
  hideMessageForMe,
  markConversationUnread,
  revealConversationPhone,
  setConversationArchived,
  setConversationBlocked,
  setConversationMuted,
} from "@/lib/whatsapp/messaging/desk-actions";
import {
  deleteQuickReplyTemplate,
  ensureDefaultQuickReplies,
  fillQuickReplyVariables,
  listQuickReplyTemplates,
  upsertQuickReplyTemplate,
} from "@/lib/whatsapp/messaging/quick-replies";
import {
  getComposerDraft,
  saveComposerDraft,
} from "@/lib/whatsapp/messaging/drafts";

/**
 * Admin WhatsApp actions — authorize every call server-side.
 * Never imports Baileys adapter. Outbound only enqueues pending rows.
 */

export async function adminListInboxConversationsAction(): Promise<
  ActionResult & { data?: Awaited<ReturnType<typeof listInboxConversations>> }
> {
  try {
    await requireAdminSession();
  } catch (e) {
    return handleAdminSessionError(e, "UNAUTHORIZED");
  }
  const full = await viewerSeesFullPhones();
  const data = (await listInboxConversations()).map((r) => applyPhoneVisibility(r, full));
  return { ok: true, data };
}

export async function adminGetInboxConversationAction(
  conversationId: string
): Promise<
  ActionResult & {
    data?: NonNullable<Awaited<ReturnType<typeof getInboxConversation>>>;
  }
> {
  try {
    await requireAdminSession();
  } catch (e) {
    return handleAdminSessionError(e, "UNAUTHORIZED");
  }
  const raw = await getInboxConversation(conversationId);
  if (!raw) return { ok: false, error: "NOT_FOUND" };
  const data = applyPhoneVisibility(raw, await viewerSeesFullPhones());
  return { ok: true, data };
}

export async function adminGetInboxHealthAction(): Promise<
  ActionResult & { data?: Awaited<ReturnType<typeof getInboxHealthView>> }
> {
  try {
    await requireAdminSession();
  } catch (e) {
    return handleAdminSessionError(e, "UNAUTHORIZED");
  }
  const data = stripPairingSecrets(await getInboxHealthView(), await viewerSeesFullPhones());
  return { ok: true, data };
}

export async function adminMarkInboxConversationReadAction(
  conversationId: string
): Promise<ActionResult> {
  let viewer;
  try {
    viewer = await requireAdminSession();
  } catch (e) {
    return handleAdminSessionError(e, "UNAUTHORIZED");
  }
  if (await isSupportViewer(viewer.sub)) return { ok: false, error: SUPPORT_READ_ONLY };
  const ok = await markConversationRead(conversationId);
  if (!ok) return { ok: false, error: "NOT_FOUND" };
  revalidatePath("/admin/inbox");
  revalidatePath(`/admin/inbox/${conversationId}`);
  return { ok: true };
}

/**
 * Enqueue outbound text for a conversation.
 * clientRequestId may be supplied by the client for retry idempotency;
 * otherwise a server UUID is generated.
 */
export async function adminSendWhatsAppTextAction(
  formData: FormData
): Promise<
  ActionResult & {
    data?: {
      messageId: string;
      conversationId: string;
      status: string;
      duplicate: boolean;
      channel: "whatsapp" | "platform";
      platformFallback: boolean;
    };
  }
> {
  let session;
  try {
    session = await requireAdminSession();
  } catch (e) {
    return handleAdminSessionError(e, "UNAUTHORIZED");
  }
  if (await isSupportViewer(session.sub)) return { ok: false, error: SUPPORT_READ_ONLY };

  const conversationId = String(formData.get("conversationId") || "").trim();
  const text = String(formData.get("text") || "");
  const clientRequestId =
    String(formData.get("clientRequestId") || "").trim() || randomUUID();

  if (!conversationId) {
    return { ok: false, error: "INVALID_INPUT" };
  }
  if (!text.trim()) {
    return { ok: false, error: "EMPTY_TEXT" };
  }
  if (text.trim().length > MAX_OUTBOUND_TEXT_LENGTH) {
    return { ok: false, error: "TEXT_TOO_LONG" };
  }

  const conversation = await prisma.whatsAppConversation.findUnique({
    where: { id: conversationId },
    select: {
      id: true,
      waChatId: true,
      trader: { select: { id: true, status: true } },
    },
  });
  if (!conversation) {
    return { ok: false, error: "NOT_FOUND" };
  }

  const replyToMessageId =
    String(formData.get("replyToMessageId") || "").trim() || null;

  // Route once, server-side, with the same resolver the composer shows the
  // admin — a reply only falls back to the platform when a trader account
  // exists to read it, and is refused (not silently parked) otherwise.
  const hasPlatformAccount = conversation.trader?.status === "active";
  const route = resolveReplyRoute({
    whatsappLive: isWhatsAppLive(await getInboxHealthView()),
    hasPlatformAccount,
    platformOnly: isPlatformOnlyChatId(conversation.waChatId),
    requested: parseReplyChannel(formData.get("channel")),
    preferred: (await conversationReach(conversation.id)).preferred,
  });

  const sendViaPlatform = async () => {
    const platformResult = await sendAdminPlatformMessage({
      conversationId: conversation.id,
      adminId: session.sub,
      text,
      clientRequestId,
    });
    if (!platformResult.ok) {
      return { ok: false as const, error: platformResult.error };
    }
    revalidatePath("/admin/inbox");
    revalidatePath(`/admin/inbox/${conversationId}`);
    await auditAdmin("whatsapp.send_text", { conversationId: formData.get("conversationId") });
    return {
      ok: true as const,
      data: {
        messageId: platformResult.messageId,
        conversationId: platformResult.conversationId,
        status: "sent",
        duplicate: false,
        channel: "platform" as const,
        platformFallback: true,
      },
    };
  };

  if (route.channel === "none") {
    return { ok: false, error: "NO_DELIVERY_CHANNEL" };
  }
  if (route.channel === "platform") {
    return sendViaPlatform();
  }

  const result = await enqueueOutboundText({
    waChatId: conversation.waChatId,
    text,
    clientRequestId,
    adminId: session.sub,
    // W1: never invent a cold conversation from the admin composer
    allowCreateConversation: false,
    replyToMessageId,
  });

  if (!result.ok) {
    if (result.code === "OUTBOUND_DISABLED") {
      // Lost the race with a kill switch flipped after routing.
      return hasPlatformAccount
        ? sendViaPlatform()
        : { ok: false, error: "NO_DELIVERY_CHANNEL" };
    }
    if (
      result.code === "RATE_LIMITED" ||
      result.code === "SAFETY_CIRCUIT" ||
      result.code === "RECONNECT_COOLDOWN"
    ) {
      return { ok: false, error: "RATE_LIMITED" };
    }
    return { ok: false, error: result.error };
  }

  revalidatePath("/admin/inbox");
  revalidatePath(`/admin/inbox/${conversationId}`);

  await auditAdmin("whatsapp.send_text", { conversationId: formData.get("conversationId") });

  return {
    ok: true,
    data: {
      messageId: result.messageId,
      conversationId: result.conversationId,
      status: result.status,
      duplicate: result.duplicate,
      channel: "whatsapp",
      platformFallback: false,
    },
  };
}

/** Enqueue outbound image/video/audio/document from admin composer. */
export async function adminSendWhatsAppMediaAction(
  formData: FormData
): Promise<
  ActionResult & {
    data?: {
      messageId: string;
      conversationId: string;
      status: string;
      duplicate: boolean;
    };
  }
> {
  let session;
  try {
    session = await requireAdminSession();
  } catch (e) {
    return handleAdminSessionError(e, "UNAUTHORIZED");
  }
  if (await isSupportViewer(session.sub)) return { ok: false, error: SUPPORT_READ_ONLY };

  const conversationId = String(formData.get("conversationId") || "").trim();
  const clientRequestId =
    String(formData.get("clientRequestId") || "").trim() || randomUUID();
  const caption = String(formData.get("caption") || "").trim() || null;
  const file = formData.get("file");

  if (!conversationId) return { ok: false, error: "INVALID_INPUT" };
  if (!(file instanceof File) || file.size <= 0) {
    return { ok: false, error: "EMPTY_MEDIA" };
  }

  const mime = normalizeOutboundMime(file.type || "");
  if (!WHATSAPP_OUTBOUND_MIME[mime]) {
    return { ok: false, error: "BAD_MIME" };
  }
  const kind = mediaKindFromMime(mime);
  if (!kind || kind === "sticker") {
    return { ok: false, error: "BAD_MIME" };
  }
  if (file.size > maxBytesForMediaKind(kind)) {
    return { ok: false, error: "MEDIA_TOO_LARGE" };
  }

  const conversation = await prisma.whatsAppConversation.findUnique({
    where: { id: conversationId },
    select: { id: true, waChatId: true },
  });
  if (!conversation) return { ok: false, error: "NOT_FOUND" };

  const replyToMessageId =
    String(formData.get("replyToMessageId") || "").trim() || null;
  const isPttRaw = String(formData.get("isPtt") || "").trim().toLowerCase();
  const isPtt =
    kind === "audio" &&
    (isPttRaw === "1" || isPttRaw === "true" || isPttRaw === "yes" || isPttRaw === "");
  const durationRaw = Number.parseInt(
    String(formData.get("durationSec") || ""),
    10
  );
  const mediaDurationSec = Number.isFinite(durationRaw) ? durationRaw : null;

  const bytes = Buffer.from(await file.arrayBuffer());
  const result = await enqueueOutboundMedia({
    waChatId: conversation.waChatId,
    clientRequestId,
    adminId: session.sub,
    messageType: kind,
    bytes,
    mime,
    fileName: file.name || null,
    caption,
    replyToMessageId,
    isPtt,
    mediaDurationSec,
  });

  if (!result.ok) {
    if (result.code === "OUTBOUND_DISABLED") {
      return { ok: false, error: "OUTBOUND_DISABLED" };
    }
    if (
      result.code === "RATE_LIMITED" ||
      result.code === "SAFETY_CIRCUIT" ||
      result.code === "RECONNECT_COOLDOWN"
    ) {
      return { ok: false, error: "RATE_LIMITED" };
    }
    return { ok: false, error: result.error };
  }

  revalidatePath("/admin/inbox");
  revalidatePath(`/admin/inbox/${conversationId}`);

  await auditAdmin("whatsapp.send_media", { conversationId: formData.get("conversationId") });

  return {
    ok: true,
    data: {
      messageId: result.messageId,
      conversationId: result.conversationId,
      status: result.status,
      duplicate: result.duplicate,
    },
  };
}

export async function adminSetWhatsAppCrmPartyAction(
  formData: FormData
): Promise<ActionResult> {
  let session;
  try {
    session = await requireAdminSession();
  } catch (e) {
    return handleAdminSessionError(e, "UNAUTHORIZED");
  }
  if (await isSupportViewer(session.sub)) return { ok: false, error: SUPPORT_READ_ONLY };

  const conversationId = String(formData.get("conversationId") || "").trim();
  const customerIdRaw = formData.get("customerId");
  const traderIdRaw = formData.get("traderId");
  const clear = String(formData.get("clear") || "") === "1";

  const result = await setConversationCrmParty({
    conversationId,
    adminId: session.sub,
    customerId: clear
      ? null
      : customerIdRaw != null
        ? String(customerIdRaw)
        : undefined,
    traderId: clear
      ? null
      : traderIdRaw != null
        ? String(traderIdRaw)
        : undefined,
  });

  if (!result.ok) return { ok: false, error: result.code };

  revalidatePath("/admin/inbox");
  revalidatePath(`/admin/inbox/${conversationId}`);
  await auditAdmin("whatsapp.crm_party", formData);
  return { ok: true };
}

export async function adminSuggestWhatsAppCrmPartiesAction(
  conversationId: string
): Promise<
  ActionResult & {
    data?: Awaited<ReturnType<typeof suggestCrmPartiesForConversation>>;
  }
> {
  try {
    await requireAdminSession();
  } catch (e) {
    return handleAdminSessionError(e, "UNAUTHORIZED");
  }
  const data = await suggestCrmPartiesForConversation(conversationId);
  return { ok: true, data };
}

/** Read-only preview before a manual trader CRM link that may unify threads. */
export async function adminPreviewWhatsAppTraderMergeAction(input: {
  conversationId: string;
  traderId: string;
}): Promise<
  ActionResult & {
    data?: Awaited<ReturnType<typeof previewManualTraderLink>>;
  }
> {
  try {
    await requireAdminSession();
  } catch (e) {
    return handleAdminSessionError(e, "UNAUTHORIZED");
  }
  const conversationId = String(input.conversationId || "").trim();
  const traderId = String(input.traderId || "").trim();
  if (!conversationId || !traderId) {
    return { ok: false, error: "INVALID_INPUT" };
  }
  const data = await previewManualTraderLink({ conversationId, traderId });
  return { ok: true, data };
}

/**
 * Explicitly link a conversation to an existing Week 3 domain record.
 * Allowlisted link types only. Does not mutate business status.
 */
export async function adminLinkWhatsAppConversationAction(
  formData: FormData
): Promise<ActionResult> {
  let session;
  try {
    session = await requireAdminSession();
  } catch (e) {
    return handleAdminSessionError(e, "UNAUTHORIZED");
  }
  if (await isSupportViewer(session.sub)) return { ok: false, error: SUPPORT_READ_ONLY };

  const conversationId = String(formData.get("conversationId") || "").trim();
  const linkType = String(formData.get("linkType") || "").trim();
  const linkId = String(formData.get("linkId") || "").trim();

  const result = await linkConversationToBusinessRecord({
    conversationId,
    linkType,
    linkId,
    adminId: session.sub,
  });

  if (!result.ok) {
    return { ok: false, error: result.code };
  }

  revalidatePath("/admin/inbox");
  revalidatePath(`/admin/inbox/${conversationId}`);
  await auditAdmin("whatsapp.link", formData);
  return { ok: true, message: result.action };
}

/**
 * Clear the primary business link on a conversation.
 */
export async function adminUnlinkWhatsAppConversationAction(
  formData: FormData
): Promise<ActionResult> {
  let session;
  try {
    session = await requireAdminSession();
  } catch (e) {
    return handleAdminSessionError(e, "UNAUTHORIZED");
  }
  if (await isSupportViewer(session.sub)) return { ok: false, error: SUPPORT_READ_ONLY };

  const conversationId = String(formData.get("conversationId") || "").trim();
  const result = await clearConversationBusinessLink({
    conversationId,
    adminId: session.sub,
  });

  if (!result.ok) {
    return { ok: false, error: result.code };
  }

  revalidatePath("/admin/inbox");
  revalidatePath(`/admin/inbox/${conversationId}`);
  await auditAdmin("whatsapp.unlink", formData);
  return { ok: true };
}

export async function adminGetBusinessContextAction(
  conversationId: string
): Promise<
  ActionResult & {
    data?: Awaited<ReturnType<typeof getBusinessContextForConversation>>;
  }
> {
  try {
    await requireAdminSession();
  } catch (e) {
    return handleAdminSessionError(e, "UNAUTHORIZED");
  }
  const data = await getBusinessContextForConversation(conversationId);
  return { ok: true, data };
}

/**
 * Re-queue a failed outbound message as pending (same row — no duplicate).
 * Does not touch Baileys adapter; the worker drains pending as usual.
 * Idempotent: if already pending/sending/sent, returns without duplicating.
 */
export async function adminRetryWhatsAppMessageAction(
  formData: FormData
): Promise<ActionResult & { data?: { messageId: string; status: string } }> {
  let viewer;
  try {
    viewer = await requireAdminSession();
  } catch (e) {
    return handleAdminSessionError(e, "UNAUTHORIZED");
  }
  if (await isSupportViewer(viewer.sub)) return { ok: false, error: SUPPORT_READ_ONLY };

  const messageId = String(formData.get("messageId") || "").trim();
  if (!messageId) return { ok: false, error: "INVALID_INPUT" };

  const row = await prisma.whatsAppMessage.findUnique({
    where: { id: messageId },
    select: {
      id: true,
      direction: true,
      status: true,
      attemptCount: true,
      conversationId: true,
    },
  });
  if (!row || row.direction !== "outbound") {
    return { ok: false, error: "NOT_FOUND" };
  }
  if (row.status === "sent" || row.status === "pending" || row.status === "sending") {
    await auditAdmin("whatsapp.retry", formData);
    return { ok: true, data: { messageId: row.id, status: row.status } };
  }
  if (row.status !== "failed") {
    return { ok: false, error: "NOT_RETRYABLE" };
  }

  const { MAX_OUTBOUND_ATTEMPTS } = await import(
    "@/lib/whatsapp/messaging/reliability"
  );
  if (row.attemptCount >= MAX_OUTBOUND_ATTEMPTS) {
    return { ok: false, error: "MAX_ATTEMPTS" };
  }

  await prisma.whatsAppMessage.update({
    where: { id: messageId },
    data: { status: "pending", errorSafe: null, nextRetryAt: null },
  });

  const { publishInboxEvent } = await import(
    "@/lib/whatsapp/messaging/inbox-events"
  );
  void publishInboxEvent("message.status", {
    conversationId: row.conversationId,
    messageId: row.id,
    status: "pending",
    direction: "outbound",
  });

  revalidatePath("/admin/inbox");
  revalidatePath(`/admin/inbox/${row.conversationId}`);
  await auditAdmin("whatsapp.retry", formData);
  return { ok: true, data: { messageId: row.id, status: "pending" } };
}

export type LinkableRecordHit = {
  id: string;
  reference: string;
  label: string;
  linkType:
    | "retail_request"
    | "deal_proposal"
    | "wholesale_request"
    | "brokerage_request";
};

/** Search domain records for A17 RecordPicker (reference / title). */
export async function adminSearchLinkableRecordsAction(
  formData: FormData
): Promise<ActionResult & { data?: LinkableRecordHit[] }> {
  try {
    await requireAdminSession();
  } catch (e) {
    return handleAdminSessionError(e, "UNAUTHORIZED");
  }

  const linkType = String(formData.get("linkType") || "").trim();
  const q = String(formData.get("q") || "").trim().slice(0, 80);

  if (
    linkType !== "retail_request" &&
    linkType !== "deal_proposal" &&
    linkType !== "wholesale_request" &&
    linkType !== "brokerage_request"
  ) {
    return { ok: false, error: "UNSUPPORTED_LINK_TYPE" };
  }

  const take = 20;
  if (linkType === "retail_request") {
    const rows = await prisma.retailRequest.findMany({
      where: q
        ? {
            OR: [
              { reference: containsCI(q) },
              { customerName: containsCI(q) },
              { customerPhone: containsCI(q) },
            ],
          }
        : undefined,
      orderBy: { updatedAt: "desc" },
      take,
      select: { id: true, reference: true, customerName: true },
    });
    return {
      ok: true,
      data: rows.map((r) => ({
        id: r.id,
        reference: r.reference,
        label: r.customerName || r.reference,
        linkType: "retail_request" as const,
      })),
    };
  }

  if (linkType === "deal_proposal") {
    const rows = await prisma.dealProposal.findMany({
      where: q
        ? {
            OR: [
              { reference: containsCI(q) },
              { title: containsCI(q) },
            ],
          }
        : undefined,
      orderBy: { updatedAt: "desc" },
      take,
      select: { id: true, reference: true, title: true },
    });
    return {
      ok: true,
      data: rows.map((r) => ({
        id: r.id,
        reference: r.reference,
        label: r.title || r.reference,
        linkType: "deal_proposal" as const,
      })),
    };
  }

  if (linkType === "wholesale_request") {
    const rows = await prisma.wholesaleRequest.findMany({
      where: q ? { reference: containsCI(q) } : undefined,
      orderBy: { updatedAt: "desc" },
      take,
      select: { id: true, reference: true },
    });
    return {
      ok: true,
      data: rows.map((r) => ({
        id: r.id,
        reference: r.reference,
        label: r.reference,
        linkType: "wholesale_request" as const,
      })),
    };
  }

  const rows = await prisma.brokerageRequest.findMany({
    where: q
      ? {
          OR: [
            { reference: containsCI(q) },
            { descriptionAr: containsCI(q) },
          ],
        }
      : undefined,
    orderBy: { updatedAt: "desc" },
    take,
    select: { id: true, reference: true, descriptionAr: true },
  });
  return {
    ok: true,
    data: rows.map((r) => ({
      id: r.id,
      reference: r.reference,
      label: r.descriptionAr.slice(0, 60) || r.reference,
      linkType: "brokerage_request" as const,
    })),
  };
}

/**
 * Admin WhatsApp account linking (pairing).
 * Fake mode (WHATSAPP_ADAPTER=fake) mutates the DB directly — no worker needed.
 * Real mode queues a linkCommand the worker polls and executes.
 * Never broadcasts; pairs a single account only.
 */
export async function adminRequestWhatsAppPairingAction(
  phone: string,
  wantQr = false
): Promise<ActionResult> {
  let viewer;
  try {
    viewer = await requireAdminSession();
  } catch (e) {
    return handleAdminSessionError(e, "UNAUTHORIZED");
  }
  if (await isSupportViewer(viewer.sub)) return { ok: false, error: SUPPORT_READ_ONLY };

  const digits = normalizePairingPhone(String(phone ?? ""));
  if (!digits) return { ok: false, error: "INVALID_PHONE" };

  if (isFakeWhatsAppAdapter()) {
    const res = await applyFakePairing(digits, Boolean(wantQr));
    if (!res.ok) return { ok: false, error: res.error };
  } else {
    await setLinkCommand(wantQr ? "qr" : "pair", digits);
  }

  revalidatePath("/admin/inbox");
  await auditAdmin("whatsapp.pairing_request", phone);
  return { ok: true };
}

export async function adminWhatsAppReconnectAction(): Promise<ActionResult> {
  try {
    await requireAdminSession();
  } catch (e) {
    return handleAdminSessionError(e, "UNAUTHORIZED");
  }

  if (isFakeWhatsAppAdapter()) {
    await applyFakeReconnect();
  } else {
    await setLinkCommand("reconnect");
  }

  revalidatePath("/admin/inbox");
  await auditAdmin("whatsapp.reconnect");
  return { ok: true };
}

export async function adminWhatsAppLogoutAction(): Promise<ActionResult> {
  let viewer;
  try {
    viewer = await requireAdminSession();
  } catch (e) {
    return handleAdminSessionError(e, "UNAUTHORIZED");
  }
  if (await isSupportViewer(viewer.sub)) return { ok: false, error: SUPPORT_READ_ONLY };

  if (isFakeWhatsAppAdapter()) {
    await applyFakeLogout();
  } else {
    await setLinkCommand("logout");
  }

  revalidatePath("/admin/inbox");
  await auditAdmin("whatsapp.logout");
  return { ok: true };
}

/** Internal note — never sent to the customer. Round 3 inbox context panel. */
export async function adminAddInboxNoteAction(
  formData: FormData
): Promise<ActionResult & { data?: { id: string; body: string; authorName: string; createdAt: string } }> {
  let session;
  try {
    session = await requireAdminSession();
  } catch (e) {
    return handleAdminSessionError(e, "UNAUTHORIZED");
  }
  if (await isSupportViewer(session.sub)) return { ok: false, error: SUPPORT_READ_ONLY };
  const conversationId = String(formData.get("conversationId") || "").trim();
  const body = String(formData.get("body") || "").trim();
  if (!conversationId) return { ok: false, error: "INVALID_INPUT" };
  if (!body) return { ok: false, error: "EMPTY_TEXT" };

  const note = await addInboxNote({
    conversationId,
    adminId: session.sub,
    adminName: session.name,
    body,
  });
  if (!note) return { ok: false, error: "EMPTY_TEXT" };
  revalidatePath(`/admin/inbox/${conversationId}`);
  return { ok: true, data: note };
}

export async function adminAddInboxTagAction(
  formData: FormData
): Promise<ActionResult & { data?: { tags: string[] } }> {
  let viewer;
  try {
    viewer = await requireAdminSession();
  } catch (e) {
    return handleAdminSessionError(e, "UNAUTHORIZED");
  }
  if (await isSupportViewer(viewer.sub)) return { ok: false, error: SUPPORT_READ_ONLY };
  const conversationId = String(formData.get("conversationId") || "").trim();
  const tag = String(formData.get("tag") || "").trim();
  if (!conversationId || !tag) return { ok: false, error: "INVALID_INPUT" };

  const tags = await addInboxTag({ conversationId, tag });
  revalidatePath(`/admin/inbox/${conversationId}`);
  return { ok: true, data: { tags } };
}

export async function adminRemoveInboxTagAction(
  formData: FormData
): Promise<ActionResult & { data?: { tags: string[] } }> {
  let viewer;
  try {
    viewer = await requireAdminSession();
  } catch (e) {
    return handleAdminSessionError(e, "UNAUTHORIZED");
  }
  if (await isSupportViewer(viewer.sub)) return { ok: false, error: SUPPORT_READ_ONLY };
  const conversationId = String(formData.get("conversationId") || "").trim();
  const tag = String(formData.get("tag") || "").trim();
  if (!conversationId || !tag) return { ok: false, error: "INVALID_INPUT" };

  const tags = await removeInboxTag({ conversationId, tag });
  revalidatePath(`/admin/inbox/${conversationId}`);
  return { ok: true, data: { tags } };
}

/** W1 runtime outbound kill — no .env edit, no session touch, no restart. */
export async function adminSetOutboundKillSwitchAction(
  formData: FormData
): Promise<
  ActionResult & {
    data?: {
      outboundEnabled: boolean;
      killSwitch: boolean;
      killSwitchAt: string | null;
      killSwitchBy: string | null;
      killSwitchReason: string | null;
    };
  }
> {
  let session;
  try {
    session = await requireAdminSession();
  } catch (e) {
    return handleAdminSessionError(e, "UNAUTHORIZED");
  }
  if (await isSupportViewer(session.sub)) return { ok: false, error: SUPPORT_READ_ONLY };
  const raw = String(formData.get("enabled") || "").trim().toLowerCase();
  const enabled = raw === "1" || raw === "true" || raw === "yes" || raw === "on";
  const reason = String(formData.get("reason") || "").trim().slice(0, 240);
  const { setOutboundKillSwitch } = await import(
    "@/lib/whatsapp/messaging/outbound-kill-switch"
  );
  const result = await setOutboundKillSwitch(enabled, undefined, {
    by: session.email || session.name || session.sub,
    reason: enabled ? reason || null : null,
  });
  if (!result.ok) return { ok: false, error: result.error };
  revalidatePath("/admin/inbox");
  await auditAdmin("whatsapp.kill_switch", formData);
  return {
    ok: true,
    data: {
      outboundEnabled: result.outboundEnabled,
      killSwitch: result.killSwitch,
      killSwitchAt: result.killSwitchAt,
      killSwitchBy: result.killSwitchBy,
      killSwitchReason: result.killSwitchReason,
    },
  };
}

/** W1 — configure global outbound enqueue rate (messages / rolling minute). */
export async function adminSetOutboundGlobalRateAction(
  formData: FormData
): Promise<ActionResult & { data?: { perMin: number } }> {
  let viewer;
  try {
    viewer = await requireAdminSession();
  } catch (e) {
    return handleAdminSessionError(e, "UNAUTHORIZED");
  }
  if (await isSupportViewer(viewer.sub)) return { ok: false, error: SUPPORT_READ_ONLY };
  const raw = String(formData.get("perMin") || "").trim();
  const perMin = Number.parseInt(raw, 10);
  if (!Number.isFinite(perMin) || perMin < 1 || perMin > 120) {
    return { ok: false, error: "INVALID_INPUT" };
  }
  const { setOutboundGlobalRatePerMin } = await import(
    "@/lib/whatsapp/messaging/outbound-kill-switch"
  );
  const result = await setOutboundGlobalRatePerMin(perMin);
  if (!result.ok) return { ok: false, error: result.error };
  revalidatePath("/admin/inbox");
  await auditAdmin("whatsapp.rate", formData);
  return { ok: true, data: { perMin: result.perMin } };
}


/** W2 — mark conversation unread (desk). */
export async function adminMarkInboxUnreadAction(
  formData: FormData
): Promise<ActionResult> {
  let viewer;
  try {
    viewer = await requireAdminSession();
  } catch (e) {
    return handleAdminSessionError(e, "UNAUTHORIZED");
  }
  if (await isSupportViewer(viewer.sub)) return { ok: false, error: SUPPORT_READ_ONLY };
  const conversationId = String(formData.get("conversationId") || "").trim();
  if (!conversationId) return { ok: false, error: "INVALID_INPUT" };
  const result = await markConversationUnread(conversationId);
  if (!result.ok) return { ok: false, error: result.error };
  revalidatePath("/admin/inbox");
  revalidatePath(`/admin/inbox/${conversationId}`);
  return { ok: true };
}

/** W2 — archive / unarchive. */
export async function adminArchiveInboxConversationAction(
  formData: FormData
): Promise<ActionResult> {
  let viewer;
  try {
    viewer = await requireAdminSession();
  } catch (e) {
    return handleAdminSessionError(e, "UNAUTHORIZED");
  }
  if (await isSupportViewer(viewer.sub)) return { ok: false, error: SUPPORT_READ_ONLY };
  const conversationId = String(formData.get("conversationId") || "").trim();
  const archived =
    String(formData.get("archived") || "true").toLowerCase() !== "false";
  if (!conversationId) return { ok: false, error: "INVALID_INPUT" };
  const result = await setConversationArchived(conversationId, archived);
  if (!result.ok) return { ok: false, error: result.error };
  revalidatePath("/admin/inbox");
  revalidatePath(`/admin/inbox/${conversationId}`);
  await auditAdmin("whatsapp.archive", formData);
  return { ok: true };
}

/** W2 — mute 8h / unmute. */
export async function adminMuteInboxConversationAction(
  formData: FormData
): Promise<ActionResult> {
  let viewer;
  try {
    viewer = await requireAdminSession();
  } catch (e) {
    return handleAdminSessionError(e, "UNAUTHORIZED");
  }
  if (await isSupportViewer(viewer.sub)) return { ok: false, error: SUPPORT_READ_ONLY };
  const conversationId = String(formData.get("conversationId") || "").trim();
  const muted =
    String(formData.get("muted") || "true").toLowerCase() !== "false";
  if (!conversationId) return { ok: false, error: "INVALID_INPUT" };
  const until = muted ? new Date(Date.now() + 8 * 60 * 60 * 1000) : null;
  const result = await setConversationMuted(conversationId, until);
  if (!result.ok) return { ok: false, error: result.error };
  revalidatePath("/admin/inbox");
  revalidatePath(`/admin/inbox/${conversationId}`);
  return { ok: true };
}

/** W2 — desk block / unblock (outbound gate). */
export async function adminBlockInboxConversationAction(
  formData: FormData
): Promise<ActionResult> {
  let session;
  try {
    session = await requireAdminSession();
  } catch (e) {
    return handleAdminSessionError(e, "UNAUTHORIZED");
  }
  if (await isSupportViewer(session.sub)) return { ok: false, error: SUPPORT_READ_ONLY };
  const conversationId = String(formData.get("conversationId") || "").trim();
  const blocked =
    String(formData.get("blocked") || "true").toLowerCase() !== "false";
  if (!conversationId) return { ok: false, error: "INVALID_INPUT" };
  const result = await setConversationBlocked(
    conversationId,
    blocked,
    session.sub
  );
  if (!result.ok) return { ok: false, error: result.error };
  revalidatePath("/admin/inbox");
  revalidatePath(`/admin/inbox/${conversationId}`);
  await auditAdmin("whatsapp.block", formData);
  return { ok: true };
}

/** W2 — delete-for-me (local hide). */
export async function adminHideInboxMessageAction(
  formData: FormData
): Promise<ActionResult> {
  let viewer;
  try {
    viewer = await requireAdminSession();
  } catch (e) {
    return handleAdminSessionError(e, "UNAUTHORIZED");
  }
  if (await isSupportViewer(viewer.sub)) return { ok: false, error: SUPPORT_READ_ONLY };
  const messageId = String(formData.get("messageId") || "").trim();
  if (!messageId) return { ok: false, error: "INVALID_INPUT" };
  const result = await hideMessageForMe(messageId);
  if (!result.ok) return { ok: false, error: result.error };
  revalidatePath("/admin/inbox");
  await auditAdmin("whatsapp.hide_message", formData);
  return { ok: true };
}

/** W2 — reveal full phone (audited). */
export async function adminRevealInboxPhoneAction(
  formData: FormData
): Promise<ActionResult & { data?: { phone: string | null } }> {
  let session;
  try {
    session = await requireAdminSession();
  } catch (e) {
    return handleAdminSessionError(e, "UNAUTHORIZED");
  }
  const conversationId = String(formData.get("conversationId") || "").trim();
  if (!conversationId) return { ok: false, error: "INVALID_INPUT" };
  const result = await revealConversationPhone(conversationId, session.sub);
  if (!result.ok) return { ok: false, error: result.error };
  return { ok: true, data: { phone: result.phone } };
}

/** W2 — list quick replies (seeds defaults once). */
export async function adminListQuickRepliesAction(
  locale: "ar" | "en" = "ar"
): Promise<
  ActionResult & {
    data?: { items: Awaited<ReturnType<typeof listQuickReplyTemplates>> };
  }
> {
  let session;
  try {
    session = await requireAdminSession();
  } catch (e) {
    return handleAdminSessionError(e, "UNAUTHORIZED");
  }
  await ensureDefaultQuickReplies(session.sub);
  const items = await listQuickReplyTemplates(locale);
  return { ok: true, data: { items } };
}

/** W2 — upsert quick reply template. */
export async function adminUpsertQuickReplyAction(
  formData: FormData
): Promise<ActionResult & { data?: { id: string } }> {
  let session;
  try {
    session = await requireAdminSession();
  } catch (e) {
    return handleAdminSessionError(e, "UNAUTHORIZED");
  }
  if (await isSupportViewer(session.sub)) return { ok: false, error: SUPPORT_READ_ONLY };
  const result = await upsertQuickReplyTemplate({
    id: String(formData.get("id") || "").trim() || undefined,
    titleAr: String(formData.get("titleAr") || ""),
    titleEn: String(formData.get("titleEn") || ""),
    bodyAr: String(formData.get("bodyAr") || ""),
    bodyEn: String(formData.get("bodyEn") || ""),
    category: String(formData.get("category") || "") || null,
    sortOrder: Number.parseInt(String(formData.get("sortOrder") || "0"), 10) || 0,
    adminId: session.sub,
  });
  if (!result.ok) return { ok: false, error: result.error };
  revalidatePath("/admin/inbox");
  await auditAdmin("whatsapp.quick_reply.save", { id: formData.get("id"), title: formData.get("title") });
  return { ok: true, data: { id: result.id } };
}

/** W2 — delete quick reply. */
export async function adminDeleteQuickReplyAction(
  formData: FormData
): Promise<ActionResult> {
  let viewer;
  try {
    viewer = await requireAdminSession();
  } catch (e) {
    return handleAdminSessionError(e, "UNAUTHORIZED");
  }
  if (await isSupportViewer(viewer.sub)) return { ok: false, error: SUPPORT_READ_ONLY };
  const id = String(formData.get("id") || "").trim();
  if (!id) return { ok: false, error: "INVALID_INPUT" };
  const result = await deleteQuickReplyTemplate(id);
  if (!result.ok) return { ok: false, error: result.error };
  revalidatePath("/admin/inbox");
  await auditAdmin("whatsapp.quick_reply.delete", formData);
  return { ok: true };
}

/** W2 — fill template variables for insert (not send). */
export async function adminFillQuickReplyAction(
  formData: FormData
): Promise<ActionResult & { data?: { body: string } }> {
  try {
    await requireAdminSession();
  } catch (e) {
    return handleAdminSessionError(e, "UNAUTHORIZED");
  }
  const template = String(formData.get("template") || "");
  const name = String(formData.get("name") || "") || null;
  const requestRef = String(formData.get("requestRef") || "") || null;
  return {
    ok: true,
    data: { body: fillQuickReplyVariables(template, { name, requestRef }) },
  };
}

/** W2 — load / save composer draft. */
export async function adminGetComposerDraftAction(
  conversationId: string
): Promise<
  ActionResult & {
    data?: { body: string; replyToMessageId: string | null } | null;
  }
> {
  let session;
  try {
    session = await requireAdminSession();
  } catch (e) {
    return handleAdminSessionError(e, "UNAUTHORIZED");
  }
  const id = conversationId.trim();
  if (!id) return { ok: false, error: "INVALID_INPUT" };
  const draft = await getComposerDraft(id, session.sub);
  return { ok: true, data: draft };
}

export async function adminSaveComposerDraftAction(
  formData: FormData
): Promise<ActionResult> {
  let session;
  try {
    session = await requireAdminSession();
  } catch (e) {
    return handleAdminSessionError(e, "UNAUTHORIZED");
  }
  if (await isSupportViewer(session.sub)) return { ok: false, error: SUPPORT_READ_ONLY };
  const conversationId = String(formData.get("conversationId") || "").trim();
  if (!conversationId) return { ok: false, error: "INVALID_INPUT" };
  await saveComposerDraft({
    conversationId,
    adminId: session.sub,
    body: String(formData.get("body") || ""),
    replyToMessageId: String(formData.get("replyToMessageId") || "") || null,
  });
  return { ok: true };
}

// ── Create a retail request from a WhatsApp conversation ─────────────────────

export type RetailProductOption = {
  id: string;
  nameAr: string;
  nameEn: string;
  price: number;
  currency: string;
};

/** Published, priced, available pieces — what a retail request can contain. */
export async function adminListRetailProductsAction(): Promise<
  ActionResult & { data?: RetailProductOption[] }
> {
  try {
    await requireAdminSession();
  } catch (e) {
    return handleAdminSessionError(e, "UNAUTHORIZED");
  }
  const rows = await prisma.product.findMany({
    where: {
      status: "published",
      availability: "available",
      retailPrice: { not: null },
      currency: { not: null },
    },
    orderBy: { updatedAt: "desc" },
    take: 300,
    select: { id: true, nameAr: true, nameEn: true, retailPrice: true, currency: true },
  });
  return {
    ok: true,
    data: rows.map((r) => ({
      id: r.id,
      nameAr: r.nameAr,
      nameEn: r.nameEn,
      price: Number(r.retailPrice),
      currency: r.currency ?? "USD",
    })),
  };
}

/**
 * Admin creates the retail request for someone who wrote on WhatsApp first.
 * The request starts straight in «قيد المتابعة» (the chat already exists),
 * is linked to the conversation, and the customer record is attached.
 */
export async function adminCreateRetailRequestFromConversationAction(
  formData: FormData
): Promise<ActionResult & { data?: { requestId: string; reference: string } }> {
  let session;
  try {
    session = await requireAdminSession();
  } catch (e) {
    return handleAdminSessionError(e, "UNAUTHORIZED");
  }
  if (await isSupportViewer(session.sub)) return { ok: false, error: SUPPORT_READ_ONLY };

  const conversationId = String(formData.get("conversationId") || "").trim();
  if (!conversationId) return { ok: false, error: "VALIDATION" };

  const conversation = await prisma.whatsAppConversation.findUnique({
    where: { id: conversationId },
    select: {
      id: true,
      participantE164: true,
      displayName: true,
      linkType: true,
      linkId: true,
      traderId: true,
    },
  });
  if (!conversation) return { ok: false, error: "NOT_FOUND" };
  if (conversation.traderId) return { ok: false, error: "TRADER_CONVERSATION" };
  if (conversation.linkType !== "none" || conversation.linkId) {
    return { ok: false, error: "ALREADY_LINKED" };
  }

  const name = String(formData.get("customerName") || "").trim() || conversation.displayName?.trim() || "";
  const phoneOverride = String(formData.get("customerPhone") || "").trim();
  const phone = phoneOverride || (conversation.participantE164 ? `+${conversation.participantE164.replace(/\D/g, "")}` : "");
  if (!name) return { ok: false, error: "NAME_REQUIRED" };
  if (phone.replace(/\D/g, "").length < 5) return { ok: false, error: "PHONE_REQUIRED" };

  let rawLines: unknown;
  try {
    rawLines = JSON.parse(String(formData.get("lines") || "[]"));
  } catch {
    return { ok: false, error: "VALIDATION" };
  }
  const lines = (Array.isArray(rawLines) ? rawLines : [])
    .map((l) => ({
      productId: String((l as { productId?: unknown }).productId || ""),
      quantity: Math.floor(Number((l as { quantity?: unknown }).quantity) || 0),
    }))
    .filter((l) => l.productId && l.quantity >= 1 && l.quantity <= 99)
    .slice(0, 20);
  if (lines.length === 0) return { ok: false, error: "LINES_REQUIRED" };

  const destination = String(formData.get("destinationCountry") || "").trim() || "غير محدد";
  const notes = String(formData.get("customerNotes") || "").trim().slice(0, 2000);

  try {
    const { createRetailRequestFromCart, transitionRetailRequestStatus } = await import(
      "@/lib/retail-request/service"
    );
    const { request } = await createRetailRequestFromCart({
      locale: "ar",
      customerName: name.slice(0, 120),
      customerPhone: phone.slice(0, 40),
      customerNotes: notes,
      destinationCountry: destination.slice(0, 80),
      destinationCode: null,
      shippingMethodCode: null,
      lines,
      status: "ready_for_handoff",
      idempotencyKey: String(formData.get("idempotencyKey") || "") || undefined,
    });

    // The conversation already exists → fast-forward the lifecycle honestly,
    // each step recorded as an admin transition.
    await transitionRetailRequestStatus({
      requestId: request.id,
      toStatus: "handoff_opened",
      actorAdminId: session.sub,
      note: "أُنشئ من محادثة واتساب",
    });
    await transitionRetailRequestStatus({
      requestId: request.id,
      toStatus: "in_follow_up",
      actorAdminId: session.sub,
      note: "أُنشئ من محادثة واتساب",
    });

    const link = await linkConversationToBusinessRecord({
      conversationId: conversation.id,
      linkType: "retail_request",
      linkId: request.id,
      adminId: session.sub,
    });
    if (request.customerId) {
      await prisma.whatsAppConversation
        .update({ where: { id: conversation.id }, data: { customerId: request.customerId } })
        .catch(() => undefined);
    }

    revalidatePath("/admin/requests");
    revalidatePath("/admin/inbox");
    revalidatePath(`/admin/inbox/${conversation.id}`);
    if (!link.ok) {
      // Request exists; surface a soft problem instead of hiding it.
      return { ok: false, error: "CREATED_BUT_LINK_FAILED" };
    }
    await auditAdmin("retail.create_from_chat", formData);
    return { ok: true, data: { requestId: request.id, reference: request.reference } };
  } catch (e) {
    const msg = e instanceof Error ? e.message : "FAILED";
    if (msg === "CART_ITEMS_UNAVAILABLE" || msg === "EMPTY_CART" || msg === "MIXED_CURRENCY_CART") {
      return { ok: false, error: msg };
    }
    return { ok: false, error: "FAILED" };
  }
}
