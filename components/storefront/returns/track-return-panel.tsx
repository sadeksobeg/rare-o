"use client";

import { useState, useTransition } from "react";
import { Download, Send } from "lucide-react";

import {
  postCustomerReturnMessageAction,
  trackReturnRequestAction,
} from "@/app/returns-actions";
import {
  journeyStepLabel,
  type CustomerJourneyStep,
} from "@/lib/returns/customer-timeline";
import type {
  CustomerMessageView,
  CustomerTrackView,
} from "@/lib/returns/customer-service";
import { returnClaimLabel, returnStatusLabel } from "@/lib/returns/admin-labels";
import type { Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/dictionaries";

function mapError(code: string, t: Dictionary["returns"], ar: boolean): string {
  switch (code) {
    case "ORDER_VERIFY_FAILED":
    case "INVALID":
      return t.errVerify;
    case "RATE_LIMIT":
      return t.errRate;
    case "CLOSED":
      return ar
        ? "هذا الطلب مغلق ولا يقبل رسائل جديدة."
        : "This request is closed and cannot accept new messages.";
    case "NOT_READY":
      return ar
        ? "تعليمات الشحن متاحة بعد قبول الطلب."
        : "Shipping instructions are available after approval.";
    default:
      return t.errGeneric;
  }
}

function formatWhen(iso: string, locale: Locale): string {
  try {
    return new Intl.DateTimeFormat(locale === "ar" ? "ar" : "en", {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function TrackReturnPanel({
  locale,
  dict,
}: {
  locale: Locale;
  dict: Dictionary;
}) {
  const ar = locale === "ar";
  const t = dict.returns;
  const [pending, start] = useTransition();
  const [msgPending, startMsg] = useTransition();
  const [pdfPending, setPdfPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [view, setView] = useState<CustomerTrackView | null>(null);
  const [phone, setPhone] = useState("");
  const [reference, setReference] = useState("");
  const [messages, setMessages] = useState<CustomerMessageView[]>([]);

  function onTrack(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    fd.set("locale", locale);
    setError(null);
    start(async () => {
      const res = await trackReturnRequestAction(fd);
      if (!res.ok) {
        setView(null);
        setMessages([]);
        setError(mapError(res.error, t, ar));
        return;
      }
      setView(res.view);
      setMessages(res.view.messages);
      setPhone(String(fd.get("customerPhone") || ""));
      setReference(res.view.reference);
    });
  }

  function onMessage(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!view) return;
    const form = e.currentTarget;
    const fd = new FormData(form);
    fd.set("returnReference", reference);
    fd.set("customerPhone", phone);
    setError(null);
    startMsg(async () => {
      const res = await postCustomerReturnMessageAction(fd);
      if (!res.ok) {
        setError(mapError(res.error, t, ar));
        return;
      }
      setMessages((prev) => [...prev, res.message]);
      form.reset();
    });
  }

  async function onDownloadPdf() {
    if (!view) return;
    setPdfPending(true);
    setError(null);
    try {
      const res = await fetch("/api/returns/shipping-instructions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          returnReference: reference,
          customerPhone: phone,
          locale,
        }),
      });
      if (!res.ok) {
        let code = "GENERIC";
        try {
          const j = (await res.json()) as { error?: string };
          code = j.error || code;
        } catch {
          /* ignore */
        }
        setError(mapError(code, t, ar));
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `rareoud-shipping-${reference}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      setError(t.errGeneric);
    } finally {
      setPdfPending(false);
    }
  }

  return (
    <section className="ro-returns-v2__card" aria-labelledby="track-title">
      <h2 id="track-title" className="ro-returns-v2__card-title">
        {ar ? "تتبّع طلب الإرجاع" : "Track a return"}
      </h2>
      <p className="ro-returns-v2__card-lead">
        {ar
          ? "برقم طلب الإرجاع (RR-…) ورقم الهاتف المسجّل."
          : "With your return reference (RR-…) and the registered phone."}
      </p>

      <form className="ro-returns-v2__form" onSubmit={onTrack} noValidate>
        <label className="ro-returns-v2__label">
          <span>{ar ? "رقم طلب الإرجاع" : "Return reference"}</span>
          <input
            name="returnReference"
            className="ro-returns-v2__input"
            autoComplete="off"
            required
            minLength={4}
            maxLength={40}
            placeholder="RR-…"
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
        <button type="submit" className="ro-returns-v2__btn" disabled={pending}>
          {pending
            ? ar
              ? "جارٍ التحميل…"
              : "Loading…"
            : ar
              ? "عرض الطلب"
              : "View request"}
        </button>
      </form>

      {error ? (
        <p className="ro-returns-v2__error" role="alert">
          {error}
        </p>
      ) : null}

      {view ? (
        <div className="ro-returns-v2__track">
          <header className="ro-returns-v2__track-head">
            <p className="ro-returns-v2__track-ref">
              <bdi dir="ltr">{view.reference}</bdi>
            </p>
            <p className="ro-returns-v2__track-sub">
              {returnStatusLabel(view.status, ar)}
              {" · "}
              {ar ? view.productNameAr : view.productNameEn}
              {" · "}
              {returnClaimLabel(view.claimKind, ar)}
            </p>
          </header>

          <ol className="ro-returns-v2__journey" aria-label={ar ? "مراحل الطلب" : "Request stages"}>
            {view.journey.steps.map((step) => (
              <li
                key={step.id}
                className={
                  step.current
                    ? "ro-returns-v2__journey-step is-current"
                    : step.done
                      ? "ro-returns-v2__journey-step is-done"
                      : "ro-returns-v2__journey-step"
                }
              >
                <span className="ro-returns-v2__journey-n" aria-hidden>
                  <bdi dir="ltr">{step.index + 1}</bdi>
                </span>
                <span>
                  {journeyStepLabel(step.id as CustomerJourneyStep, ar)}
                </span>
              </li>
            ))}
          </ol>

          <p className="ro-returns-v2__next">
            <strong>{ar ? "الخطوة التالية" : "Next step"}</strong>
            {" — "}
            {ar ? view.nextHintAr : view.nextHintEn}
          </p>

          {view.canDownloadShippingPdf ? (
            <button
              type="button"
              className="ro-returns-v2__btn ro-returns-v2__btn--ghost"
              onClick={onDownloadPdf}
              disabled={pdfPending}
            >
              <Download strokeWidth={1.5} className="size-4" aria-hidden />
              {pdfPending
                ? ar
                  ? "جارٍ التحميل…"
                  : "Downloading…"
                : ar
                  ? "تحميل تعليمات الشحن PDF"
                  : "Download shipping instructions PDF"}
            </button>
          ) : null}

          <div className="ro-returns-v2__messages">
            <h3 className="ro-returns-v2__messages-title">
              {ar ? "سجل طلبك" : "Your request log"}
            </h3>
            {messages.length === 0 ? (
              <p className="ro-returns-v2__hint">
                {ar ? "لا رسائل بعد." : "No messages yet."}
              </p>
            ) : (
              <ul className="ro-returns-v2__msg-list">
                {messages.map((m) => (
                  <li
                    key={m.id}
                    className={
                      m.fromSupport
                        ? "ro-returns-v2__msg is-support"
                        : "ro-returns-v2__msg is-customer"
                    }
                  >
                    <p className="ro-returns-v2__msg-meta">
                      {m.fromSupport
                        ? ar
                          ? "رسالة من الدعم"
                          : "Message from support"
                        : ar
                          ? "رسالتك"
                          : "Your message"}
                      {" · "}
                      {formatWhen(m.at, locale)}
                    </p>
                    <p className="ro-returns-v2__msg-body">{m.body}</p>
                  </li>
                ))}
              </ul>
            )}

            {!["COMPLETED", "CANCELLED", "REJECTED", "REFUNDED"].includes(
              view.status
            ) ? (
              <form className="ro-returns-v2__msg-form" onSubmit={onMessage}>
                <label className="ro-returns-v2__label">
                  <span className="sr-only">
                    {ar ? "اكتب ردك" : "Write your reply"}
                  </span>
                  <textarea
                    name="body"
                    className="ro-returns-v2__textarea"
                    rows={3}
                    required
                    minLength={2}
                    maxLength={2000}
                    placeholder={
                      ar
                        ? "اكتب ردك أو أرفق وصفاً…"
                        : "Write your reply or a short note…"
                    }
                  />
                </label>
                <button
                  type="submit"
                  className="ro-returns-v2__btn"
                  disabled={msgPending}
                >
                  <Send strokeWidth={1.5} className="size-4" aria-hidden />
                  {msgPending
                    ? ar
                      ? "جارٍ الإرسال…"
                      : "Sending…"
                    : ar
                      ? "إرسال"
                      : "Send"}
                </button>
              </form>
            ) : null}
          </div>
        </div>
      ) : null}
    </section>
  );
}
