/**
 * Photos a customer sent on WhatsApp for a return file.
 * Returns are WhatsApp-first: the customer sends pictures in the chat, not
 * through a site upload. This reads them for the admin file page — read-only,
 * served through the admin-gated /api/media/whatsapp route.
 *
 * A chat belongs to the file when it is linked to the file's retail order, or
 * when its number matches the customer's phone (last 9 digits).
 */
import { prisma } from "@/lib/db/prisma";
import { mediaUrl, parseStorageKey } from "@/lib/whatsapp/media";

export type ReturnWhatsAppPhoto = {
  id: string;
  kind: "image" | "video";
  url: string;
  thumbUrl: string | null;
  caption: string;
  at: string;
  conversationId: string;
};

const LOOKBACK_DAYS = 14;

export async function listReturnWhatsAppPhotos(input: {
  customerPhone: string;
  retailRequestId: string | null;
  createdAt: Date;
}): Promise<ReturnWhatsAppPhoto[]> {
  const tail = input.customerPhone.replace(/\D/g, "").slice(-9);
  const or: { participantE164?: { endsWith: string }; linkType?: string; linkId?: string }[] = [];
  if (tail.length === 9) or.push({ participantE164: { endsWith: tail } });
  if (input.retailRequestId) {
    or.push({ linkType: "retail_request", linkId: input.retailRequestId });
  }
  if (!or.length) return [];

  try {
    const chats = await prisma.whatsAppConversation.findMany({
      where: { OR: or, traderId: null },
      select: { id: true },
      take: 5,
    });
    if (!chats.length) return [];
    const since = new Date(input.createdAt.getTime() - LOOKBACK_DAYS * 86_400_000);
    const rows = await prisma.whatsAppMessage.findMany({
      where: {
        conversationId: { in: chats.map((c) => c.id) },
        direction: "inbound",
        messageType: { in: ["image", "video"] },
        storageKey: { not: null },
        createdAt: { gte: since },
      },
      select: {
        id: true,
        messageType: true,
        storageKey: true,
        thumbnailKey: true,
        caption: true,
        waTimestamp: true,
        createdAt: true,
        conversationId: true,
      },
      orderBy: { createdAt: "asc" },
      take: 40,
    });
    const out: ReturnWhatsAppPhoto[] = [];
    for (const m of rows) {
      const parsed = m.storageKey ? parseStorageKey(m.storageKey) : null;
      if (!parsed) continue;
      const thumb = m.thumbnailKey ? parseStorageKey(m.thumbnailKey) : null;
      out.push({
        id: m.id,
        kind: m.messageType === "video" ? "video" : "image",
        url: mediaUrl(parsed.conversationId, parsed.fileName),
        thumbUrl: thumb ? mediaUrl(thumb.conversationId, thumb.fileName) : null,
        caption: (m.caption || "").slice(0, 200),
        at: (m.waTimestamp ?? m.createdAt).toISOString(),
        conversationId: m.conversationId,
      });
    }
    return out;
  } catch {
    return []; // the file page must never fail because of the inbox
  }
}
