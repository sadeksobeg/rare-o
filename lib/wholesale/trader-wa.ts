/**
 * Real WhatsApp message to a trader about their wholesale request.
 * Only ever the result of an explicit admin action; goes through the normal
 * outbox (kill switch, rate limits, route resolver all apply). The trader also
 * always gets the in-portal notification — this is the extra WhatsApp nudge.
 */
import { randomUUID } from "node:crypto";
import { composeMessage } from "@/lib/messaging/compose";
import { prisma } from "@/lib/db/prisma";
import { normalizePhoneDigits } from "@/lib/validation/customer-identity";
import { siteBaseUrl } from "@/lib/retail-request/order-page";
import { enqueueOutboundText } from "@/lib/whatsapp/messaging/service";
import { getInboxHealthView } from "@/lib/whatsapp/messaging/inbox";
import { isWhatsAppLive } from "@/lib/whatsapp/messaging/reply-route";

export type TraderWaResult =
  | { ok: true }
  | { ok: false; error: "NO_CONVERSATION" | "PLATFORM_ONLY" | "WHATSAPP_DOWN" | "BLOCKED" | "RATE_LIMITED" | "FAILED" };

export function traderRequestUrl(requestId: string): string {
  return `${siteBaseUrl()}/trader/wholesale/${requestId}`;
}

export type WholesaleWaEvent = "quote" | "confirmed" | "completed" | "cancelled" | "shipped" | "review";

export function buildWholesaleTraderMessage(input: {
  event: WholesaleWaEvent;
  name: string;
  reference: string;
  link: string;
  shipping?: { carrier: string; tracking: string } | null;
  /** Platform copy: carries the request link, shown there as a card. */
  includePortalLink?: boolean;
}): string {
  const context = `طلب الجملة رقم ${input.reference}`;
  const base = { ar: true, trader: true, name: input.name, context, linkLabel: "تفاصيل الطلب:", link: input.link, includePortalLink: input.includePortalLink };
  switch (input.event) {
    case "review":
      return composeMessage({ ...base, headline: "بدأنا مراجعة طلبك", note: "سنوافيك بعرض السعر في أقرب وقت." });
    case "quote":
      return composeMessage({
        ...base,
        headline: "عرض السعر جاهز",
        note: "يرجى مراجعة العرض وقبوله أو رفضه من بوابة التاجر.",
      });
    case "confirmed":
      return composeMessage({
        ...base,
        headline: "تم تأكيد طلبك",
        note: "اختر من بوابتك طريقة التأكيد النهائي (المنصة أو واتساب) لنتابع الفاتورة والشحن.",
      });
    case "shipped":
      return composeMessage({
        ...base,
        headline: "شُحن طلبك",
        details: input.shipping
          ? [`شركة الشحن: ${input.shipping.carrier}`, input.shipping.tracking ? `رقم التتبع: ${input.shipping.tracking}` : null]
          : [],
      });
    case "completed":
      return composeMessage({ ...base, headline: "اكتمل طلبك", note: "شكراً لتعاملك مع RARE OUD." });
    case "cancelled":
      return composeMessage({ ...base, headline: "تم إلغاء الطلب", note: "للاستفسار، راسلنا في هذه المحادثة." });
  }
}

async function findTraderChat(trader: { id: string; phone: string }) {
  const select = { id: true, waChatId: true, blockedAt: true } as const;
  const own = await prisma.whatsAppConversation.findFirst({
    where: { traderId: trader.id, NOT: { waChatId: { contains: "@platform.local" } } },
    orderBy: { lastMessageAt: "desc" },
    select,
  });
  if (own) return own;
  const tail = normalizePhoneDigits(trader.phone).slice(-9);
  if (tail.length < 8) return null;
  return prisma.whatsAppConversation.findFirst({
    where: {
      participantE164: { endsWith: tail },
      OR: [{ traderId: trader.id }, { traderId: null }],
      NOT: { waChatId: { contains: "@platform.local" } },
    },
    orderBy: { lastMessageAt: "desc" },
    select,
  });
}

export async function sendWholesaleTraderWhatsApp(input: {
  traderId: string;
  text: string;
  adminId: string;
  /** A copy of a platform message: hidden from the trader's portal view. */
  mirror?: boolean;
}): Promise<TraderWaResult> {
  const trader = await prisma.traderAccount.findUnique({
    where: { id: input.traderId },
    select: { id: true, phone: true, contactPreference: true },
  });
  if (!trader) return { ok: false, error: "NO_CONVERSATION" };
  const chat = await findTraderChat(trader);
  if (!chat) return { ok: false, error: "NO_CONVERSATION" };
  // A number never seen on WhatsApp, or a trader who asked for the platform only:
  // queueing here would leave a message waiting forever.
  if (trader.contactPreference === "platform") return { ok: false, error: "PLATFORM_ONLY" };
  const { conversationReach } = await import("@/lib/trader/contact");
  if (!(await conversationReach(chat.id)).waReachable) return { ok: false, error: "NO_CONVERSATION" };
  if (chat.blockedAt) return { ok: false, error: "BLOCKED" };
  if (!isWhatsAppLive(await getInboxHealthView())) return { ok: false, error: "WHATSAPP_DOWN" };
  const res = await enqueueOutboundText({
    waChatId: chat.waChatId,
    text: input.text.slice(0, 3500),
    clientRequestId: `${input.mirror ? "mirror-" : ""}${randomUUID()}`,
    adminId: input.adminId,
    allowCreateConversation: false,
  });
  if (!res.ok) {
    if (res.code === "RATE_LIMITED" || res.code === "SAFETY_CIRCUIT" || res.code === "RECONNECT_COOLDOWN") {
      return { ok: false, error: "RATE_LIMITED" };
    }
    if (res.code === "OUTBOUND_DISABLED") return { ok: false, error: "WHATSAPP_DOWN" };
    return { ok: false, error: "FAILED" };
  }
  return { ok: true };
}
