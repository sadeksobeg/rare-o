"use client";

import Image from "next/image";
import { useState } from "react";
import { FLAGSHIP } from "@/components/storefront/flagship/assets";
import type { Locale } from "@/lib/i18n/config";
import { cn } from "@/lib/utils";

type Hotspot = {
  id: string;
  x: string;
  y: string;
  labelAr: string;
  labelEn: string;
  detailAr: string;
  detailEn: string;
  src: string;
};

const HOTSPOTS: Hotspot[] = [
  {
    id: "rosette",
    x: "48%",
    y: "42%",
    labelAr: "الوردة",
    labelEn: "Rosette",
    detailAr: "تفصيل الوجه والزخرفة — حيث تُرى دقة اليد قبل أن تُسمع النغمة.",
    detailEn: "Face and ornament — craft seen before the note is heard.",
    src: FLAGSHIP.closeup,
  },
  {
    id: "strings",
    x: "58%",
    y: "58%",
    labelAr: "الأوتار",
    labelEn: "Strings",
    detailAr: "مسار الرنين فوق الجسر — مادة مشدودة تنتظر اللمس.",
    detailEn: "Resonance path over the bridge — tension waiting for touch.",
    src: FLAGSHIP.strings,
  },
  {
    id: "neck",
    x: "72%",
    y: "28%",
    labelAr: "الرقبة",
    labelEn: "Neck",
    detailAr: "امتداد اليد على الآلة — توازن بين الراحة والدقة.",
    detailEn: "Where the hand meets the instrument — balance of ease and precision.",
    src: FLAGSHIP.neck,
  },
];

/** Scene 02 — Anatomy of Sound */
export function SceneAnatomy({ locale }: { locale: Locale }) {
  const isAr = locale === "ar";
  const [active, setActive] = useState(HOTSPOTS[0].id);
  const current = HOTSPOTS.find((h) => h.id === active) ?? HOTSPOTS[0];

  return (
    <section
      data-flagship-scene="anatomy"
      data-story="anatomy"
      className="relative overflow-hidden border-b border-ro-border bg-[#0B080D] text-[var(--ro-sand-100)]"
    >
      <div className="mx-auto grid max-w-[1440px] gap-10 px-5 py-20 md:grid-cols-12 md:gap-8 md:px-10 md:py-28 lg:px-12">
        <div
          lang={locale}
          dir={isAr ? "rtl" : "ltr"}
          className="md:col-span-4"
          data-story-anatomy-copy
        >
          <p className="ro-type-overline text-[var(--ro-plum-300)]">
            {isAr ? "تشريح الصوت" : "Anatomy of sound"}
          </p>
          <h2 className="mt-4 font-display text-3xl tracking-wide md:text-4xl lg:text-[2.6rem]">
            {isAr ? "الآلة كجسد يُستكشف" : "The instrument as a body to explore"}
          </h2>
          <p className="mt-5 max-w-[34ch] text-sm leading-relaxed text-[color-mix(in_srgb,var(--ro-sand-100)_70%,transparent)] md:text-base">
            {isAr
              ? "اختر تفصيلاً ظاهراً على العود — لا مخططاً تعليمياً عاماً، بل قراءة بصرية لما تراه العين."
              : "Choose a visible detail on the oud — not a generic diagram, but a visual reading of what the eye can see."}
          </p>

          <ul className="mt-8 space-y-2">
            {HOTSPOTS.map((h) => (
              <li key={h.id}>
                <button
                  type="button"
                  onClick={() => setActive(h.id)}
                  aria-current={active === h.id ? "true" : undefined}
                  className={cn(
                    "w-full rounded-sm border px-4 py-3 text-start transition-[border-color,background-color,color] duration-300",
                    active === h.id
                      ? "border-[var(--ro-plum-300)] bg-[color-mix(in_srgb,var(--ro-plum-700)_35%,transparent)] text-[var(--ro-sand-50)]"
                      : "border-[color-mix(in_srgb,var(--ro-sand-100)_14%,transparent)] text-[color-mix(in_srgb,var(--ro-sand-100)_75%,transparent)] hover:border-[color-mix(in_srgb,var(--ro-plum-300)_40%,transparent)]"
                  )}
                >
                  <span className="font-display text-lg">
                    {isAr ? h.labelAr : h.labelEn}
                  </span>
                </button>
              </li>
            ))}
          </ul>

          <p className="mt-6 max-w-[36ch] text-sm leading-relaxed text-[color-mix(in_srgb,var(--ro-sand-100)_78%,transparent)]">
            {isAr ? current.detailAr : current.detailEn}
          </p>
        </div>

        <div className="relative md:col-span-8" data-story-anatomy-stage>
          <div className="relative aspect-[4/5] overflow-hidden bg-[var(--ro-ink-900)] md:aspect-[5/4]">
            <Image
              src={FLAGSHIP.bodyWarm}
              alt={isAr ? "عود كامل" : "Full oud"}
              fill
              sizes="(max-width: 768px) 100vw, 60vw"
              className="object-cover object-center"
            />
            {HOTSPOTS.map((h) => (
              <button
                key={h.id}
                type="button"
                aria-label={isAr ? h.labelAr : h.labelEn}
                onClick={() => setActive(h.id)}
                className={cn(
                  "absolute size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 transition-[transform,background-color,border-color] duration-300",
                  active === h.id
                    ? "scale-125 border-[var(--ro-sand-50)] bg-[var(--ro-plum-300)]"
                    : "border-[var(--ro-sand-100)] bg-transparent hover:scale-110"
                )}
                style={{ left: h.x, top: h.y }}
              />
            ))}
          </div>
          <div className="relative mt-4 aspect-[16/9] overflow-hidden border border-[color-mix(in_srgb,var(--ro-plum-300)_22%,transparent)]">
            <Image
              key={current.id}
              src={current.src}
              alt={isAr ? current.labelAr : current.labelEn}
              fill
              sizes="(max-width: 768px) 100vw, 60vw"
              className="object-cover"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
