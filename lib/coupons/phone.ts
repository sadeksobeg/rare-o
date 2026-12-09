/**
 * The phone is the customer's identity for coupons. We key on the last 9 digits,
 * the same rule the CRM uses to recognise a returning customer
 * (lib/retail-request/service.ts), so a coupon, the customer record and the
 * WhatsApp chat all point at the same person whatever prefix was typed.
 *   +963 933 123 456 · 0933123456 · 00963933123456  →  933123456
 */
export const PHONE_KEY_LENGTH = 9;

export function phoneDigits(raw: string | null | undefined): string {
  return (raw ?? "").replace(/[^\d]/g, "").replace(/^00/, "");
}

/** null when the number is too short to be a real phone. */
export function phoneKey(raw: string | null | undefined): string | null {
  const d = phoneDigits(raw);
  if (d.length < 8 || d.length > 15) return null;
  return d.slice(-PHONE_KEY_LENGTH);
}

/** For lists shown to staff: keep the first and last digits only. */
export function maskPhone(display: string): string {
  const d = phoneDigits(display);
  if (d.length < 6) return display;
  return `+${d.slice(0, 3)} ••• ${d.slice(-3)}`;
}

/** Split a pasted list (new lines, commas, semicolons, Arabic commas) into unique keys. */
export function parsePhoneList(text: string): {
  valid: Array<{ key: string; display: string }>;
  duplicates: string[];
  rejected: string[];
} {
  const seen = new Set<string>();
  const valid: Array<{ key: string; display: string }> = [];
  const duplicates: string[] = [];
  const rejected: string[] = [];
  for (const raw of text.split(/[\n,;،؛]+/)) {
    const display = raw.trim();
    if (!display) continue;
    const key = phoneKey(display);
    if (!key) {
      rejected.push(display);
      continue;
    }
    if (seen.has(key)) {
      duplicates.push(display);
      continue;
    }
    seen.add(key);
    valid.push({ key, display });
  }
  return { valid, duplicates, rejected };
}
