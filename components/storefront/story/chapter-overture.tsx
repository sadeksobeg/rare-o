"use client";

import Image from "next/image";
import { useMemo, useRef, useState } from "react";
import type { Locale } from "@/lib/i18n/config";
import type { StoryCopy } from "@/lib/storefront/story-copy";
import { StringField } from "@/components/storefront/story/string-field";
import { SoundToggle } from "@/components/storefront/story/sound-toggle";
import { useStoryGsap } from "@/components/storefront/story/use-story-gsap";
import { LogoParticles } from "@/components/storefront/story/logo-particles";

/** Maqam Rast on C3 (quarter-tone E and B), played by position along the string. */
const RAST = [130.81, 146.83, 160.1, 174.61, 196.0, 220.0, 239.9, 261.63];

export function ChapterOverture({ copy, locale }: { copy: StoryCopy; locale: Locale }) {
  const ref = useRef<HTMLElement>(null);
  const [touched, setTouched] = useState(false);
  const rtl = locale === "ar";

  const strings = useMemo(
    () => [
      {
        y: 0.5,
        width: 1.4,
        hz: (x: number) => RAST[Math.min(RAST.length - 1, Math.floor(x * RAST.length))],
      },
    ],
    []
  );

  useStoryGsap(ref, ({ gsap }, root) => {
    gsap.to(root.querySelector("[data-ov-title]"), {
      yPercent: -28,
      opacity: 0.15,
      ease: "none",
      scrollTrigger: { trigger: root, start: "top top", end: "bottom top", scrub: true },
    });
    gsap.to(root.querySelector("[data-ov-field] p"), {
      autoAlpha: 0,
      ease: "none",
      scrollTrigger: { trigger: root, start: "top top", end: "18% top", scrub: true },
    });
    gsap.to(root.querySelector("[data-ov-field] canvas"), {
      scaleY: 2.4,
      opacity: 0,
      ease: "none",
      scrollTrigger: { trigger: root, start: "30% top", end: "bottom top", scrub: true },
    });
    const logo = root.querySelector("[data-ov-logo] canvas");
    gsap.fromTo(
      root.querySelector(".ro-mark"),
      { scale: 1, opacity: 1 },
      {
        scale: 1.5,
        opacity: 0,
        ease: "power1.in",
        immediateRender: false,
        scrollTrigger: { trigger: root, start: "top top", end: "62% top", scrub: true },
      }
    );
    gsap.to(
      {},
      {
        ease: "none",
        scrollTrigger: {
          trigger: root,
          start: "top top",
          end: "bottom top",
          scrub: true,
          onUpdate: (self: { progress: number }) =>
            logo?.dispatchEvent(new CustomEvent("ro-story:scatter", { detail: self.progress })),
        },
      }
    );

  });

  return (
    <section
      ref={ref}
      aria-labelledby="story-overture-title"
      className="ro-ov ro-story-dark relative isolate flex min-h-[100svh] flex-col overflow-hidden"
    >
      <div data-ov-bg className="pointer-events-none absolute inset-0 -z-10" aria-hidden>
        <div className="ro-story-smoke absolute inset-y-0 end-0 w-full opacity-50 md:w-3/5">
          <Image src="/story/photos/smoke-plum.webp" alt="" fill priority sizes="60vw" className="object-cover" />
        </div>
        <div className="ro-story-vignette absolute inset-0" />
      </div>

      <div className="mx-auto flex w-full max-w-[1440px] items-center justify-between px-5 pt-[4.9rem] md:px-10 md:pt-32">
        <p className="ro-story-kicker ro-story-rise" style={{ ["--d" as string]: "0.1s" }}>
          <bdi dir="ltr">RARE OUD</bdi> · {copy.overture.kicker.split("·")[1]?.trim()}
        </p>
        <SoundToggle onLabel={copy.soundOn} offLabel={copy.soundOff} />
      </div>

      <div className="relative mx-auto grid w-full max-w-[1440px] flex-1 items-center gap-8 px-5 md:grid-cols-12 md:px-10">
        <div data-ov-title className="relative z-10 md:col-span-6 md:row-start-1">
          <h1 id="story-overture-title" className="ro-story-display">
            {copy.overture.title.map((w, i) => (
              <span key={w} className="ro-story-line">
                <span className="ro-story-word" style={{ ["--d" as string]: `${0.15 + i * 0.14}s` }}>
                  {w}
                </span>
              </span>
            ))}
          </h1>
          <p className="ro-story-lede ro-story-rise mt-6 max-w-xl" style={{ ["--d" as string]: "0.6s" }}>
            {copy.overture.sub}
          </p>
        </div>
        <div
          data-ov-logo
          className="ro-ov__logo relative order-first h-[34svh] md:order-none md:col-span-6 md:col-start-7 md:h-[80vh]"
        >
          {/* Desktop: dust around the solid mark (nothing is drawn on phones) */}
          <LogoParticles
            label="RARE OUD"
            className="ro-story-logo absolute inset-0 h-full w-full"
          />
          {/* The wood half and the sound half meet, then ring. Transform and
              opacity only, so loading work can never stall it. */}
          <div className="ro-mark" aria-hidden>
            <span className="ro-mark__halo" />
            <span className="ro-mark__ring" />
            <span className="ro-mark__ring" />
            <span className="ro-mark__ring" />
            {["wood", "stem", "sound"].map((part) => (
              <span key={part} className={`ro-mark__part ro-mark__part--${part}`}>
                <span className="ro-mark__face">
                  <span className="ro-mark__metal" />
                </span>
              </span>
            ))}
            <span className="ro-mark__face">
              <span className="ro-mark__sheen" />
            </span>
          </div>
        </div>
      </div>

      <div data-ov-field className="relative mt-2 h-[13svh] min-h-24 md:-mt-[14vh] md:h-[24vh] md:min-h-40 w-full origin-center">
        <StringField
          strings={strings}
          rtl={rtl}
          maxAmp={34}
          onPluck={() => setTouched(true)}
          className="ro-story-strings absolute inset-0 h-full w-full cursor-crosshair"
        />
        <p
          className={`ro-story-hint pointer-events-none absolute inset-x-0 bottom-1 text-center md:bottom-4 transition-opacity duration-700 ${
            touched ? "opacity-0" : "opacity-100"
          }`}
        >
          {copy.soundHint}
        </p>
      </div>

      <div className="flex justify-center pb-4 md:pb-8" aria-hidden>
        <span className="ro-story-scrollcue">{copy.scroll}</span>
      </div>
    </section>
  );
}
