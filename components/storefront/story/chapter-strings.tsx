"use client";

import Image from "next/image";
import { useMemo, useRef, useState } from "react";
import type { Locale } from "@/lib/i18n/config";
import type { StoryCopy } from "@/lib/storefront/story-copy";
import { OUD_COURSES } from "@/components/storefront/story/oud-sound";
import { StringField, type StringFieldHandle } from "@/components/storefront/story/string-field";
import { SoundToggle } from "@/components/storefront/story/sound-toggle";
import { useStoryGsap } from "@/components/storefront/story/use-story-gsap";
import { ChapterMark } from "@/components/storefront/story/story-bits";

export function ChapterStrings({ copy, locale }: { copy: StoryCopy; locale: Locale }) {
  const ref = useRef<HTMLElement>(null);
  const field = useRef<StringFieldHandle>(null);
  const [lit, setLit] = useState<number | null>(null);
  const c = copy.chapters.strings;
  const rtl = locale === "ar";

  // Highest course on top, like looking down at an oud held to play.
  const order = useMemo(() => [...OUD_COURSES.keys()].reverse(), []);
  const strings = useMemo(
    () =>
      order.map((ci, row) => ({
        y: 0.12 + (row * 0.76) / (order.length - 1),
        width: 0.9 + ci * 0.45,
        hz: () => OUD_COURSES[ci].hz,
      })),
    [order]
  );

  const flash = (row: number) => {
    setLit(row);
    window.setTimeout(() => setLit((cur) => (cur === row ? null : cur)), 260);
  };

  useStoryGsap(ref, ({ gsap }, root) => {
    gsap.fromTo(
      root.querySelector("[data-str-bg]"),
      { scale: 1.25, opacity: 0 },
      {
        scale: 1,
        opacity: 1,
        ease: "none",
        scrollTrigger: { trigger: root, start: "top bottom", end: "top top", scrub: true },
      }
    );
    gsap.fromTo(
      root.querySelector("[data-str-head]"),
      { y: 80, opacity: 0 },
      {
        y: 0,
        opacity: 1,
        ease: "power3.out",
        scrollTrigger: { trigger: root, start: "top 70%", end: "top 20%", scrub: 0.6 },
      }
    );
  });

  return (
    <section
      ref={ref}
      aria-labelledby="story-strings"
      className="ro-story-dark relative isolate overflow-hidden"
      onKeyDown={(e) => {
        const n = Number(e.key);
        if (n >= 1 && n <= 6) {
          const row = order.indexOf(n - 1);
          field.current?.pluckAt(row, 0.5, 0.8);
        }
      }}
    >
      <div data-str-bg className="absolute inset-0 -z-10" aria-hidden>
        <Image src="/story/photos/hands-strings.webp" alt="" fill sizes="100vw" className="object-cover opacity-40" />
        <div className="ro-story-vignette absolute inset-0" />
      </div>

      <div className="mx-auto flex min-h-[100svh] w-full max-w-[1440px] flex-col px-5 py-24 md:px-10">
        <div data-str-head className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <ChapterMark n={c.n} label={c.label} id="story-strings" />
            <p className="ro-story-statement ro-story-statement--md mt-8 max-w-[24ch]">{c.line}</p>
          </div>
          <div className="flex flex-col items-start gap-3">
            <p className="ro-story-play">{c.play}</p>
            <SoundToggle onLabel={copy.soundOn} offLabel={copy.soundOff} />
          </div>
        </div>

        <div className="relative mt-10 min-h-[44vh] flex-1">
          <StringField
            ref={field}
            strings={strings}
            rtl={rtl}
            maxAmp={22}
            onPluck={(row) => flash(row)}
            className="ro-story-strings absolute inset-0 h-full w-full cursor-crosshair"
          />
        </div>

        <div role="group" aria-label={`${c.play} — ${c.help}`} className="ro-story-courses mt-6 flex flex-wrap gap-2">
          {order.map((ci, row) => (
            <button
              key={ci}
              type="button"
              onClick={() => field.current?.pluckAt(row, 0.5, 0.8)}
              className={`ro-story-course ${lit === row ? "is-lit" : ""}`}
            >
              <span className="ro-story-course__n">
                <bdi dir="ltr">{ci + 1}</bdi>
              </span>
              <span>{locale === "ar" ? OUD_COURSES[ci].ar : OUD_COURSES[ci].en}</span>
              <span className="ro-story-course__note">
                {locale === "ar" ? OUD_COURSES[ci].solfa : <bdi dir="ltr">{OUD_COURSES[ci].note}</bdi>}
              </span>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
