/**
 * What a desk conversation is about, for a small label in the inbox.
 * Pure: derived from system tags and the existing business link only.
 *
 * A return message carries `[RAREOUD-RETURNS]` and also the order number, so
 * the reference auto-link ties it to the retail request too; the returns tag
 * wins so the desk sees "Return", not "Retail order".
 */

/** Must equal RETURNS_WA_TAG in lib/returns/wa-handoff.ts (checked in tests). */
export const RETURNS_MESSAGE_MARKER = "[RAREOUD-RETURNS]";
/** System tag stored on WhatsAppConversation.tags. */
export const RETURNS_SYSTEM_TAG = "returns";

export type InboxChatKind =
  | "returns"
  | "retail"
  | "deal"
  | "wholesale"
  | "brokerage"
  | "trader"
  | "general";

/** System tags an inbound customer text should add to its conversation. */
export function systemTagsForInboundText(text: string | null | undefined): string[] {
  const t = text ?? "";
  return t.includes(RETURNS_MESSAGE_MARKER) ? [RETURNS_SYSTEM_TAG] : [];
}

export function inboxChatKind(input: {
  tags: readonly string[];
  linkType: string;
  isTrader: boolean;
  /** Message text the desk already holds (preview / thread); catches a return before it is tagged. */
  texts?: readonly (string | null | undefined)[];
}): InboxChatKind {
  if (input.tags.includes(RETURNS_SYSTEM_TAG)) return "returns";
  if (!input.isTrader && input.texts?.some((t) => (t ?? "").includes(RETURNS_MESSAGE_MARKER))) {
    return "returns";
  }
  switch (input.linkType) {
    case "retail_request":
      return "retail";
    case "deal_proposal":
      return "deal";
    case "wholesale_request":
      return "wholesale";
    case "brokerage_request":
      return "brokerage";
    default:
      return input.isTrader ? "trader" : "general";
  }
}

export function inboxChatKindLabel(kind: InboxChatKind, ar: boolean): string | null {
  const map: Record<InboxChatKind, [string, string] | null> = {
    returns: ["إرجاع", "Return"],
    retail: ["طلب تجزئة", "Retail order"],
    deal: ["صفقة", "Deal"],
    wholesale: ["جملة", "Wholesale"],
    brokerage: ["وساطة", "Brokerage"],
    trader: ["تاجر", "Trader"],
    general: null,
  };
  const row = map[kind];
  return row ? (ar ? row[0] : row[1]) : null;
}

/** Drop a leading `[RAREOUD-…] #INTENT` line from a preview so the list reads like the message. */
export function stripHandoffMarkerLine(text: string): string {
  return text.replace(/^\s*\[RAREOUD-[A-Z]+\][^\n]*\n?/, "").trim() || text;
}
