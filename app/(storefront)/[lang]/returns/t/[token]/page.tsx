import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";

import { consumeRateLimit } from "@/lib/auth/public-rate-limit";
import { getRequestDictionary } from "@/lib/i18n/server";
import { formatDate, formatListDate } from "@/lib/i18n/format";
import { RETURN_BASELINE } from "@/lib/returns/baseline";
import { loadCustomerReturnTrackByToken } from "@/lib/returns/customer-service";
import {
  journeyStepLabel,
  type CustomerJourneyStep,
} from "@/lib/returns/customer-timeline";
import { isPlausibleReturnTrackToken } from "@/lib/returns/track-token";
import { returnStatusLabel } from "@/lib/returns/admin-labels";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "تتبع العناية · Aftercare tracking",
  robots: { index: false, follow: false, nocache: true },
};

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
      <main className="mx-auto max-w-xl px-4 py-16 text-center">
        <p role="alert">{t.trackRateLimited}</p>
      </main>
    );
  }

  if (!isPlausibleReturnTrackToken(token)) notFound();

  const result = await loadCustomerReturnTrackByToken(token);
  if (!result.ok) notFound();
  const view = result.view;
  const name = ar ? view.productNameAr : view.productNameEn;

  return (
    <main className="mx-auto w-full max-w-xl space-y-8 px-4 py-10">
      <header className="space-y-2 rounded-2xl border border-current/15 p-5">
        <p className="text-xs uppercase tracking-wide opacity-70">RARE OUD</p>
        <h1 className="text-2xl font-semibold">{t.trackPageTitle}</h1>
        <p className="text-sm opacity-80">{t.trackPageLead}</p>
        <p className="text-sm">
          <span className="opacity-70">{t.referenceLabel}: </span>
          <bdi dir="ltr" className="font-medium">
            {view.reference}
          </bdi>
        </p>
        <p className="text-sm">
          {name}
          {" · "}
          <bdi dir="ltr">{returnStatusLabel(view.status, ar)}</bdi>
        </p>
      </header>

      <section aria-labelledby="journey-heading" className="space-y-3">
        <h2 id="journey-heading" className="text-lg font-medium">
          {ar ? "المسار" : "Journey"}
        </h2>
        <ol className="space-y-2 border-s border-current/20 ps-4">
          {view.journey.steps.map((step) => (
            <li
              key={step.id}
              className={
                step.current
                  ? "font-medium"
                  : step.done
                    ? "opacity-80"
                    : "opacity-50"
              }
            >
              {journeyStepLabel(step.id as CustomerJourneyStep, ar)}
              {step.current ? (
                <span className="ms-2 text-xs opacity-70">
                  {ar ? "(الحالي)" : "(current)"}
                </span>
              ) : null}
            </li>
          ))}
        </ol>
        <p className="text-sm opacity-90">
          {ar ? view.nextHintAr : view.nextHintEn}
        </p>
      </section>

      {view.messages.length ? (
        <section aria-labelledby="messages-heading" className="space-y-3">
          <h2 id="messages-heading" className="text-lg font-medium">
            {ar ? "الرسائل" : "Messages"}
          </h2>
          <ul className="space-y-3">
            {view.messages.map((m) => (
              <li
                key={m.id}
                className="rounded-xl border border-current/10 p-3 text-sm"
              >
                <p className="whitespace-pre-wrap">{m.body}</p>
                <p className="mt-1 text-xs opacity-60">
                  <bdi dir="ltr">
                    {formatListDate(m.at)}{" "}
                    {formatDate(m.at, locale, {
                      hour: "2-digit",
                      minute: "2-digit",
                      hour12: false,
                    })}
                  </bdi>
                  {m.fromSupport
                    ? ar
                      ? " · الدعم"
                      : " · Support"
                    : ar
                      ? " · أنت"
                      : " · You"}
                </p>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <p className="text-xs opacity-60">
        {ar
          ? "هذا الرابط خاص بك. لا تشاركه مع غيرك."
          : "This link is private. Please do not share it."}
      </p>
    </main>
  );
}
