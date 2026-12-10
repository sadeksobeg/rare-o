/** Small wording helpers shared by the returns page and the piece panel. */
import type { ReturnShippingPayer } from "@/lib/returns/types";

/** Arabic day count: يوم واحد، يومان، 3–10 أيام، 11+ يوماً. */
export function arDays(n: number): string {
  if (n === 1) return "يوم واحد";
  if (n === 2) return "يومان";
  if (n >= 3 && n <= 10) return `${n} أيام`;
  return `${n} يوماً`;
}

/** Unit word only, for a big numeral set apart from its unit. */
export function arUnit(n: number): string {
  if (n === 1) return "يوم";
  if (n === 2) return "يومان";
  if (n >= 3 && n <= 10) return "أيام";
  return "يوماً";
}

export function payerLabel(payer: ReturnShippingPayer, ar: boolean): string {
  switch (payer) {
    case "merchant":
      return ar ? "علينا" : "On us";
    case "shared":
      return ar ? "مناصفة بيننا" : "Shared between us";
    default:
      return ar ? "عليك، بشحن مؤمَّن" : "On you, insured";
  }
}

/** First "N days" in the published defect text, so a summary never drifts from it. */
export function defectDaysFromCopy(text: string): number | null {
  const m = text.match(/(\d{1,2})\s*(?:أيام|يوماً|يوم|days?)/);
  if (!m) return null;
  const n = Number(m[1]);
  return Number.isFinite(n) && n > 0 ? n : null;
}
