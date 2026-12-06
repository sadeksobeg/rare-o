export type PlatformLinkKind =
  | "deal"
  | "wholesale"
  | "brokerage"
  | "request"
  | "invoice"
  | "shipment";

export type ClassifiedPlatformLink = {
  kind: PlatformLinkKind;
  id: string;
  path: string;
};

const HOSTS = new Set(["rareoud.com", "www.rareoud.com", "localhost", "127.0.0.1"]);

const ROUTES: { kind: PlatformLinkKind; re: RegExp }[] = [
  { kind: "deal", re: /^\/(?:trader|admin)\/deals\/([a-z0-9]{8,40})\/?$/i },
  { kind: "wholesale", re: /^\/(?:trader|admin)\/wholesale\/([a-z0-9]{8,40})\/?$/i },
  { kind: "brokerage", re: /^\/(?:trader|admin)\/brokerage\/([a-z0-9]{8,40})\/?$/i },
  { kind: "request", re: /^\/admin\/requests\/([a-z0-9]{8,40})\/?$/i },
  { kind: "invoice", re: /^\/(?:deal-invoice|wholesale-invoice|brokerage-invoice|invoice)\/([A-Za-z0-9_-]{8,80})\/?$/ },
  { kind: "shipment", re: /^\/track\/([A-Za-z0-9_-]{8,80})\/?$/ },
];

/** Internal platform URL that should open in this tab as a card, not a raw link. */
export function classifyPlatformHref(raw: string): ClassifiedPlatformLink | null {
  let url: URL;
  try {
    url = raw.startsWith("/") ? new URL(raw, "https://rareoud.com") : new URL(raw);
  } catch {
    return null;
  }
  if (!raw.startsWith("/") && !HOSTS.has(url.hostname)) return null;
  if (url.username || url.password) return null;
  const path = url.pathname;
  if (!path.startsWith("/") || path.startsWith("//") || path.includes("\\")) return null;
  for (const route of ROUTES) {
    const id = path.match(route.re)?.[1];
    if (id) return { kind: route.kind, id, path };
  }
  return null;
}
