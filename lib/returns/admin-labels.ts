import type { PillTone } from "@/components/ui-kit";
import { RETURN_REQUEST_STATUSES, type ReturnRequestStatus } from "@/lib/returns/types";

export function returnStatusLabel(status: string, ar: boolean): string {
  const map: Record<string, { ar: string; en: string }> = {
    PENDING: { ar: "جديد", en: "New" },
    AWAITING_INFO: { ar: "بانتظار معلومات", en: "Awaiting info" },
    UNDER_REVIEW: { ar: "قيد الفحص", en: "Under review" },
    APPROVED: { ar: "مقبول", en: "Approved" },
    AWAITING_ITEM: { ar: "بانتظار القطعة", en: "Awaiting item" },
    REPLACEMENT_PENDING: { ar: "استبدال قيد التنفيذ", en: "Replacement pending" },
    REFUNDED: { ar: "مسترد", en: "Refunded" },
    REJECTED: { ar: "مرفوض", en: "Rejected" },
    COMPLETED: { ar: "مغلق", en: "Closed" },
    CANCELLED: { ar: "ملغى", en: "Cancelled" },
  };
  const row = map[status];
  if (!row) return status;
  return ar ? row.ar : row.en;
}

export function returnStatusTone(status: string): PillTone {
  switch (status) {
    case "PENDING":
    case "AWAITING_INFO":
      return "warn";
    case "UNDER_REVIEW":
    case "AWAITING_ITEM":
      return "info";
    case "APPROVED":
    case "REPLACEMENT_PENDING":
      return "ok";
    case "REFUNDED":
    case "COMPLETED":
      return "new";
    case "REJECTED":
    case "CANCELLED":
      return "err";
    default:
      return "no";
  }
}

export function returnStatusHint(status: string, ar: boolean): string {
  const map: Record<string, { ar: string; en: string }> = {
    PENDING: {
      ar: "طلب جديد — تحقق من الرقم والصور والتسليم قبل اتخاذ قرار.",
      en: "New request — verify order, photos, and delivery before deciding.",
    },
    AWAITING_INFO: {
      ar: "بانتظار رد أو صور إضافية من العميل.",
      en: "Waiting for customer reply or extra photos.",
    },
    UNDER_REVIEW: {
      ar: "الفريق يراجع القطعة أو الأدلة. حدّث الحالة عند انتهاء الفحص.",
      en: "Team is reviewing the piece or evidence. Update when inspection finishes.",
    },
    APPROVED: {
      ar: "قُبل الطلب. رتّب الاستبدال أو الاسترداد وسجّل النتيجة.",
      en: "Approved. Arrange replacement or refund and record the outcome.",
    },
    AWAITING_ITEM: {
      ar: "بانتظار وصول القطعة للفحص.",
      en: "Waiting for the piece to arrive for inspection.",
    },
    REJECTED: {
      ar: "رُفض بعد المراجعة. اترك ملاحظة واضحة للعميل في السجل.",
      en: "Rejected after review. Leave a clear note for the customer trail.",
    },
    REPLACEMENT_PENDING: {
      ar: "الاستبدال قيد التجهيز أو الشحن. أغلِق عند اكتمال التسليم البديل.",
      en: "Replacement is being prepared or shipped. Close when the new piece is done.",
    },
    REFUNDED: {
      ar: "سُجّل الاسترداد. راجع المبلغ والتاريخ في السجل.",
      en: "Refund recorded. Check amount and date in the log.",
    },
    COMPLETED: {
      ar: "أُغلق الملف. لا إجراء مطلوب.",
      en: "Closed. No further action required.",
    },
    CANCELLED: {
      ar: "أُلغي الطلب (عميل أو إدارة).",
      en: "Cancelled by customer or admin.",
    },
  };
  const row = map[status];
  if (!row) return "";
  return ar ? row.ar : row.en;
}

export function returnClaimLabel(kind: string, ar: boolean): string {
  const map: Record<string, { ar: string; en: string }> = {
    DEFECT: { ar: "تالف عند الاستلام", en: "Damaged on delivery" },
    NOT_AS_DESCRIBED: { ar: "غير مطابق للوصف", en: "Not as described" },
    CHANGE_OF_MIND: { ar: "تغيير رأي", en: "Change of mind" },
  };
  const row = map[kind];
  if (!row) return kind;
  return ar ? row.ar : row.en;
}

export function returnEventKindLabel(kind: string, ar: boolean): string {
  const map: Record<string, { ar: string; en: string }> = {
    STATUS: { ar: "تغيير الحالة", en: "Status changed" },
    NOTE: { ar: "ملاحظة", en: "Note" },
    DELIVERY_OVERRIDE: { ar: "تعديل التسليم", en: "Delivery override" },
    REFUND: { ar: "تسجيل استرداد", en: "Refund recorded" },
    TEMPLATE: { ar: "رد بقالب", en: "Template reply" },
    ASSIGN: { ar: "تعيين مسؤول", en: "Assignee set" },
    CUSTOMER: { ar: "رسالة عميل", en: "Customer message" },
    TRACK_LINK_COPY: { ar: "نسخ رابط التتبع", en: "Track link copied" },
    TRACK_WA_OPEN: { ar: "فتح واتساب بالرابط", en: "WhatsApp opened with link" },
  };
  const row = map[kind];
  if (!row) return kind;
  return ar ? row.ar : row.en;
}

export const RETURN_STATUS_FILTERS: Array<"" | ReturnRequestStatus> = [
  "",
  ...RETURN_REQUEST_STATUSES,
];

export const RETURN_ATTENTION_STATUSES: ReturnRequestStatus[] = [
  "PENDING",
  "AWAITING_INFO",
  "UNDER_REVIEW",
  "AWAITING_ITEM",
  "REPLACEMENT_PENDING",
];

export const RETURN_OPEN_STATUSES: ReturnRequestStatus[] = [
  "PENDING",
  "AWAITING_INFO",
  "UNDER_REVIEW",
  "APPROVED",
  "AWAITING_ITEM",
  "REPLACEMENT_PENDING",
];

export const RETURN_TIMELINE_STEPS: ReturnRequestStatus[] = [
  "PENDING",
  "APPROVED",
  "AWAITING_ITEM",
  "UNDER_REVIEW",
  "REFUNDED",
];

/** What the team should do next on a file, in one short imperative line. */
export function returnNextAction(status: string, ar: boolean): string {
  const map: Record<string, { ar: string; en: string }> = {
    PENDING: { ar: "راجع الطلب وقرّر", en: "Review and decide" },
    AWAITING_INFO: { ar: "بانتظار صور أو رد العميل", en: "Waiting on the customer" },
    UNDER_REVIEW: { ar: "أكمل المراجعة وقرّر", en: "Finish review and decide" },
    APPROVED: { ar: "أرسل تعليمات الشحن للعميل", en: "Send shipping instructions" },
    AWAITING_ITEM: { ar: "استلم القطعة وافحصها", en: "Receive and inspect the piece" },
    REPLACEMENT_PENDING: { ar: "اشحن البديل ثم أغلق الملف", en: "Ship the replacement, then close" },
    REFUNDED: { ar: "أغلق الملف", en: "Close the file" },
    REJECTED: { ar: "أغلق الملف أو أعده للمراجعة", en: "Close, or reopen for review" },
    COMPLETED: { ar: "لا شيء — الملف مغلق", en: "Nothing — file closed" },
    CANCELLED: { ar: "لا شيء — الملف ملغى", en: "Nothing — file cancelled" },
  };
  const row = map[status];
  if (!row) return "";
  return ar ? row.ar : row.en;
}

/** Customer-facing delivery state, for the admin create form. */
export function returnDeliveryLabel(state: string, ar: boolean): string {
  const map: Record<string, { ar: string; en: string }> = {
    DELIVERED: { ar: "تم التسليم", en: "Delivered" },
    IN_TRANSIT: { ar: "قيد الشحن", en: "In transit" },
    NOT_SHIPPED: { ar: "لم يُشحن بعد", en: "Not shipped yet" },
    UNKNOWN: { ar: "غير معروف", en: "Unknown" },
  };
  const row = map[state];
  if (!row) return state;
  return ar ? row.ar : row.en;
}
