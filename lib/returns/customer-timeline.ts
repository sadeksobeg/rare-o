import type { ReturnRequestStatus } from "@/lib/returns/types";

/** Spec journey: Request → Review → Ship → Inspect → Refund/Close */
export const CUSTOMER_JOURNEY_STEPS = [
  "REQUESTED",
  "REVIEW",
  "SHIP",
  "INSPECT",
  "RESOLVE",
] as const;

export type CustomerJourneyStep = (typeof CUSTOMER_JOURNEY_STEPS)[number];

export type CustomerJourneyState = {
  steps: Array<{
    id: CustomerJourneyStep;
    index: number;
    done: boolean;
    current: boolean;
  }>;
  currentStep: CustomerJourneyStep;
  /** 0–4 */
  currentIndex: number;
  /** How the file ended (or null while open) — names the last step honestly. */
  outcome: CustomerJourneyOutcome | null;
};

export type CustomerJourneyOutcome =
  | "REFUNDED"
  | "REPLACEMENT"
  | "REJECTED"
  | "CANCELLED"
  | "COMPLETED";

const STATUS_TO_OUTCOME: Record<string, CustomerJourneyOutcome> = {
  REFUNDED: "REFUNDED",
  REPLACEMENT_PENDING: "REPLACEMENT",
  REJECTED: "REJECTED",
  CANCELLED: "CANCELLED",
  COMPLETED: "COMPLETED",
};

const STATUS_TO_INDEX: Record<string, number> = {
  PENDING: 0,
  AWAITING_INFO: 1,
  UNDER_REVIEW: 1,
  APPROVED: 2,
  AWAITING_ITEM: 2,
  REPLACEMENT_PENDING: 4,
  REFUNDED: 4,
  REJECTED: 4,
  COMPLETED: 4,
  CANCELLED: 4,
};

export function journeyIndexForStatus(status: string): number {
  return STATUS_TO_INDEX[status] ?? 0;
}

export function buildCustomerJourney(status: string): CustomerJourneyState {
  const currentIndex = journeyIndexForStatus(status);
  const steps = CUSTOMER_JOURNEY_STEPS.map((id, index) => ({
    id,
    index,
    done: index < currentIndex,
    current: index === currentIndex,
  }));
  return {
    steps,
    currentStep: CUSTOMER_JOURNEY_STEPS[currentIndex]!,
    currentIndex,
    outcome: STATUS_TO_OUTCOME[status] ?? null,
  };
}

/** Last step label once the file has an outcome (else the generic label). */
export function journeyOutcomeLabel(
  outcome: CustomerJourneyOutcome | null,
  ar: boolean
): string | null {
  if (!outcome) return null;
  const map: Record<CustomerJourneyOutcome, { ar: string; en: string }> = {
    REFUNDED: { ar: "تم الاسترداد", en: "Refunded" },
    REPLACEMENT: { ar: "استبدال قيد التجهيز", en: "Replacement on its way" },
    REJECTED: { ar: "لم يُقبل الطلب", en: "Not accepted" },
    CANCELLED: { ar: "أُلغي الطلب", en: "Cancelled" },
    COMPLETED: { ar: "أُغلق الملف", en: "Closed" },
  };
  return ar ? map[outcome].ar : map[outcome].en;
}

export function journeyStepLabel(
  step: CustomerJourneyStep,
  ar: boolean
): string {
  const map: Record<CustomerJourneyStep, { ar: string; en: string }> = {
    REQUESTED: { ar: "استلمنا طلبك", en: "Request received" },
    REVIEW: { ar: "المراجعة", en: "Review" },
    SHIP: { ar: "شحن القطعة إلينا", en: "Ship the piece to us" },
    INSPECT: { ar: "الفحص", en: "Inspection" },
    RESOLVE: { ar: "الحل", en: "Resolution" },
  };
  return ar ? map[step].ar : map[step].en;
}

export function nextStepHint(
  status: string,
  ar: boolean,
  inspectSlaDays = 3
): string {
  switch (status as ReturnRequestStatus | string) {
    case "PENDING":
      return ar
        ? "نستلم طلبك ونراجعه خلال مهلة الرد المعتمدة."
        : "We received your request and will review it within the stated response window.";
    case "AWAITING_INFO":
      return ar
        ? "نحتاج رداً أو صوراً إضافية منك لمتابعة الطلب."
        : "We need a reply or extra photos from you to continue.";
    case "UNDER_REVIEW":
      return ar
        ? "الفريق يراجع الأدلة. سنحدّث الحالة عند انتهاء المراجعة."
        : "The team is reviewing the evidence. Status updates when review finishes.";
    case "APPROVED":
      return ar
        ? "قُبل طلبك. اشحن القطعة وفق التعليمات التي أرسلناها، ثم أرسل لنا رقم تتبع الشحنة عبر واتساب."
        : "Approved. Ship the piece using the instructions we sent, then send us the tracking number on WhatsApp.";
    case "AWAITING_ITEM":
      return ar
        ? `نفحص القطعة خلال ${inspectSlaDays} أيام عمل من وصولها، ثم نرد.`
        : `We inspect within ${inspectSlaDays} business days of arrival, then reply.`;
    case "REPLACEMENT_PENDING":
      return ar
        ? "الاستبدال قيد التجهيز أو الشحن."
        : "Replacement is being prepared or shipped.";
    case "REFUNDED":
      return ar
        ? "سُجّل الاسترداد بوسيلة الدفع الأصلية."
        : "Refund recorded via the original payment method.";
    case "REJECTED":
      return ar
        ? "أُغلق الطلب بالرفض بعد المراجعة. راجع الرسائل للتفاصيل."
        : "Closed as rejected after review. See messages for detail.";
    case "COMPLETED":
      return ar ? "أُغلق الملف. لا إجراء مطلوب." : "Closed. No further action needed.";
    case "CANCELLED":
      return ar ? "أُلغي الطلب." : "This request was cancelled.";
    default:
      return ar ? "سنتواصل عند أي تحديث." : "We will update you when anything changes.";
  }
}

/** Events safe to show on the customer track page. */
export function isCustomerVisibleEventKind(kind: string): boolean {
  return kind === "TEMPLATE" || kind === "CUSTOMER" || kind === "STATUS";
}
