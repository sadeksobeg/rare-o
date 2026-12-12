/**
 * When a published offer is on show. Pure, so the storefront, the admin list
 * and the regression script all agree on the same answer.
 */

/** "soldout" is set by the admin views (lib/offers/sold-out.ts); offerLiveState only reads the window. */
export type OfferLiveState = "draft" | "scheduled" | "live" | "soldout" | "ended" | "hidden";

export const OFFER_LIVE_STATES: readonly OfferLiveState[] = [
  "live",
  "scheduled",
  "soldout",
  "ended",
  "draft",
  "hidden",
];

export type OfferWindow = {
  status: string;
  startsAt?: Date | null;
  endsAt?: Date | null;
};

export function offerLiveState(offer: OfferWindow, now: Date = new Date()): OfferLiveState {
  if (offer.status === "draft") return "draft";
  if (offer.status !== "published") return "hidden";
  if (offer.endsAt && offer.endsAt.getTime() <= now.getTime()) return "ended";
  if (offer.startsAt && offer.startsAt.getTime() > now.getTime()) return "scheduled";
  return "live";
}

/** Prisma filter: inside the optional window at `now`. Ends are exclusive. */
export function offerWindowWhere(now: Date = new Date()) {
  return {
    AND: [
      { OR: [{ startsAt: null }, { startsAt: { lte: now } }] },
      { OR: [{ endsAt: null }, { endsAt: { gt: now } }] },
    ],
  };
}

/** Parse an ISO string from the admin form. Empty or invalid → null. */
export function parseOfferMoment(value: unknown): Date | null {
  if (typeof value !== "string") return null;
  const raw = value.trim();
  if (!raw) return null;
  const d = new Date(raw);
  return Number.isNaN(d.getTime()) ? null : d;
}

/** One point per line, at most five, each at most 140 characters. */
export function parseOfferHighlights(text: string | null | undefined): string[] {
  if (!text) return [];
  return text
    .split(/\r?\n/)
    .map((line) => line.replace(/^[\s\-•·*]+/, "").trim())
    .filter(Boolean)
    .slice(0, 5)
    .map((line) => line.slice(0, 140));
}

/** Whole days, hours and minutes left. Null once the moment has passed. */
export function timeLeft(
  endsAt: Date,
  now: Date = new Date()
): { days: number; hours: number; minutes: number } | null {
  const ms = endsAt.getTime() - now.getTime();
  if (ms <= 0) return null;
  const minutes = Math.floor(ms / 60_000);
  return {
    days: Math.floor(minutes / 1440),
    hours: Math.floor((minutes % 1440) / 60),
    minutes: minutes % 60,
  };
}
