"use client";

import { useEffect, useState } from "react";
import type { Locale } from "@/lib/i18n/config";
import { timeLeft } from "@/lib/offers/window";

/**
 * Days, hours and minutes to the end of an offer. Text only: it changes once a
 * minute and never moves, so there is nothing to slow down for reduced motion.
 */
export function OfferCountdown({
  endsAt,
  locale,
  untilLabel,
}: {
  endsAt: string;
  locale: Locale;
  untilLabel: string;
}) {
  const end = new Date(endsAt);
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    setNow(new Date());
    const t = window.setInterval(() => setNow(new Date()), 30_000);
    return () => window.clearInterval(t);
  }, []);

  const ar = locale === "ar";
  // Before hydration show the date only, so server and client agree.
  const left = now ? timeLeft(end, now) : null;
  const units = left
    ? [
        { n: left.days, label: ar ? "يوم" : left.days === 1 ? "day" : "days" },
        { n: left.hours, label: ar ? "ساعة" : left.hours === 1 ? "hour" : "hours" },
        { n: left.minutes, label: ar ? "دقيقة" : left.minutes === 1 ? "minute" : "minutes" },
      ]
    : [];

  return (
    <p className="ro-offer-clock" data-offer-countdown="">
      <small>{now && !left ? (ar ? "انتهى العرض" : "This offer has ended") : ar ? "ينتهي خلال" : "Ends in"}</small>
      {units.map((u) => (
        <span key={u.label}>
          <b>
            <bdi dir="ltr">{u.n}</bdi>
          </b>{" "}
          <small>{u.label}</small>
        </span>
      ))}
      <small>{untilLabel}</small>
    </p>
  );
}
