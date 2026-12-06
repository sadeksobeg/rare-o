/** Built-in reply templates for Phase A (editable library ships in Phase B). */

export type ReturnReplyTemplate = {
  id: string;
  labelAr: string;
  labelEn: string;
  bodyAr: string;
  bodyEn: string;
};

export const RETURN_REPLY_TEMPLATES: ReturnReplyTemplate[] = [
  {
    id: "shipping_instructions",
    labelAr: "تعليمات الشحن والتأمين",
    labelEn: "Shipping & insurance instructions",
    bodyAr:
      "شكراً لقبول طلبك. يرجى شحن القطعة بتغليف آمن مزدوج مع تأمين كافٍ، وإرسال رقم التتبع إلينا. نفحص القطعة خلال 3 أيام عمل من وصولها.",
    bodyEn:
      "Thank you — your request is approved. Please ship the piece with secure double packing and adequate insurance, and send us the tracking number. We inspect within 3 business days of arrival.",
  },
  {
    id: "request_photos",
    labelAr: "طلب صور إضافية",
    labelEn: "Request more photos",
    bodyAr:
      "لتقييم الطلب نحتاج صوراً أوضح للقطعة والتغليف من زوايا متعددة. فضلاً أرفقها عبر نفس القناة وسنتابع فوراً.",
    bodyEn:
      "To assess the request we need clearer photos of the piece and packaging from multiple angles. Please send them on the same channel and we will continue right away.",
  },
  {
    id: "confirm_receipt",
    labelAr: "تأكيد استلام القطعة",
    labelEn: "Confirm piece received",
    bodyAr: "استلمنا القطعة وبدأنا الفحص. سنوافيكم بالنتيجة خلال مهلة الفحص المعتمدة.",
    bodyEn:
      "We received the piece and started inspection. We will share the outcome within the stated inspection SLA.",
  },
  {
    id: "reject_misuse",
    labelAr: "رفض لتلف الاستعمال",
    labelEn: "Reject — use damage",
    bodyAr:
      "بعد الفحص تبين تلف ناتج عن الاستعمال وليس عيباً عند التسليم، لذلك لا يمكننا قبول الإرجاع وفق السياسة. نرفق ملخص الفحص عند الطلب.",
    bodyEn:
      "Inspection shows wear from use rather than a delivery defect, so we cannot accept the return under the policy. We can share the inspection summary on request.",
  },
  {
    id: "refund_done",
    labelAr: "تم الاسترداد",
    labelEn: "Refund completed",
    bodyAr:
      "تم تسجيل الاسترداد بالمبلغ والتاريخ المتفق عليهما عبر وسيلة الدفع الأصلية. إن تأخر ظهور المبلغ لدى البنك، أخبرنا وسنتابع.",
    bodyEn:
      "The refund has been recorded for the agreed amount and date via the original payment method. If your bank lags, tell us and we will follow up.",
  },
  {
    id: "outside_window",
    labelAr: "خارج المدة",
    labelEn: "Outside the window",
    bodyAr:
      "للأسف انتهت نافذة الإرجاع المعتمدة لهذا الطلب. يسعدنا اقتراح بدائل عناية أو صيانة إن رغبت.",
    bodyEn:
      "Unfortunately the return window for this order has ended. We are happy to suggest care or maintenance alternatives if you wish.",
  },
];

export function findReturnReplyTemplate(id: string): ReturnReplyTemplate | null {
  return RETURN_REPLY_TEMPLATES.find((t) => t.id === id) ?? null;
}
