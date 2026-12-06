import {
  DEFAULT_RETURN_COPY,
  DEFAULT_RETURN_TIERS,
} from "@/lib/returns/policy";
import type { ReturnPolicyCopy, ReturnTierView } from "@/lib/returns/types";

/** Frozen v1.0 numbers — keep in sync with docs/returns/BASELINE-v1.0.md */
export const RETURN_BASELINE_VERSION = "1.0" as const;

export const RETURN_BASELINE = {
  version: RETURN_BASELINE_VERSION,
  defectReportDays: 7,
  changeOfMindMinUsd: 100,
  changeOfMindDays: 14,
  under100WindowDays: 0,
  responseSlaDays: 3,
  inspectSlaDays: 3,
  refundSlaDays: 14,
  verifyMaxAttempts: 5,
  verifyWindowMinutes: 15,
  maxPhotos: 4,
  refundOriginalOutboundShippingOnDefect: true,
  buyerPaysChangeOfMindReturnShipping: true,
} as const;

export function baselineCopy(): ReturnPolicyCopy {
  return { ...DEFAULT_RETURN_COPY };
}

export function baselineTiers(): Omit<ReturnTierView, "id">[] {
  return DEFAULT_RETURN_TIERS.map((t) => ({ ...t }));
}

/** Soft guardrails — saving below these should warn + require a written reason (does not block). */
export function detectBaselineWarnings(input: {
  tiers: { minUsd: number; maxUsd: number | null; windowDays: number; active: boolean }[];
  copy: Pick<ReturnPolicyCopy, "returnShippingAr" | "returnShippingEn" | "defectCoverAr" | "defectCoverEn">;
  enabled: boolean;
}): string[] {
  const warnings: string[] = [];
  const active = input.tiers.filter((t) => t.active);
  for (const t of active) {
    if (t.minUsd >= RETURN_BASELINE.changeOfMindMinUsd && t.windowDays > 0 && t.windowDays < RETURN_BASELINE.changeOfMindDays) {
      warnings.push(
        `COM_WINDOW_BELOW_14:${t.minUsd}-${t.maxUsd ?? "inf"}=${t.windowDays}`
      );
    }
  }
  const ship = `${input.copy.returnShippingAr} ${input.copy.returnShippingEn}`.toLowerCase();
  if (
    !ship.includes("أصلية") &&
    !ship.includes("original")
  ) {
    warnings.push("ORIGINAL_SHIPPING_REFUND_TEXT_MISSING");
  }
  const defect = `${input.copy.defectCoverAr} ${input.copy.defectCoverEn}`;
  if (!/7/.test(defect) || (!defect.includes("تالف") && !defect.toLowerCase().includes("damaged"))) {
    warnings.push("DEFECT_COVER_TEXT_WEAKENED");
  }
  return warnings;
}
