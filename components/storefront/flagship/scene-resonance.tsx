"use client";

import { useEffect, useRef } from "react";
import { useStoryContext } from "@/components/storefront/motion/storefront-motion-context";
import type { Locale } from "@/lib/i18n/config";

/** Scene 05 — Resonance: elegant string-line motion tied to scroll (no autoplay audio). */
export function SceneResonance({ locale }: { locale: Locale }) {
  const isAr = locale === "ar";
  const rootRef = useRef<HTMLElement>(null);
  const { cinematic } = useStoryContext();

  useEffect(() => {
    const root = rootRef.current;
    if (!root || !cinematic) return;
    let cancelled = false;
    let cleanup: (() => void) | undefined;

    (async () => {
      const gsapMod = await import("gsap");
      const stMod = await import("gsap/ScrollTrigger");
      if (cancelled) return;
      const gsap = gsapMod.default;
      const { ScrollTrigger } = stMod;
      gsap.registerPlugin(ScrollTrigger);

      const lines = root.querySelectorAll("[data-resonance-line]");
      const ctx = gsap.context(() => {
        lines.forEach((line, i) => {
          gsap.fromTo(
            line,
            { attr: { d: "M0,40 Q150,40 300,40 T600,40" } },
            {
              attr: {
                d:
                  i % 2 === 0
                    ? "M0,40 Q150,18 300,40 T600,40"
                    : "M0,40 Q150,62 300,40 T600,40",
              },
              ease: "none",
              scrollTrigger: {
                trigger: root,
                start: "top 75%",
                end: "bottom 35%",
                scrub: 0.7,
              },
            }
          );
        });
      }, root);
      cleanup = () => ctx.revert();
    })();

    return () => {
      cancelled = true;
      cleanup?.();
    };
  }, [cinematic]);

  return (
    <section
      ref={rootRef}
      data-flagship-scene="resonance"
      data-story="resonance"
      className="relative overflow-hidden border-b border-ro-border bg-ro-canvas"
    >
      <div
        lang={locale}
        dir={isAr ? "rtl" : "ltr"}
        className="mx-auto max-w-[1440px] px-5 py-20 md:px-10 md:py-28 lg:px-12"
      >
        <div className="mx-auto max-w-2xl text-center" data-story-resonance-head>
          <p className="ro-type-overline text-ro-plum">
            {isAr ? "الرنين" : "Resonance"}
          </p>
          <h2 className="mt-3 font-display text-3xl tracking-wide text-ro-ink md:text-5xl">
            {isAr ? "اهتزاز بلا ضجيج" : "Vibration without noise"}
          </h2>
          <p className="mx-auto mt-4 max-w-[42ch] text-base leading-relaxed text-ro-text-2">
            {isAr
              ? "خطوط توحي بتوتر الأوتار مع السكرول — تمثيل بصري أنيق، لا معادل صوتي مزخرف ولا تشغيل تلقائي للصوت."
              : "Lines that suggest string tension with scroll — elegant visual metaphor, not a decorative equalizer, and never autoplayed audio."}
          </p>
        </div>

        <div
          className="mx-auto mt-14 max-w-3xl"
          data-story-resonance-lines
          aria-hidden
        >
          <svg viewBox="0 0 600 80" className="w-full text-ro-plum" fill="none">
            {[0, 1, 2, 3, 4].map((i) => (
              <path
                key={i}
                data-resonance-line
                d="M0,40 Q150,40 300,40 T600,40"
                stroke="currentColor"
                strokeWidth={i === 2 ? 1.4 : 0.9}
                opacity={0.35 + i * 0.1}
                vectorEffect="non-scaling-stroke"
              />
            ))}
          </svg>
        </div>
      </div>
    </section>
  );
}
