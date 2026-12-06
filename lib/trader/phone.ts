/**
 * One number, one form. Accepts +…, 00…, or a Syrian mobile written locally
 * (09xxxxxxxx). Returns E.164 digits, or null when it cannot be dialled.
 */
export function toInternationalDigits(raw: string | null | undefined): string | null {
  const text = (raw ?? "").trim();
  if (!/^\+?[\d\s().-]+$/.test(text)) return null;
  let d = text.replace(/\D/g, "");
  if (d.startsWith("00")) d = d.slice(2);
  else if (!text.startsWith("+") && /^09\d{8}$/.test(d)) d = `963${d.slice(1)}`;
  if (d.startsWith("0") || d.length < 10 || d.length > 15) return null;
  return d;
}
