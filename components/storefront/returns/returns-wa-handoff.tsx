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

  return (
    <form
      className={
        compact
          ? "ro-pc-returns__form space-y-3"
          : "ro-returns-v2__wa-form space-y-4"
      }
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
      {!compact ? (
        <div className="space-y-1">
          <h3 className="text-base font-medium text-[color:var(--ink-50,#f5f0e8)]">
            {t.waHandoffTitle}
          </h3>
          <p className="text-sm text-[color:var(--ink-200,#d4cbb8)]">
            {t.waHandoffLead}
          </p>
        </div>
      ) : null}

      <label className="block space-y-1 text-sm">
        <span>{t.waHandoffIntent}</span>
        <select
          name="intent"
          defaultValue={defaultIntent}
          required
          className="w-full min-h-11 rounded-md border border-current/20 bg-transparent px-3"
        >
          <option value="DEFECT">{t.claimDefect}</option>
          <option value="NOT_AS_DESCRIBED">{t.claimNotAsDescribed}</option>
          <option value="CHANGE_OF_MIND">{t.claimChangeOfMind}</option>
          <option value="QUESTION">
            {ar ? "استفسار عام" : "General question"}
          </option>
          <option value="TRACK">
            {ar ? "تتبع طلب قائم" : "Track existing request"}
          </option>
        </select>
      </label>

      <label className="block space-y-1 text-sm">
        <span>
          {t.orderReference}{" "}
          <span className="opacity-70">({ar ? "اختياري" : "optional"})</span>
        </span>
        <input
          name="orderReference"
          autoComplete="off"
          dir="ltr"
          maxLength={40}
          placeholder="RO-…"
          className="w-full min-h-11 rounded-md border border-current/20 bg-transparent px-3"
        />
      </label>

      <label className="block space-y-1 text-sm">
        <span>
          {t.name}{" "}
          <span className="opacity-70">({ar ? "اختياري" : "optional"})</span>
        </span>
        <input
          name="customerName"
          autoComplete="name"
          maxLength={120}
          className="w-full min-h-11 rounded-md border border-current/20 bg-transparent px-3"
        />
      </label>

      <label className="block space-y-1 text-sm">
        <span>
          {t.phone}{" "}
          <span className="opacity-70">({ar ? "اختياري" : "optional"})</span>
        </span>
        <input
          name="customerPhone"
          autoComplete="tel"
          inputMode="tel"
          dir="ltr"
          maxLength={32}
          className="w-full min-h-11 rounded-md border border-current/20 bg-transparent px-3"
        />
      </label>

      <label className="block space-y-1 text-sm">
        <span>{t.waHandoffNote}</span>
        <textarea
          name="note"
          rows={2}
          maxLength={500}
          className="w-full rounded-md border border-current/20 bg-transparent px-3 py-2"
        />
      </label>

      {error ? (
        <p role="alert" className="text-sm text-[color:var(--danger,#f87171)]">
          {error}
        </p>
      ) : null}

      <button
        type="submit"
        className="ro-pc-returns__cta inline-flex min-h-11 items-center justify-center gap-2"
        disabled={pending}
      >
        <MessageCircle strokeWidth={1.5} className="size-4" aria-hidden />
        {pending ? t.waHandoffOpening : t.waHandoffCta}
      </button>
    </form>
  );
}
