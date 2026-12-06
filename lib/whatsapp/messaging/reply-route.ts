/**
 * Single source of truth for where an admin reply goes. Pure — imported by
 * both the composer (to tell the admin up front) and the send action (to
 * actually route), so the UI can never promise a channel the server won't use.
 *
 *  - WhatsApp is live           → whatsapp
 *  - not live, trader account   → platform (the trader reads /trader/messages)
 *  - not live, no account       → none (nobody would ever read it)
 */
export type ReplyRoute =
  | { channel: "whatsapp" }
  | { channel: "platform"; reason: "wa_unavailable" | "platform_only" | "chosen" | "default" }
  | { channel: "none"; reason: "wa_unavailable_no_account" };

export type ReplyRouteInput = {
  /** CONNECTED, outbound enabled, kill switch off */
  whatsappLive: boolean;
  /** Conversation is owned by a trader account that can sign in */
  hasPlatformAccount: boolean;
  /** Synthetic `…@platform.local` thread — there is no WhatsApp JID to send to */
  platformOnly: boolean;
  /** The admin's explicit choice in the composer; wins whenever it can be honoured. */
  requested?: ReplyChannel | null;
  /** Where replies go when nobody chose. */
  preferred?: ReplyChannel | null;
};

export type ReplyChannel = "platform" | "whatsapp";

/**
 * Where a conversation should be answered when the admin has not chosen.
 * A number that has never been seen on WhatsApp is not a WhatsApp chat: a
 * message queued to it may wait forever, so the platform is the safe default.
 */
export function defaultReplyChannel(input: {
  hasPlatformAccount: boolean;
  /** Real WhatsApp traffic exists in this conversation */
  waReachable: boolean;
  /** Trader/admin setting: auto | platform | whatsapp */
  preference: string | null;
  lastInboundChannel: string | null;
}): ReplyChannel {
  if (!input.hasPlatformAccount) return "whatsapp";
  if (!input.waReachable || input.preference === "platform") return "platform";
  if (input.preference === "whatsapp") return "whatsapp";
  return input.lastInboundChannel === "platform" ? "platform" : "whatsapp";
}

export function parseReplyChannel(raw: unknown): ReplyChannel | null {
  return raw === "platform" || raw === "whatsapp" ? raw : null;
}

export function isPlatformOnlyChatId(waChatId: string): boolean {
  return waChatId.toLowerCase().endsWith("@platform.local");
}

export function isWhatsAppLive(health: {
  state: string;
  outboundEnabled: boolean;
  outboundKillSwitch: boolean;
}): boolean {
  return (
    health.state === "CONNECTED" &&
    health.outboundEnabled &&
    !health.outboundKillSwitch
  );
}

export function resolveReplyRoute(input: ReplyRouteInput): ReplyRoute {
  if (input.platformOnly) {
    return input.hasPlatformAccount
      ? { channel: "platform", reason: "platform_only" }
      : { channel: "none", reason: "wa_unavailable_no_account" };
  }
  const wanted = input.requested ?? input.preferred ?? null;
  if (wanted === "platform" && input.hasPlatformAccount) {
    return { channel: "platform", reason: input.requested ? "chosen" : "default" };
  }
  if (input.whatsappLive) return { channel: "whatsapp" };
  if (input.hasPlatformAccount) {
    return { channel: "platform", reason: "wa_unavailable" };
  }
  return { channel: "none", reason: "wa_unavailable_no_account" };
}
