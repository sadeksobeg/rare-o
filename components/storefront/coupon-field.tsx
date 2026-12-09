"use client";

import { useState, useTransition } from "react";
import { BadgePercent, Check, X } from "lucide-react";
import { quoteCouponAction, type CouponQuoteView } from "@/app/lab/actions";
import type { Locale } from "@/lib/i18n/config";

/**
 * Coupon line for the request form. Rendered only for lab visitors until the
 * coupons launch; the server checks again when the request is sent.
 */
export function CouponField({
  locale,
  lines,
  shippingCost,
  getPhone,
}: {
  locale: Locale;
  lines: Array<{ productId: string; quantity: number }>;
  shippingCost: number | null;
  getPhone: () => string;
}) {
  const ar = locale === "ar";
  const [code, setCode] = useState("");
  const [applied, setApplied] = useState("");
  const [view, setView] = useState<CouponQuoteView | null>(null);
  const [pending, start] = useTransition();

  const apply = () =>
    start(async () => {
      const r = await quoteCouponAction({ code, phone: getPhone(), lines, shippingCost, locale: ar ? "ar" : "en" });
      setView(r);
      setApplied(r.ok ? r.code : "");
    });

  const money = (n: number, c: string) =>
    new Intl.NumberFormat(ar ? "ar-SY-u-nu-latn" : "en-US", { style: "currency", currency: c, maximumFractionDigits: 2 }).format(n);

  return (
    <div className="space-y-2 rounded-[var(--ro-r-sm)] border border-dashed border-[var(--ro-border-control)] p-3">
      <input type="hidden" name="couponCode" value={applied} />
      <label htmlFor="ro-coupon" className="flex items-center gap-2 text-sm font-medium text-ro-ink">
        <BadgePercent size={16} strokeWidth={1.5} aria-hidden />
        {ar ? "لديك كوبون؟" : "Have a coupon?"}
      </label>
      <div className="flex gap-2">
        <input
          id="ro-coupon"
          dir="ltr"
          value={code}
          onChange={(e) => {
            setCode(e.target.value.toUpperCase());
            if (applied) {
              setApplied("");
              setView(null);
            }
          }}
          placeholder="NEWYEAR27"
          autoComplete="off"
          className="min-h-11 flex-1 rounded-[var(--ro-r-sm)] border border-[var(--ro-border-control)] bg-ro-paper px-3 font-semibold tracking-[0.12em] text-ro-ink uppercase outline-none focus:outline focus:outline-2 focus:outline-offset-2 focus:outline-[var(--ro-focus)]"
        />
        {applied ? (
          <button
            type="button"
            className="min-h-11 rounded-[var(--ro-r-sm)] border border-[var(--ro-border-control)] px-3 text-sm"
            onClick={() => {
              setApplied("");
              setView(null);
              setCode("");
            }}
            aria-label={ar ? "إزالة الكوبون" : "Remove coupon"}
          >
            <X size={16} strokeWidth={1.5} aria-hidden />
          </button>
        ) : (
          <button
            type="button"
            disabled={!code.trim() || pending}
            onClick={apply}
            className="min-h-11 rounded-[var(--ro-r-sm)] bg-[var(--ro-plum-900)] px-4 text-sm font-semibold text-[var(--ro-paper)] disabled:opacity-50"
          >
            {pending ? "…" : ar ? "طبّق" : "Apply"}
          </button>
        )}
      </div>
      <p role="status" aria-live="polite" className="text-sm">
        {view?.ok ? (
          <span className="inline-flex items-center gap-1.5 text-[var(--ro-success-700,var(--ro-plum-900))]">
            <Check size={16} strokeWidth={1.5} aria-hidden />
            {view.freeShipping
              ? ar
                ? "شحن مجاني على هذا الطلب."
                : "Free shipping on this request."
              : ar
                ? `خصم ${money(view.discount, view.currency)} — يظهر في رسالة واتساب.`
                : `${money(view.discount, view.currency)} off — shown in the WhatsApp message.`}
          </span>
        ) : view && !view.ok ? (
          <span className="text-[var(--ro-danger-700)]">{view.message}</span>
        ) : (
          <span className="text-ro-muted">{ar ? "اكتب رقم هاتفك أولاً، فبعض الكوبونات مرتبطة بالرقم." : "Enter your phone first; some coupons belong to a number."}</span>
        )}
      </p>
    </div>
  );
}
