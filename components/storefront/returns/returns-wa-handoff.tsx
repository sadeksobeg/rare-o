"use client";

import { useState, useTransition } from "react";
import { MessageCircle } from "lucide-react";

import { buildReturnsWaHandoffAction } from "@/app/returns-actions";
import type { Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import type { ReturnsWaIntent } from "@/lib/returns/wa-handoff";

export function ReturnsWaHandoffForm({
  locale,
  dict,
  productName,
  productSlug,
  defaultIntent = "QUESTION",
  compact = false,
}: {
  locale: Locale;
  dict: Dictionary;
  productName?: string;
  productSlug?: string;
  defaultIntent?: ReturnsWaIntent;
  compact?: boolean;
}) {
  const t = dict.returns;
  const ar = locale === "ar";
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const field = compact ? "ro-pc-returns__field" : "ro-rt-form__field";
  const input = compact
    ? "w-full min-h-11 rounded-md border border-current/20 bg-transparent px-3"
    : "ro-rt-form__input";

  return (
    <form
      className={compact ? "ro-pc-returns__form space-y-3" : "ro-rt-form"}
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        fd.set("locale", locale);
        if (productName) fd.set("productName", productName);
        if (productSlug) fd.set("productSlug", productSlug);
        setError(null);
        start(async () => {
          const res = await buildReturnsWaHandoffAction(fd);
          if (!res.ok) {
            setError(
              res.error === "RATE_LIMIT"
                ? t.errRate
                : res.error === "WHATSAPP_UNAVAILABLE"
                  ? t.waHandoffUnavailable
                  : t.errGeneric
            );
            return;
          }
          window.open(res.deepLink, "_blank", "noopener,noreferrer");
        });
      }}
    >
      <label className={`${field} block space-y-1 text-sm`}>
        <span>{t.waHandoffIntent}</span>
        <select
          name="intent"
          defaultValue={defaultIntent}
          required
          className={input}
        >
          <option value="DEFECT">{t.claimDefect}</option>
          <option value="NOT_AS_DESCRIBED">{t.claimNotAsDescribed}</option>
          <option value="CHANGE_OF_MIND">{t.claimChangeOfMind}</option>
          <option value="TRACK">
            {ar ? "متابعة طلب إرجاع قائم" : "Follow up an open return"}
          </option>
          <option value="QUESTION">
            {ar ? "سؤال عن الإرجاع" : "A question about returns"}
          </option>
        </select>
      </label>

      <label className={`${field} block space-y-1 text-sm`}>
        <span>
          {t.orderReference}{" "}
          <span className="ro-rt-form__opt">({ar ? "إن وُجد" : "if you have it"})</span>
        </span>
        <input
          name="orderReference"
          autoComplete="off"
          dir="ltr"
          maxLength={40}
          placeholder="RO-…"
          className={input}
        />
      </label>

      <label className={`${field} block space-y-1 text-sm`}>
        <span>
          {t.name}{" "}
          <span className="ro-rt-form__opt">({ar ? "اختياري" : "optional"})</span>
        </span>
        <input
          name="customerName"
          autoComplete="name"
          maxLength={120}
          className={input}
        />
      </label>

      <label className={`${field} block space-y-1 text-sm`}>
        <span>
          {t.phone}{" "}
          <span className="ro-rt-form__opt">({ar ? "اختياري" : "optional"})</span>
        </span>
        <input
          name="customerPhone"
          autoComplete="tel"
          inputMode="tel"
          dir="ltr"
          maxLength={32}
          className={input}
        />
      </label>

      <label className={`${field} ro-rt-form__field--wide block space-y-1 text-sm`}>
        <span>{t.waHandoffNote}</span>
        <textarea
          name="note"
          rows={3}
          maxLength={500}
          className={compact ? `${input} py-2` : "ro-rt-form__input ro-rt-form__textarea"}
        />
      </label>

      {error ? (
        <p role="alert" className="ro-rt-form__error ro-rt-form__field--wide text-sm">
          {error}
        </p>
      ) : null}

      <div className="ro-rt-form__field--wide">
        <button
          type="submit"
          className="ro-pc-returns__cta inline-flex min-h-11 items-center justify-center gap-2"
          disabled={pending}
        >
          <MessageCircle strokeWidth={1.5} className="size-4" aria-hidden />
          {pending ? t.waHandoffOpening : t.waHandoffCta}
        </button>
        {!compact ? (
          <p className="ro-rt-form__privacy">
            {ar
              ? "لا نعرض أي تفاصيل لطلبك على هذه الصفحة. الرسالة تُفتح في واتساب وترسلها أنت."
              : "No order details are shown on this page. The message opens in WhatsApp and you send it."}
          </p>
        ) : null}
      </div>
    </form>
  );
}
