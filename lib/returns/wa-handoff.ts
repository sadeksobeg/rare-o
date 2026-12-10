/**
 * Manual WhatsApp handoff for returns (WA-first).
 * Builds tagged prefilled messages only — never looks up orders or returns order data.
 */

export const RETURNS_WA_TAG = "[RAREOUD-RETURNS]";

export type ReturnsWaIntent =
  | "DEFECT"
  | "NOT_AS_DESCRIBED"
  | "CHANGE_OF_MIND"
  | "QUESTION"
  | "TRACK";

export type ReturnsWaHandoffInput = {
  locale: "ar" | "en";
  intent: ReturnsWaIntent;
  orderReference?: string;
  customerName?: string;
  customerPhone?: string;
  productName?: string;
  productSlug?: string;
  note?: string;
};

function intentLabel(intent: ReturnsWaIntent, ar: boolean): string {
  switch (intent) {
    case "DEFECT":
      return ar ? "تالف عند الاستلام" : "Damaged on delivery";
    case "NOT_AS_DESCRIBED":
      return ar ? "غير مطابق للوصف" : "Not as described";
    case "CHANGE_OF_MIND":
      return ar ? "تغيير رأي" : "Change of mind";
    case "TRACK":
      return ar ? "تتبع طلب قائم" : "Track existing request";
    default:
      return ar ? "استفسار عناية" : "Aftercare question";
  }
}

/** Pure message builder — no DB / no eligibility. Reads like a customer wrote it. */
export function buildReturnsWaHandoffMessage(
  input: ReturnsWaHandoffInput
): string {
  const ar = input.locale === "ar";
  // Tag + intent code on one line: staff search the tag, the code sorts the case.
  const lines: string[] = [
    `${RETURNS_WA_TAG} #${input.intent}`,
    ar
      ? `مرحباً، أودّ المساعدة بخصوص: ${intentLabel(input.intent, true)}.`
      : `Hello, I need help with: ${intentLabel(input.intent, false)}.`,
  ];

  const orderRef = input.orderReference?.trim();
  if (orderRef) {
    lines.push(ar ? `رقم الطلب: ${orderRef}` : `Order number: ${orderRef}`);
  }
  const product = input.productName?.trim();
  const slug = input.productSlug?.trim();
  if (product || slug) {
    const link = slug
      ? `${siteBaseUrl()}${ar ? "" : "/en"}/product/${encodeURIComponent(slug)}`
      : "";
    lines.push(
      [ar ? `القطعة: ${product || slug}` : `Piece: ${product || slug}`, link]
        .filter(Boolean)
        .join("\n")
    );
  }
  const name = input.customerName?.trim();
  if (name) {
    lines.push(ar ? `الاسم: ${name}` : `Name: ${name}`);
  }
  const phone = input.customerPhone?.trim();
  if (phone) {
    lines.push(ar ? `الهاتف: ${phone}` : `Phone: ${phone}`);
  }
  const note = input.note?.trim();
  if (note) {
    lines.push(ar ? `التفاصيل: ${note}` : `Details: ${note}`);
  }
  if (input.intent === "DEFECT" || input.intent === "NOT_AS_DESCRIBED") {
    lines.push(
      ar
        ? "سأرسل صوراً واضحة للقطعة والتغليف في هذه المحادثة."
        : "I will send clear photos of the piece and packaging in this chat."
    );
  }

  return lines.join("\n");
}

export function buildAdminTrackShareMessage(input: {
  locale: "ar" | "en";
  returnReference: string;
  trackUrl: string;
  customerName?: string;
}): string {
  const ar = input.locale === "ar";
  const name = input.customerName?.trim();
  if (ar) {
    return [
      RETURNS_WA_TAG,
      `مرجع الإرجاع: ${input.returnReference}`,
      name ? `مرحباً ${name}،` : "مرحباً،",
      "رابط تتبع طلب العناية (خاص بك):",
      input.trackUrl,
      "لا تشارك الرابط مع غيرك.",
    ].join("\n");
  }
  return [
    RETURNS_WA_TAG,
    `Return ref: ${input.returnReference}`,
    name ? `Hello ${name},` : "Hello,",
    "Your private aftercare track link:",
    input.trackUrl,
    "Please do not share this link.",
  ].join("\n");
}

export function siteBaseUrl(): string {
  return (
    process.env.NEXT_PUBLIC_SITE_URL ||
    process.env.SITE_URL ||
    "https://rareoud.com"
  ).replace(/\/+$/, "");
}

export function returnTrackPath(token: string): string {
  return `/returns/t/${encodeURIComponent(token)}`;
}

export function returnTrackAbsoluteUrl(token: string): string {
  return `${siteBaseUrl()}${returnTrackPath(token)}`;
}
