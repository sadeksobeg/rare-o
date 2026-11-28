/** Text an editor left as a stand-in ("Null", "فارغ", "test"...) is not content: treat it as empty. Safe for the browser. */
const PLACEHOLDER = /^(فارغ|غير موجود|لا يوجد|لا شيء|بدون|تجربة|تجريبي|test|none|null|undefined|nil|nan|n\/?a|empty|-+|\.+|—)$/i;
export function meaningful(text: string | null | undefined): string {
  const t = (text ?? "").trim();
  return PLACEHOLDER.test(t) ? "" : t;
}
