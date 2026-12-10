import type { RefusalCode } from "@/lib/coupons/engine";

type Locale = "ar" | "en";

function money(n: number, currency: string, locale: Locale): string {
  return new Intl.NumberFormat(locale === "ar" ? "ar-SY-u-nu-latn" : "en-US", {
    style: "currency",
    currency,
    maximumFractionDigits: n % 1 === 0 ? 0 : 2,
  }).format(n);
}

function date(d: Date, locale: Locale): string {
  return new Intl.DateTimeFormat(locale === "ar" ? "ar-SY-u-nu-latn" : "en-GB", {
    day: "numeric",
    month: "long",
    timeZone: "Asia/Damascus",
  }).format(d);
}

/** One clear sentence per rule (customer facing). */
export function refusalMessage(
  code: RefusalCode | "RATE_LIMITED",
  locale: Locale,
  detail?: { startsAt?: Date; missing?: number; currency?: string }
): string {
  const ar = locale === "ar";
  switch (code) {
    case "NOT_FOUND":
      return ar ? "هذا الكود غير صحيح، تأكد من كتابته." : "This code is not valid. Check how it is spelled.";
    case "NOT_ACTIVE":
      return ar ? "هذا الكود غير متاح حالياً." : "This code is not available right now.";
    case "NOT_STARTED":
      return detail?.startsAt
        ? ar
          ? `هذا الكوبون يبدأ في ${date(detail.startsAt, locale)}.`
          : `This coupon starts on ${date(detail.startsAt, locale)}.`
        : ar
          ? "هذا الكوبون لم يبدأ بعد."
          : "This coupon has not started yet.";
    case "EXPIRED":
      return ar ? "انتهت صلاحية هذا الكود." : "This code has expired.";
    case "EXHAUSTED":
      return ar ? "نفدت الكمية المتاحة من هذا الكوبون." : "This coupon has run out.";
    case "CODE_USED":
      return ar ? "هذا الكود استُخدم من قبل." : "This code has already been used.";
    case "PHONE_REQUIRED":
      return ar ? "أدخل رقم هاتفك أولاً، فهذا الكوبون مرتبط بالرقم." : "Enter your phone number first. This coupon belongs to a number.";
    case "OTHER_PHONE":
      return ar ? "هذا الكوبون مخصّص لرقم هاتف آخر." : "This coupon belongs to another phone number.";
    case "PHONE_LIMIT":
      return ar ? "استخدمت هذا الكوبون من قبل بهذا الرقم." : "You have already used this coupon with this number.";
    case "NO_ELIGIBLE":
      return ar ? "الكوبون لا يشمل القطع الموجودة في سلتك." : "The coupon does not cover the pieces in your cart.";
    case "ONLY_SALE":
      return ar ? "الكوبون لا يُطبَّق على القطع المخفّضة أصلاً." : "The coupon does not apply to pieces already on sale.";
    case "MIN_SUBTOTAL":
      return detail?.missing != null
        ? ar
          ? `أضف قطعاً بقيمة ${money(detail.missing, detail.currency ?? "USD", locale)} لتفعيل الكوبون.`
          : `Add ${money(detail.missing, detail.currency ?? "USD", locale)} more to use this coupon.`
        : ar
          ? "قيمة السلة أقل من الحد الأدنى لهذا الكوبون."
          : "The cart is below this coupon's minimum.";
    case "CURRENCY":
      return ar ? "الكوبون لا يُطبَّق على عملة هذه السلة." : "The coupon does not apply to this cart's currency.";
    case "RATE_LIMITED":
      return ar ? "محاولات كثيرة. انتظر قليلاً ثم حاول مجدداً." : "Too many tries. Wait a moment and try again.";
  }
}

export { money as formatCouponMoney, date as formatCouponDate };
