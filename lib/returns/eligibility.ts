/**
 * Admin eligibility strip — derived from request fields + policy snapshot.
 * Does not change retail order/payment logic.
 */
import type { ReturnPolicyPurchaseSnapshot } from "@/lib/returns/types";

export type EligibilityVerdict =
  | "eligible"
  | "window_expired"
  | "delivery_pending"
  | "excluded"
  | "change_of_mind_unavailable"
  | "unknown";

export type EligibilityStrip = {
  verdict: EligibilityVerdict;
  claimKind: string;
  windowDays: number;
  paidUsd: number;
  deliveryStatus: string;
  windowStartsAt: string | null;
  windowEndsAt: string | null;
  dayInWindow: number | null;
  snapshotCapturedAt: string | null;
  snapshotResponseSlaDays: number | null;
  labels: { ar: string; en: string };
};

function parseSnapshot(raw: unknown): ReturnPolicyPurchaseSnapshot | null {
  if (!raw || typeof raw !== "object") return null;
  return raw as ReturnPolicyPurchaseSnapshot;
}

export function buildEligibilityStrip(input: {
  claimKind: string;
  windowDays: number;
  paidUsd: number;
  deliveryStatus: string;
  windowStartsAt: Date | string | null;
  windowEndsAt: Date | string | null;
  policySnapshot?: unknown;
  now?: Date;
}): EligibilityStrip {
  const now = input.now ?? new Date();
  const snap = parseSnapshot(input.policySnapshot);
  const starts =
    input.windowStartsAt == null
      ? null
      : typeof input.windowStartsAt === "string"
        ? new Date(input.windowStartsAt)
        : input.windowStartsAt;
  const ends =
    input.windowEndsAt == null
      ? null
      : typeof input.windowEndsAt === "string"
        ? new Date(input.windowEndsAt)
        : input.windowEndsAt;

  let dayInWindow: number | null = null;
  if (starts && !Number.isNaN(starts.getTime()) && input.windowDays > 0) {
    const ms = now.getTime() - starts.getTime();
    dayInWindow = Math.max(
      1,
      Math.min(input.windowDays, Math.floor(ms / (24 * 60 * 60 * 1000)) + 1)
    );
  }

  const isDefect =
    input.claimKind === "DEFECT" || input.claimKind === "NOT_AS_DESCRIBED";
  const lineExcluded = Boolean(snap?.lines?.some((l) => l.returnsExcluded));

  let verdict: EligibilityVerdict = "unknown";
  if (lineExcluded && input.claimKind === "CHANGE_OF_MIND") {
    verdict = "excluded";
  } else if (input.claimKind === "CHANGE_OF_MIND" && input.windowDays <= 0) {
    verdict = "change_of_mind_unavailable";
  } else if (
    input.claimKind === "CHANGE_OF_MIND" &&
    input.deliveryStatus !== "DELIVERED" &&
    !starts
  ) {
    verdict = "delivery_pending";
  } else if (
    input.claimKind === "CHANGE_OF_MIND" &&
    ends &&
    !Number.isNaN(ends.getTime()) &&
    now.getTime() > ends.getTime()
  ) {
    verdict = "window_expired";
  } else if (isDefect || input.claimKind === "CHANGE_OF_MIND") {
    verdict = "eligible";
  }

  return {
    verdict,
    claimKind: input.claimKind,
    windowDays: input.windowDays,
    paidUsd: input.paidUsd,
    deliveryStatus: input.deliveryStatus,
    windowStartsAt:
      starts && !Number.isNaN(starts.getTime()) ? starts.toISOString() : null,
    windowEndsAt:
      ends && !Number.isNaN(ends.getTime()) ? ends.toISOString() : null,
    dayInWindow,
    snapshotCapturedAt: snap?.capturedAt ?? null,
    snapshotResponseSlaDays: snap?.responseSlaDays ?? null,
    labels: labelFor(verdict),
  };
}

function labelFor(v: EligibilityVerdict): { ar: string; en: string } {
  switch (v) {
    case "eligible":
      return { ar: "مؤهل ضمن السياسة", en: "Eligible under policy" };
    case "window_expired":
      return { ar: "انتهت نافذة تغيير الرأي", en: "Change-of-mind window expired" };
    case "delivery_pending":
      return {
        ar: "بانتظار تأكيد التسليم لبدء النافذة",
        en: "Awaiting delivery confirmation to start the window",
      };
    case "excluded":
      return {
        ar: "مستثنى من تغيير الرأي (مصنوع/منقوش)",
        en: "Excluded from change-of-mind (MTO/engraved)",
      };
    case "change_of_mind_unavailable":
      return {
        ar: "لا نافذة تغيير رأي لهذه الشريحة السعرية",
        en: "No change-of-mind window for this price band",
      };
    default:
      return { ar: "راجع التفاصيل يدوياً", en: "Review manually" };
  }
}
