/** Client-safe shipment constants/types (no Prisma). */
export const SHIPMENT_STATUSES = [
  "CONFIRMED",
  "PACKED",
  "HANDED_OVER",
  "IN_TRANSIT",
  "ARRIVED",
  "DELIVERED",
  "FAILED",
  "RETURNED",
  "CANCELLED",
] as const;
export type ShipmentStatus = (typeof SHIPMENT_STATUSES)[number];

export const SHIPMENT_STATUS_AR: Record<string, string> = {
  CONFIRMED: "مؤكَّد",
  PACKED: "مغلَّف",
  HANDED_OVER: "سُلِّم للناقل",
  IN_TRANSIT: "في الطريق",
  ARRIVED: "وصل",
  DELIVERED: "تم التسليم",
  FAILED: "تعذّر التسليم",
  RETURNED: "مرتجع",
  CANCELLED: "ملغى",
};
export const SHIPMENT_STATUS_EN: Record<string, string> = {
  CONFIRMED: "Confirmed",
  PACKED: "Packed",
  HANDED_OVER: "Handed to carrier",
  IN_TRANSIT: "In transit",
  ARRIVED: "Arrived",
  DELIVERED: "Delivered",
  FAILED: "Delivery failed",
  RETURNED: "Returned",
  CANCELLED: "Cancelled",
};

export type ShipmentParentKind = "retail" | "wholesale" | "brokerage" | "unknown";

export const SHIPMENT_PARENT_AR: Record<ShipmentParentKind, string> = {
  retail: "تجزئة",
  wholesale: "جملة",
  brokerage: "فحص جودة",
  unknown: "—",
};
export const SHIPMENT_PARENT_EN: Record<ShipmentParentKind, string> = {
  retail: "Retail",
  wholesale: "Wholesale",
  brokerage: "Quality inspection",
  unknown: "—",
};

/** Statuses after which a shipment's details can no longer be edited. */
export const SHIPMENT_FINAL_STATUSES = ["DELIVERED", "RETURNED", "CANCELLED"];

export type AdminShipmentRow = {
  id: string;
  status: string;
  methodLabel: string;
  carrierLabel: string;
  destCountry: string;
  destCity: string;
  destAddress: string;
  recipientName: string;
  recipientPhone: string;
  trackingNumber: string | null;
  priceCharged: number;
  currency: string;
  publicToken: string;
  createdAt: string;
  parentKind: ShipmentParentKind;
  parentLabel: string;
  /** Admin page of the order the shipment belongs to. */
  parentHref: string | null;
  /** Customer or trader behind the order. */
  partyName: string;
  next: ShipmentStatus[];
  editable: boolean;
  events: { status: string; note: string; actor: string; at: string }[];
};

/** Prefill for the create form, taken from the order itself. */
export type ShippableRequest = {
  key: string;
  parentKind: "wholesale" | "brokerage";
  reference: string;
  partyName: string;
  statusLabel: string;
  prefill: {
    recipientName: string;
    recipientPhone: string;
    destCountry: string;
    destCity: string;
    methodCode: string;
    methodLabel: string;
    carrierLabel: string;
    trackingNumber: string;
    priceCharged: number | null;
    currency: string;
  };
};

/** Readable text for the shipment action error codes. */
export function shipmentErrorText(code: string, ar: boolean): string {
  const m: Record<string, [string, string]> = {
    VALIDATION: ["اختر الطلب أولاً.", "Choose the request first."],
    PARENT_NOT_FOUND: ["الطلب غير موجود — حدّث الصفحة.", "The request no longer exists — refresh the page."],
    SHIPMENT_EXISTS: ["لهذا الطلب شحنة قائمة بالفعل.", "This request already has an active shipment."],
    RECIPIENT_REQUIRED: ["اكتب اسم المستلم.", "Enter the recipient's name."],
    DESTINATION_REQUIRED: ["اكتب دولة الوجهة.", "Enter the destination country."],
    INVALID_PRICE: ["السعر يجب أن يكون رقماً من 0 فأكثر.", "The price must be a number, 0 or more."],
    INVALID_CURRENCY: ["العملة ثلاثة أحرف لاتينية، مثل USD أو AED.", "The currency is three letters, like USD or AED."],
    INVALID_TRANSITION: ["لا يمكن الانتقال إلى هذه الحالة من الحالة الحالية — حدّث الصفحة.", "That status can't follow the current one — refresh the page."],
    NOT_FOUND: ["الشحنة غير موجودة — حدّث الصفحة.", "The shipment no longer exists — refresh the page."],
    SHIPMENT_CLOSED: ["الشحنة مغلقة ولا يمكن تعديل بياناتها.", "The shipment is closed and can no longer be edited."],
    NO_CHANGES: ["لم يتغيّر شيء.", "Nothing changed."],
    UNAUTHORIZED: ["انتهت الجلسة — سجّل الدخول من جديد.", "Your session ended — sign in again."],
  };
  const hit = m[code];
  if (hit) return ar ? hit[0] : hit[1];
  return ar ? "تعذّر الحفظ، أعد المحاولة." : "Couldn’t save — please try again.";
}
