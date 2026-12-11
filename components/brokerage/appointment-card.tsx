"use client";

import { CalendarClock, MapPin, UserRound } from "lucide-react";
import { m } from "motion/react";
import { useMotion } from "@/components/motion";

/** Hero appointment panel shown once inspection is scheduled. */
export function BrokerageAppointmentCard({
  when,
  location,
  assignee,
  locale = "ar",
}: {
  when: Date | string | null | undefined;
  location?: string | null;
  assignee?: string | null;
  locale?: string;
}) {
  const { lite } = useMotion();
  if (!when) return null;
  const date = typeof when === "string" ? new Date(when) : when;
  if (Number.isNaN(date.getTime())) return null;

  const dateLine = new Intl.DateTimeFormat(locale === "ar" ? "ar" : "en", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  }).format(date);
  const timeLine = new Intl.DateTimeFormat(locale === "ar" ? "ar" : "en", {
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);

  return (
    <m.section
      initial={lite ? false : { opacity: 0, y: 12, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      className="relative overflow-hidden rounded-[22px] border border-[color:color-mix(in_srgb,var(--rad-ac)_40%,var(--rad-bd))] p-5 sm:p-6"
      style={{
        background:
          "linear-gradient(145deg, color-mix(in srgb, var(--rad-ac) 16%, var(--rad-surface)), var(--rad-surface))",
      }}
      aria-label={locale === "ar" ? "موعد المعاينة" : "Inspection appointment"}
    >
      <div
        aria-hidden
        className="pointer-events-none absolute -end-8 -top-10 size-40 rounded-full opacity-40"
        style={{
          background:
            "radial-gradient(circle, color-mix(in srgb, var(--rad-ac) 55%, transparent), transparent 70%)",
        }}
      />
      <p className="relative text-[0.7rem] font-bold tracking-wide text-[color:var(--rad-ac)]">
        {locale === "ar" ? "موعد المعاينة" : "Inspection appointment"}
      </p>
      <div className="relative mt-3 flex flex-wrap items-end gap-x-4 gap-y-2">
        <p className="text-2xl font-semibold leading-tight text-[color:var(--rad-tx)] sm:text-[1.75rem]">
          {dateLine}
        </p>
        <p
          className="rounded-full bg-[color:var(--rad-acf)] px-3 py-1 text-sm font-bold text-white tabular-nums"
          dir="ltr"
        >
          {timeLine}
        </p>
      </div>
      <ul className="relative mt-4 grid gap-2.5 sm:grid-cols-2">
        {location?.trim() ? (
          <li className="flex items-start gap-2.5 rounded-2xl bg-[color:color-mix(in_srgb,var(--rad-surface)_70%,transparent)] px-3.5 py-3">
            <MapPin className="mt-0.5 size-4 shrink-0 text-[color:var(--rad-ac)]" strokeWidth={1.5} aria-hidden />
            <div className="min-w-0">
              <p className="text-[11px] font-semibold text-[color:var(--rad-tx3)]">
                {locale === "ar" ? "المكان" : "Place"}
              </p>
              <p className="mt-0.5 text-sm font-semibold text-[color:var(--rad-tx)]">{location}</p>
            </div>
          </li>
        ) : null}
        {assignee?.trim() ? (
          <li className="flex items-start gap-2.5 rounded-2xl bg-[color:color-mix(in_srgb,var(--rad-surface)_70%,transparent)] px-3.5 py-3">
            <UserRound className="mt-0.5 size-4 shrink-0 text-[color:var(--rad-ac)]" strokeWidth={1.5} aria-hidden />
            <div className="min-w-0">
              <p className="text-[11px] font-semibold text-[color:var(--rad-tx3)]">
                {locale === "ar" ? "المعاين" : "Inspector"}
              </p>
              <p className="mt-0.5 text-sm font-semibold text-[color:var(--rad-tx)]">{assignee}</p>
            </div>
          </li>
        ) : (
          <li className="flex items-start gap-2.5 rounded-2xl bg-[color:color-mix(in_srgb,var(--rad-surface)_70%,transparent)] px-3.5 py-3">
            <CalendarClock className="mt-0.5 size-4 shrink-0 text-[color:var(--rad-ac)]" strokeWidth={1.5} aria-hidden />
            <div className="min-w-0">
              <p className="text-[11px] font-semibold text-[color:var(--rad-tx3)]">
                {locale === "ar" ? "الحالة" : "Status"}
              </p>
              <p className="mt-0.5 text-sm font-semibold text-[color:var(--rad-tx)]">
                {locale === "ar" ? "الموعد محفوظ في طلبك" : "Saved on your request"}
              </p>
            </div>
          </li>
        )}
      </ul>
    </m.section>
  );
}
