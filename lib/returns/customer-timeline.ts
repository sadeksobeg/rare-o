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
};

const STATUS_TO_INDEX: Record<string, number> = {
  PENDING: 0,
  AWAITING_INFO: 1,
  UNDER_REVIEW: 1,
  APPROVED: 2,
  AWAITING_ITEM: 2,
  REPLACEMENT_PENDING: 3,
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
  };
}

export function journeyStepLabel(
  step: CustomerJourneyStep,
  ar: boolean
): string {
  const map: Record<CustomerJourneyStep, { ar: string; en: string }> = {
    REQUESTED: { ar: "تم الطلب", en: "Requested" },
    REVIEW: { ar: "مراجعة", en: "Review" },
    SHIP: { ar: "شحن", en: "Ship" },
    INSPECT: { ar: "فحص", en: "Inspect" },
    RESOLVE: { ar: "استرداد / إغلاق", en: "Refund / close" },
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
        ? "قُبل طلبك. يرجى شحن القطعة وفق تعليمات الشحن وإرسال رقم التتبع."
        : "Approved. Please ship the piece per the shipping instructions and send the tracking number.";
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
