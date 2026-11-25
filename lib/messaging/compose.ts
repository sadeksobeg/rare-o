/**
 * One layout for every outbound customer/trader message (WhatsApp + platform chat):
 * greeting, bold headline, short context, optional detail lines, a clearly separated link, signature.
 * Blank lines between blocks keep long messages readable; *bold* renders in WhatsApp.
 */
export type ComposeInput = {
  ar: boolean;
  /** Full or first name — only the first word is used in the casual greeting. */
  name?: string;
  /**
   * Trader-facing copy: «السيد {الاسم الكامل}».
   * WhatsApp omits the URL by default; set includePortalLink for platform inbox cards.
   */
  trader?: boolean;
  /** When true with trader, keep the portal URL so the inbox can render a request card. */
  includePortalLink?: boolean;
  headline: string;
  context?: string;
  details?: (string | null | undefined | false)[];
  note?: string | null;
  linkLabel?: string;
  link?: string;
};

export function firstName(name: string | null | undefined): string {
  return (name ?? "").trim().split(/\s+/)[0] ?? "";
}

export function composeMessage(m: ComposeInput): string {
  const first = firstName(m.name);
  const full = (m.name ?? "").trim();
  const blocks: string[] = [];
  if (m.trader && m.ar) {
    blocks.push(full ? `السيد ${full}،` : "السيد،");
  } else if (m.trader) {
    blocks.push(full ? `Dear ${full},` : "Hello,");
  } else {
    blocks.push(m.ar ? (first ? `مرحباً ${first}،` : "مرحباً،") : first ? `Hello ${first},` : "Hello,");
  }
  blocks.push([`*${m.headline}*`, ...(m.context ? [m.context] : [])].join("\n"));
  const details = (m.details ?? []).filter((d): d is string => Boolean(d));
  if (details.length) blocks.push(details.join("\n"));
  if (m.note?.trim()) blocks.push(m.note.trim());
  if (m.link && (!m.trader || m.includePortalLink)) {
    blocks.push(`${m.linkLabel ?? (m.ar ? "التفاصيل:" : "Details:")}\n${m.link}`);
  }
  blocks.push("RARE OUD");
  return blocks.join("\n\n");
}

/** WhatsApp text, plus the platform text that also carries the link (shown there as a card). */
export function bothTexts(m: ComposeInput): { text: string; platformText: string } {
  return { text: composeMessage(m), platformText: composeMessage({ ...m, includePortalLink: true }) };
}
