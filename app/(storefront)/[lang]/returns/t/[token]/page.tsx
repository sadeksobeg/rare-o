import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { Check, MessageCircle } from "lucide-react";

import { consumeRateLimit } from "@/lib/auth/public-rate-limit";
import { getRequestDictionary } from "@/lib/i18n/server";
import { formatDate, formatListDate } from "@/lib/i18n/format";
import { RETURN_BASELINE } from "@/lib/returns/baseline";
import { loadCustomerReturnTrackByToken } from "@/lib/returns/customer-service";
import {
  journeyOutcomeLabel,
  journeyStepLabel,
  type CustomerJourneyStep,
} from "@/lib/returns/customer-timeline";
import { isPlausibleReturnTrackToken } from "@/lib/returns/track-token";
import { returnClaimLabel, returnStatusLabel } from "@/lib/returns/admin-labels";
import { RETURNS_WA_TAG } from "@/lib/returns/wa-handoff";
import { resolveBusinessE164OrNull } from "@/lib/whatsapp/business-number";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const { dict } = await getRequestDictionary();
  return {
    title: dict.returns.trackPageTitle,
    robots: { index: false, follow: false, nocache: true },
  };
}

export default async function ReturnTrackByTokenPage({
  params,
}: {
  params: Promise<{ lang: string; token: string }>;
}) {
  const { token: rawToken } = await params;
  const token = decodeURIComponent(rawToken || "").trim();
  const { locale, dict } = await getRequestDictionary();
  const ar = locale === "ar";
  const t = dict.returns;

  const h = await headers();
  const ip =
    h.get("x-forwarded-for")?.split(",")[0]?.trim().slice(0, 64) ||
    h.get("x-real-ip")?.trim().slice(0, 64) ||
    "anon";
  const limited = consumeRateLimit({
    scope: "return-track-token",
    identity: ip,
    max: RETURN_BASELINE.verifyMaxAttempts * 2,
    windowMs: RETURN_BASELINE.verifyWindowMinutes * 60 * 1000,
  });
  if (!limited.allowed) {
    return (
      <main className="ro-rt-track">
        <div className="ro-rt-track__card">
          <p role="alert">{t.trackRateLimited}</p>
        </div>
      </main>
    );
  }

  if (!isPlausibleReturnTrackToken(token)) notFound();

  const result = await loadCustomerReturnTrackByToken(token);
  if (!result.ok) notFound();
  const view = result.view;
  const name = ar ? view.productNameAr : view.productNameEn;
  // Status changes already show on the journey; keep only those with a known target.
  const messages = view.messages.filter((m) => m.kind !== "STATUS" || m.statusTo);
  const outcome = journeyOutcomeLabel(view.journey.outcome, ar);
  const closedBad =
    view.journey.outcome === "REJECTED" || view.journey.outcome === "CANCELLED";

  const wa = await resolveBusinessE164OrNull();
  const waText = ar
    ? `${RETURNS_WA_TAG} #TRACK\nمرحباً، أتابع طلب الإرجاع ${view.reference}.`
    : `${RETURNS_WA_TAG} #TRACK\nHello, I am following up on return ${view.reference}.`;
  const waHref = wa ? `https://wa.me/${wa}?text=${encodeURIComponent(waText)}` : null;

  return (
    <main className="ro-rt-track">
      <header className="ro-rt-track__card ro-rt-track__head">
        <p className="ro-story-kicker">{t.title}</p>
        <h1 className="ro-rt-h2">{t.trackPageTitle}</h1>
        <p className="ro-rt-lead">{t.trackPageLead}</p>
        <dl className="ro-rt-cover__rows">
          <div>
            <dt>{ar ? "رقم الإرجاع" : "Return number"}</dt>
            <dd>
              <bdi dir="ltr">{view.reference}</bdi>
            </dd>
          </div>
          <div>
            <dt>{ar ? "القطعة" : "Piece"}</dt>
            <dd>{name}</dd>
          </div>
          <div>
            <dt>{ar ? "نوع الطلب" : "Request type"}</dt>
            <dd>{returnClaimLabel(view.claimKind, ar)}</dd>
          </div>
          <div>
            <dt>{ar ? "الحالة" : "Status"}</dt>
            <dd>
              <span
                className={`ro-rt-track__status${closedBad ? " is-closed" : ""}`}
              >
                {returnStatusLabel(view.status, ar)}
              </span>
            </dd>
          </div>
        </dl>
      </header>

      <section
        className="ro-rt-track__card"
        aria-labelledby="journey-heading"
      >
        <h2 id="journey-heading" className="ro-rt-h3 ro-rt-track__h">
          {ar ? "مسار طلبك" : "Your return, step by step"}
        </h2>
        <ol className="ro-rt-track__steps">
          {view.journey.steps.map((step) => {
            const isLast = step.id === "RESOLVE";
            const label =
              isLast && outcome
                ? outcome
                : journeyStepLabel(step.id as CustomerJourneyStep, ar);
            const state = step.current ? "current" : step.done ? "done" : "todo";
            return (
              <li
                key={step.id}
                className={`ro-rt-track__step is-${state}`}
                aria-current={step.current ? "step" : undefined}
              >
                <span className="ro-rt-track__dot" aria-hidden>
                  {step.done ? (
                    <Check strokeWidth={1.5} className="size-3.5" />
                  ) : (
                    <bdi dir="ltr">{step.index + 1}</bdi>
                  )}
                </span>
                <span>
                  {label}
                  {step.current ? (
                    <span className="sr-only">
                      {ar ? " (المرحلة الحالية)" : " (current step)"}
                    </span>
                  ) : null}
                </span>
              </li>
            );
          })}
        </ol>
        <div className="ro-rt-track__next">
          <p className="ro-rt-track__next-k">{ar ? "الخطوة التالية" : "What happens next"}</p>
          <p>{ar ? view.nextHintAr : view.nextHintEn}</p>
        </div>
        {waHref ? (
          <a
            href={waHref}
            target="_blank"
            rel="noopener noreferrer"
            className="ro-pc-returns__cta ro-rt-track__wa"
          >
            <MessageCircle strokeWidth={1.5} className="size-4" aria-hidden />
            {ar ? "تحدّث مع الفريق عبر واتساب" : "Talk to the team on WhatsApp"}
          </a>
        ) : null}
      </section>

      {messages.length ? (
        <section className="ro-rt-track__card" aria-labelledby="messages-heading">
          <h2 id="messages-heading" className="ro-rt-h3 ro-rt-track__h">
            {ar ? "الرسائل" : "Messages"}
          </h2>
          <ul className="ro-rt-track__msgs">
            {messages.map((m) => (
              <li
                key={m.id}
                className={`ro-rt-track__msg${m.fromSupport ? " is-support" : ""}`}
              >
                {m.kind === "STATUS" && m.statusTo ? (
                  <p>
                    {ar ? "تغيّرت حالة طلبك إلى: " : "Your request is now: "}
                    <strong>{returnStatusLabel(m.statusTo, ar)}</strong>
                  </p>
                ) : (
                  <p className="whitespace-pre-wrap">{m.body}</p>
                )}
                <p className="ro-rt-track__meta">
                  {m.fromSupport ? (ar ? "الفريق" : "The team") : ar ? "أنت" : "You"}
                  {" · "}
                  <bdi dir="ltr">
                    {formatListDate(m.at)}{" "}
                    {formatDate(m.at, locale, {
                      hour: "2-digit",
                      minute: "2-digit",
                      hour12: false,
                    })}
                  </bdi>
                </p>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <p className="ro-rt-track__private">
        {ar
          ? "هذا الرابط خاص بك. لا تشاركه مع غيرك."
          : "This link is private to you. Please do not share it."}
      </p>
    </main>
  );
}
