import type { PillTone } from "@/components/ui-kit";
import { RETURN_REQUEST_STATUSES, type ReturnRequestStatus } from "@/lib/returns/types";

export function returnStatusLabel(status: string, ar: boolean): string {
  const map: Record<string, { ar: string; en: string }> = {
    PENDING: { ar: "بانتظار المراجعة", en: "Pending review" },
    UNDER_REVIEW: { ar: "قيد الفحص", en: "Under review" },
    APPROVED: { ar: "مقبول", en: "Approved" },
    REJECTED: { ar: "مرفوض", en: "Rejected" },
    REPLACEMENT_PENDING: { ar: "استبدال قيد التنفيذ", en: "Replacement pending" },
    COMPLETED: { ar: "مكتمل", en: "Completed" },
    CANCELLED: { ar: "ملغى", en: "Cancelled" },
  };
  const row = map[status];
  if (!row) return status;
  return ar ? row.ar : row.en;
}

export function returnStatusTone(status: string): PillTone {
  switch (status) {
    case "PENDING":
      return "warn";
    case "UNDER_REVIEW":
      return "info";
    case "APPROVED":
    case "REPLACEMENT_PENDING":
      return "ok";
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
    UNDER_REVIEW: {
      ar: "الفريق يراجع القطعة أو الأدلة. حدّث الحالة عند انتهاء الفحص.",
      en: "Team is reviewing the piece or evidence. Update when inspection finishes.",
    },
    APPROVED: {
      ar: "قُبل الطلب. رتّب الاستبدال أو الاسترداد وسجّل النتيجة.",
      en: "Approved. Arrange replacement or refund and record the outcome.",
    },
    REJECTED: {
      ar: "رُفض بعد المراجعة. اترك ملاحظة واضحة للعميل في السجل.",
      en: "Rejected after review. Leave a clear note for the customer trail.",
    },
    REPLACEMENT_PENDING: {
      ar: "الاستبدال قيد التجهيز أو الشحن. أغلِق عند اكتمال التسليم البديل.",
      en: "Replacement is being prepared or shipped. Close when the new piece is done.",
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
  };
  const row = map[kind];
  if (!row) return kind;
  return ar ? row.ar : row.en;
}

export const RETURN_STATUS_FILTERS: Array<"" | ReturnRequestStatus> = [
  "",
  ...RETURN_REQUEST_STATUSES,
];

/** Statuses that usually need a human next action. */
export const RETURN_ATTENTION_STATUSES: ReturnRequestStatus[] = [
  "PENDING",
  "UNDER_REVIEW",
  "REPLACEMENT_PENDING",
];
