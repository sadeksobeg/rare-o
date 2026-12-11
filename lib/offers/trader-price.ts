import { coercePlatformCurrency } from "@/lib/catalog/currency";

const ARABIC_DIGITS = /[٠-٩۰-۹]/g;
const toLatin = (d: string) => String((d.charCodeAt(0) - (d >= "۰" ? 0x06f0 : 0x0660)) % 10);

/** "١٬٢٥٠٫٥" or "1,250.5" → 1250.5. Empty → null (no price). */
export function parseOfferTraderPrice(
  rawPrice: FormDataEntryValue | null,
  rawCurrency: FormDataEntryValue | null
): { ok: true; price: number | null; currency: string | null } | { ok: false } {
  const text = String(rawPrice ?? "")
    .replace(ARABIC_DIGITS, toLatin)
    .replace(/[٬,\s]/g, "")
    .replace(/٫/g, ".")
    .trim();
  if (!text) return { ok: true, price: null, currency: null };
  if (!/^\d{1,12}(\.\d{1,2})?$/.test(text)) return { ok: false };
  const price = Number(text);
  if (!Number.isFinite(price) || price <= 0) return { ok: false };
  return { ok: true, price, currency: coercePlatformCurrency(String(rawCurrency ?? "")) };
}
