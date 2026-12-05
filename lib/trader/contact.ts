/**
 * How the team reaches a trader, kept in ONE conversation.
 *
 * A number typed in the portal is only a proposal: it can claim a WhatsApp chat
 * and route future WhatsApp messages into the trader's portal, so it takes
 * effect when an admin approves it, never before.
 */
import { prisma } from "@/lib/db/prisma";
import { toInternationalDigits } from "@/lib/trader/phone";
import { traderPortalUrl } from "@/lib/trader/notify-channels";
import { notifyTrader } from "@/lib/trader/notifications";
import { publishInboxEvent } from "@/lib/whatsapp/messaging/inbox-events";
import {
  ensureTraderConversation,
  sendAdminPlatformMessage,
  sendTraderPlatformMessage,
} from "@/lib/whatsapp/messaging/trader-channel";
import { unifyTraderConversations } from "@/lib/whatsapp/messaging/trader-unify";
import { defaultReplyChannel, isPlatformOnlyChatId, type ReplyChannel } from "@/lib/whatsapp/messaging/reply-route";

export const CONTACT_PREFERENCES = ["auto", "platform", "whatsapp"] as const;
export type ContactPreference = (typeof CONTACT_PREFERENCES)[number];
export function isContactPreference(v: string): v is ContactPreference {
  return (CONTACT_PREFERENCES as readonly string[]).includes(v);
}

/** Real WhatsApp traffic in this conversation, and where its answers go by default. */
export async function conversationReach(conversationId: string): Promise<{ waReachable: boolean; preferred: ReplyChannel }> {
  const [row, wa, last] = await Promise.all([
    prisma.whatsAppConversation.findUnique({
      where: { id: conversationId },
      select: { waChatId: true, trader: { select: { status: true, contactPreference: true } } },
    }),
    prisma.whatsAppMessage.findFirst({
      where: {
        conversationId,
        channel: "whatsapp",
        OR: [{ direction: "inbound" }, { direction: "outbound", status: { in: ["sent", "delivered", "read"] } }],
      },
      select: { id: true },
    }),
    prisma.whatsAppMessage.findFirst({
      where: { conversationId, direction: "inbound", hiddenAt: null },
      orderBy: { createdAt: "desc" },
      select: { channel: true },
    }),
  ]);
  const waReachable = Boolean(wa) && !isPlatformOnlyChatId(row?.waChatId ?? "");
  return {
    waReachable,
    preferred: defaultReplyChannel({
      hasPlatformAccount: row?.trader?.status === "active",
      waReachable,
      preference: row?.trader?.contactPreference ?? null,
      lastInboundChannel: last?.channel ?? null,
    }),
  };
}

export async function submitTraderPhone(input: {
  traderId: string;
  phone: string;
  preference: ContactPreference | null;
}): Promise<{ ok: true } | { ok: false; error: "PHONE_INVALID" | "NOT_FOUND" }> {
  const digits = toInternationalDigits(input.phone);
  if (!digits) return { ok: false, error: "PHONE_INVALID" };
  const trader = await prisma.traderAccount.findUnique({
    where: { id: input.traderId },
    select: { id: true, phone: true },
  });
  if (!trader) return { ok: false, error: "NOT_FOUND" };
  // The platform thread first, so nothing is ever claimed by number from here.
  await ensureTraderConversation(trader.id);
  const same = toInternationalDigits(trader.phone) === digits;
  await prisma.traderAccount.update({
    where: { id: trader.id },
    data: {
      ...(input.preference ? { contactPreference: input.preference } : {}),
      phoneRequestedAt: null,
      phoneSubmitted: same ? null : `+${digits}`,
      phoneSubmittedAt: same ? null : new Date(),
    },
  });
  if (!same) await sendTraderPlatformMessage({ traderId: trader.id, text: `رقمي على واتساب: +${digits}` });
  return { ok: true };
}

export async function requestTraderPhone(input: { traderId: string; adminId: string }) {
  const conv = await ensureTraderConversation(input.traderId);
  await prisma.traderAccount.update({ where: { id: input.traderId }, data: { phoneRequestedAt: new Date() } });
  await sendAdminPlatformMessage({
    conversationId: conv.id,
    adminId: input.adminId,
    text: "نودّ متابعة طلباتك معك عبر واتساب أيضاً. يمكنك إضافة رقمك من أعلى هذه الصفحة، وتبقى محادثتنا هنا كما هي.",
  });
  await notifyTrader({
    traderId: input.traderId,
    domain: "system",
    titleAr: "أضف رقم واتساب الخاص بك",
    titleEn: "Add your WhatsApp number",
    bodyAr: "تطلب الإدارة رقمك لمتابعة طلباتك بسهولة.",
    bodyEn: "The team would like your number to follow up on your requests.",
    href: "/trader/messages#contact",
  });
}

export async function reviewTraderPhone(input: {
  traderId: string;
  approve: boolean;
}): Promise<{ ok: true; linked: boolean } | { ok: false; error: "NOT_FOUND" | "PHONE_TAKEN" | "PHONE_INVALID" }> {
  const trader = await prisma.traderAccount.findUnique({
    where: { id: input.traderId },
    select: { id: true, phoneSubmitted: true },
  });
  if (!trader?.phoneSubmitted) return { ok: false, error: "NOT_FOUND" };
  if (!input.approve) {
    await prisma.traderAccount.update({
      where: { id: trader.id },
      data: { phoneSubmitted: null, phoneSubmittedAt: null },
    });
    return { ok: true, linked: false };
  }
  const digits = toInternationalDigits(trader.phoneSubmitted);
  if (!digits) return { ok: false, error: "PHONE_INVALID" };
  const others = await prisma.traderAccount.findMany({
    where: { id: { not: trader.id }, phone: { not: "" } },
    select: { phone: true },
  });
  if (others.some((o) => toInternationalDigits(o.phone) === digits)) return { ok: false, error: "PHONE_TAKEN" };

  const conv = await ensureTraderConversation(trader.id);
  // A WhatsApp chat with this number that nobody owns joins the trader's thread.
  const waChats = await prisma.whatsAppConversation.findMany({
    where: {
      OR: [{ waChatId: `${digits}@s.whatsapp.net` }, { participantE164: digits }, { participantE164: `+${digits}` }],
      NOT: { waChatId: { endsWith: "@platform.local" } },
    },
    select: { id: true, traderId: true },
  });
  if (waChats.some((c) => c.traderId && c.traderId !== trader.id)) return { ok: false, error: "PHONE_TAKEN" };
  await prisma.$transaction([
    prisma.traderAccount.update({
      where: { id: trader.id },
      data: { phone: `+${digits}`, phoneSubmitted: null, phoneSubmittedAt: null, phoneRequestedAt: null },
    }),
    prisma.whatsAppConversation.updateMany({
      where: { id: { in: waChats.map((c) => c.id) }, traderId: null },
      data: { traderId: trader.id },
    }),
  ]);
  const linked = waChats.length > 0;
  if (linked) await unifyTraderConversations(trader.id);
  void publishInboxEvent("conversation.updated", { conversationId: conv.id, preview: "" });
  await notifyTrader({
    traderId: trader.id,
    domain: "system",
    titleAr: "اعتُمد رقم واتساب الخاص بك",
    titleEn: "Your WhatsApp number is confirmed",
    href: "/trader/messages",
  });
  return { ok: true, linked };
}

/** "Discuss payment on the platform": opens the thread with the request in it, once. */
export async function openPlatformDiscussion(input: { traderId: string; text: string; path: string }) {
  await sendTraderPlatformMessage({
    traderId: input.traderId,
    text: `${input.text}\n\n${traderPortalUrl(input.path)}`,
  });
}

/**
 * A text waiting or failed on WhatsApp is delivered on the platform instead. The
 * queued copy is withdrawn first, so it can never arrive twice.
 */
export async function rerouteToPlatform(input: {
  messageId: string;
  adminId: string;
}): Promise<{ ok: true; conversationId: string } | { ok: false; error: "NOT_FOUND" | "NO_ACCOUNT" | "TOO_LATE" }> {
  const m = await prisma.whatsAppMessage.findUnique({
    where: { id: input.messageId },
    include: { conversation: { select: { trader: { select: { status: true } } } } },
  });
  if (!m || m.direction !== "outbound" || m.channel !== "whatsapp" || m.messageType !== "text") {
    return { ok: false, error: "NOT_FOUND" };
  }
  if (m.conversation.trader?.status !== "active") return { ok: false, error: "NO_ACCOUNT" };
  const withdrawn = await prisma.whatsAppMessage.updateMany({
    where: { id: m.id, status: { in: ["pending", "failed"] }, hiddenAt: null },
    data: { status: "failed", errorSafe: "MOVED_TO_PLATFORM", hiddenAt: new Date() },
  });
  if (withdrawn.count !== 1) return { ok: false, error: "TOO_LATE" };
  const sent = await sendAdminPlatformMessage({
    conversationId: m.conversationId,
    adminId: input.adminId,
    text: m.body,
    clientRequestId: `moved-${m.id}`,
  });
  if (!sent.ok) {
    await prisma.whatsAppMessage.update({ where: { id: m.id }, data: { hiddenAt: null } });
    return { ok: false, error: "NOT_FOUND" };
  }
  return { ok: true, conversationId: m.conversationId };
}
