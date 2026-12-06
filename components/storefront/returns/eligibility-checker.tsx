"use client";

import { useState, useTransition } from "react";
import { ShieldCheck, Sparkles } from "lucide-react";

import { checkReturnEligibilityAction } from "@/app/returns-actions";
import type { EligibilityLineView } from "@/lib/returns/customer-service";
import type { Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { href } from "@/lib/href";
import Link from "next/link";

function mapError(code: string, t: Dictionary["returns"], ar: boolean): string {
  switch (code) {
    case "ORDER_VERIFY_FAILED":
    case "INVALID":
      return t.errVerify;
    case "RATE_LIMIT":
      return t.errRate;
    case "POLICY_DISABLED":
      return ar
        ? "سياسة الإرجاع غير مفعّلة حالياً."
        : "Return policy is not active right now.";
    case "DELIVERY_PENDING":
      return t.errDelivery;
    default:
      return t.errGeneric;
  }
}

export function EligibilityChecker({
  locale,
  dict,
}: {
  locale: Locale;
  dict: Dictionary;
}) {
  const ar = locale === "ar";
  const t = dict.returns;
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{
    orderReference: string;
    deliveryStatus: string;
    defectCoverDays: number;
    lines: EligibilityLineView[];
  } | null>(null);

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    fd.set("locale", locale);
    setError(null);
    start(async () => {
      const res = await checkReturnEligibilityAction(fd);
      if (!res.ok) {
        setResult(null);
        setError(mapError(res.error, t, ar));
        return;
      }
      setResult({
        orderReference: res.orderReference,
        deliveryStatus: res.deliveryStatus,
        defectCoverDays: res.defectCoverDays,
        lines: res.lines,
      });
    });
  }

  return (
    <section className="ro-returns-v2__card" aria-labelledby="eligibility-title">
      <h2 id="eligibility-title" className="ro-returns-v2__card-title">
        {ar ? "هل قطعتي مؤهلة؟" : "Is my piece eligible?"}
      </h2>
      <p className="ro-returns-v2__card-lead">
        {ar
          ? "أدخل رقم طلب التجزئة ورقم الهاتف المسجّل عليه. نُجيب قبل أن تملأ نموذجاً."
          : "Enter your retail order number and the phone on the order. We answer before you fill a form."}
      </p>

      <form className="ro-returns-v2__form" onSubmit={onSubmit} noValidate>
        <label className="ro-returns-v2__label">
          <span>{t.orderReference}</span>
          <input
            name="orderReference"
            className="ro-returns-v2__input"
            autoComplete="off"
            inputMode="text"
            required
            minLength={4}
            maxLength={40}
            placeholder="RO-…"
            dir="ltr"
          />
        </label>
        <label className="ro-returns-v2__label">
          <span>{t.phone}</span>
          <input
            name="customerPhone"
            className="ro-returns-v2__input"
            autoComplete="tel"
            inputMode="tel"
            required
            minLength={6}
            maxLength={32}
            dir="ltr"
          />
        </label>
        <button
          type="submit"
          className="ro-returns-v2__btn"
          disabled={pending}
        >
          {pending
            ? ar
              ? "جارٍ التحقق…"
              : "Checking…"
            : ar
              ? "تحقق"
              : "Check"}
        </button>
      </form>

      {error ? (
        <p className="ro-returns-v2__error" role="alert">
          {error}
        </p>
      ) : null}

      {result ? (
        <div className="ro-returns-v2__elig-result">
          <p className="ro-returns-v2__elig-meta">
            <bdi dir="ltr">{result.orderReference}</bdi>
            {" · "}
            {result.deliveryStatus === "DELIVERED"
              ? ar
                ? "التسليم مؤكَّد"
                : "Delivery confirmed"
              : ar
                ? "التسليم لم يُؤكَّد بعد"
                : "Delivery not confirmed yet"}
          </p>

          <div className="ro-returns-v2__cover-grid">
            <article className="ro-returns-v2__cover">
              <ShieldCheck strokeWidth={1.5} aria-hidden className="size-5" />
              <h3>{t.defectTitle}</h3>
              <p>
                {ar
                  ? `${result.defectCoverDays} أيام من الاستلام`
                  : `${result.defectCoverDays} days from delivery`}
              </p>
            </article>
            <article className="ro-returns-v2__cover">
              <Sparkles strokeWidth={1.5} aria-hidden className="size-5" />
              <h3>{t.changeOfMindTitle}</h3>
              <p>
                {ar
                  ? "حسب السعر المدفوع على القطعة"
                  : "Follows the paid price of the piece"}
              </p>
            </article>
          </div>

          <ul className="ro-returns-v2__line-list">
            {result.lines.map((line) => (
              <li key={line.productId} className="ro-returns-v2__line">
                <div>
                  <p className="ro-returns-v2__line-name">
                    {ar ? line.nameAr : line.nameEn}
                  </p>
                  <p className="ro-returns-v2__line-meta">
                    <bdi dir="ltr">${line.paidUsd.toFixed(2)}</bdi>
                    {line.excluded
                      ? ar
                        ? " · مستثناة من تغيير الرأي"
                        : " · excluded from change of mind"
                      : line.changeOfMindEligible
                        ? ar
                          ? ` · تغيير رأي: ${line.windowDays} يوماً`
                          : ` · change of mind: ${line.windowDays} days`
                        : ar
                          ? " · لا نافذة تغيير رأي"
                          : " · no change-of-mind window"}
                  </p>
                </div>
                <Link
                  href={href(`/product/${line.slug}`, locale)}
                  className="ro-returns-v2__ghost"
                  prefetch={false}
                >
                  {t.requestCta}
                </Link>
              </li>
            ))}
          </ul>
          <p className="ro-returns-v2__hint">
            {ar
              ? "لبدء طلب إرجاع: افتح صفحة القطعة من الكتالوج واستخدم ختم العناية."
              : "To start a return: open the piece page from the catalog and use the care seal."}
          </p>
        </div>
      ) : null}
    </section>
  );
}
