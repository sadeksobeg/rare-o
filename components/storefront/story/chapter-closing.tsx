"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import { ArrowUpLeft, ArrowUpRight, CheckCheck, MessageCircle, PackageSearch, Send } from "lucide-react";
import type { Locale } from "@/lib/i18n/config";
import type { HomepageProduct } from "@/lib/catalog/homepage-types";
import type { StoryCopy } from "@/lib/storefront/story-copy";
import { href } from "@/lib/href";
import { stickyScene, useStoryGsap } from "@/components/storefront/story/use-story-gsap";
import { ChapterMark } from "@/components/storefront/story/story-bits";
import { StringField, type StringFieldHandle } from "@/components/storefront/story/string-field";
import { Magnetic } from "@/components/storefront/story/magnetic";

const STEP_ICONS = [PackageSearch, Send, MessageCircle];

/* ------------------------------------------------------------------ 07 */

export function ChapterRitual({
  copy,
  locale,
  piece,
}: {
  copy: StoryCopy;
  locale: Locale;
  piece: HomepageProduct | null;
}) {
  const ref = useRef<HTMLElement>(null);
  const [step, setStep] = useState(3); // lite / no-JS: everything visible
  const c = copy.ritual;
  const Arrow = locale === "ar" ? ArrowUpLeft : ArrowUpRight;
  // Illustrative: a walnut oud of the house's own making (not a live catalog item).
  const pieceName = c.phone.piece;
  void piece;

  useStoryGsap(ref, ({ ScrollTrigger }, root) => {
    setStep(0);
    // Desktop: pin and play. Phones: the phone sits below the steps, so play
    // the conversation as the section scrolls by instead of pinning.
    const wide = window.matchMedia("(min-width: 900px)").matches;
    const scene = wide ? stickyScene(ScrollTrigger, root, (vh) => vh * 2.2) : null;
    const st = ScrollTrigger.create({
      trigger: root,
      start: wide ? "top top" : "top 70%",
      end: scene ? scene.end : "bottom 80%",
      onUpdate: (self: { progress: number }) => {
        const s = self.progress < 0.08 ? 0 : self.progress < 0.38 ? 1 : self.progress < 0.68 ? 2 : 3;
        setStep((cur) => (cur === s ? cur : s));
      },
    });
    return () => {
      st.kill();
      scene?.release();
      setStep(3);
    };
  });

  return (
    <section ref={ref} aria-labelledby="story-ritual" className="ro-story-light relative">
      <div data-pin className="relative flex min-h-[100svh] items-center overflow-hidden px-5 py-24 md:px-10">
        <div className="mx-auto grid w-full max-w-[1440px] items-center gap-14 md:grid-cols-12">
          <div className="md:col-span-6">
            <ChapterMark n={c.n} label={c.label} id="story-ritual" />
            <p className="ro-story-statement ro-story-statement--md mt-6 max-w-[20ch]">{c.title}</p>

            <ol className="ro-story-steps mt-12">
              {c.steps.map((s, i) => {
                const Icon = STEP_ICONS[i];
                const state = step > i ? "is-done" : step === i ? "" : "";
                return (
                  <li key={s.t} className={`ro-story-steprow ${step >= i + 1 ? "is-on" : ""} ${state}`}>
                    <span className="ro-story-steprow__dot">
                      <Icon className="size-4" strokeWidth={1.5} aria-hidden />
                    </span>
                    <div>
                      <p className="ro-story-steprow__n" aria-hidden>
                        <bdi dir="ltr">{String(i + 1).padStart(2, "0")}</bdi>
                      </p>
                      <h3 className="ro-story-steprow__t">{s.t}</h3>
                      <p className="ro-story-steprow__d">{s.d}</p>
                    </div>
                  </li>
                );
              })}
            </ol>

            <Magnetic>
              <Link href={href("/request", locale)} className="ro-story-btn mt-12" data-cursor="view">
                {c.cta}
                <Arrow className="size-4" strokeWidth={1.5} aria-hidden />
              </Link>
            </Magnetic>
          </div>

          {/* Illustrative phone: the order conversation */}
          <div className="flex justify-center md:col-span-5 md:col-start-8" aria-hidden>
            <div className="ro-story-phone">
              <div className="ro-story-phone__bar">
                <span className="ro-story-phone__avatar">
                  <Image src="/brand/logo-mark.svg" alt="" width={22} height={22} />
                </span>
                <div>
                  <p className="ro-story-phone__title">{c.phone.title}</p>
                  <p className="ro-story-phone__status">{c.phone.status}</p>
                </div>
              </div>
              <div className="ro-story-phone__chat">
                <div className={`ro-story-bubble ro-story-bubble--me ${step >= 1 ? "is-in" : ""}`}>
                  <div className="ro-story-bubble__piece">
                    <span className="relative block aspect-square w-16 shrink-0 overflow-hidden rounded-lg">
                      <Image src="/story/photos/oud-back-wall.webp" alt="" fill sizes="64px" className="object-cover" />
                    </span>
                    <span>
                      <b>{pieceName}</b>
                      <em>{c.phone.pieceNote}</em>
                    </span>
                  </div>
                </div>
                <div className={`ro-story-bubble ro-story-bubble--me ${step >= 2 ? "is-in" : ""}`}>
                  {c.phone.summary}
                  <CheckCheck className="ro-story-bubble__tick" strokeWidth={1.5} />
                </div>
                <div className={`ro-story-bubble ro-story-bubble--them ${step >= 3 ? "is-in" : ""}`}>
                  {c.phone.reply}
                </div>
                <div className={`ro-story-typing ${step >= 3 ? "is-in" : ""}`}>
                  <i />
                  <i />
                  <i />
                </div>
              </div>
              <p className="ro-story-phone__note">{c.phone.note}</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ 08 */

const TRACK_PHOTOS = [
  "/story/photos/oud-dark-wall.webp",
  "/story/photos/luthier-window.webp",
  "/story/photos/ouds-hanging.webp",
  "/story/photos/craftsman-dark.webp",
];

export function ChapterTraders({ copy, locale }: { copy: StoryCopy; locale: Locale }) {
  const ref = useRef<HTMLElement>(null);
  const [open, setOpen] = useState(0);
  const c = copy.traders;
  const Arrow = locale === "ar" ? ArrowUpLeft : ArrowUpRight;
  const row = [...c.words, ...c.words, ...c.words];

  useStoryGsap(ref, ({ gsap, ScrollTrigger }, root) => {
    const lanes = Array.from(root.querySelectorAll<HTMLElement>("[data-lane]"));
    const xs = lanes.map((l) => gsap.quickTo(l, "xPercent", { duration: 0.6, ease: "power3.out" }));
    const ks = lanes.map((l) => gsap.quickTo(l, "skewX", { duration: 0.5, ease: "power3.out" }));
    const scene = wide ? stickyScene(ScrollTrigger, root, (vh) => vh * 2.2) : null;
    const st = ScrollTrigger.create({
      trigger: root,
      start: "top bottom",
      end: "bottom top",
      onUpdate: (self: { progress: number; getVelocity: () => number }) => {
        const skew = Math.max(-8, Math.min(8, self.getVelocity() / -300));
        lanes.forEach((_, i) => {
          xs[i]((i % 2 ? 1 : -1) * self.progress * 22);
          ks[i](skew);
        });
      },
    });
    return () => st.kill();
  });

  return (
    <section ref={ref} aria-labelledby="story-traders" className="ro-story-dark relative overflow-hidden py-24">
      <div aria-hidden className="pointer-events-none select-none space-y-2">
        {[0, 1].map((lane) => (
          <div key={lane} data-lane className="ro-story-marquee flex w-max gap-10 whitespace-nowrap">
            {row.map((w, i) => (
              <span key={`${lane}-${i}`} className={i % 2 ? "is-outline" : ""}>
                {w}
                <span className="ro-story-marquee__dot">·</span>
              </span>
            ))}
          </div>
        ))}
      </div>

      <div className="mx-auto mt-16 w-full max-w-[1440px] px-5 md:px-10">
        <div className="flex flex-wrap items-end justify-between gap-8">
          <div>
            <h2 id="story-traders" className="ro-story-kicker">
              {c.label}
            </h2>
            <p className="ro-story-lede mt-4 max-w-xl">{c.line}</p>
          </div>
          <Magnetic>
            <Link href={href("/trader/login", locale)} className="ro-story-btn ro-story-btn--ghost" data-cursor="view">
              {c.cta}
              <Arrow className="size-4" strokeWidth={1.5} aria-hidden />
            </Link>
          </Magnetic>
        </div>

        <ul className="ro-story-tracks mt-12">
          {c.tracks.map((t, i) => (
            <li
              key={t.t}
              className={`ro-story-track ${open === i ? "is-open" : ""}`}
              onPointerEnter={() => setOpen(i)}
              onFocus={() => setOpen(i)}
              tabIndex={0}
            >
              <Image src={TRACK_PHOTOS[i]} alt="" fill sizes="(min-width: 900px) 50vw, 100vw" className="ro-story-track__img object-cover" />
              <span className="ro-story-track__veil" aria-hidden />
              <span className="ro-story-track__n" aria-hidden>
                <bdi dir="ltr">{String(i + 1).padStart(2, "0")}</bdi>
              </span>
              <div className="ro-story-track__body">
                <h3 className="ro-story-track__t">{t.t}</h3>
                <p className="ro-story-track__d">{t.d}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ 09 */

/** Final cadence on maqam Rast: C D E½♭ F G — ends on the tonic. */
const CADENCE = [196.0, 174.61, 160.1, 146.83, 130.81];

export function ChapterFinale({ copy, locale }: { copy: StoryCopy; locale: Locale }) {
  const ref = useRef<HTMLElement>(null);
  const field = useRef<StringFieldHandle>(null);
  const c = copy.finale;
  const Arrow = locale === "ar" ? ArrowUpLeft : ArrowUpRight;
  const strings = useMemo(
    () => [{ y: 0.5, width: 1.2, hz: (x: number) => CADENCE[Math.min(CADENCE.length - 1, Math.floor(x * CADENCE.length))] }],
    []
  );

  useStoryGsap(ref, ({ gsap }, root) => {
    gsap.fromTo(
      root.querySelector("[data-fin-photo]"),
      { clipPath: "circle(8% at 50% 50%)", scale: 1.2 },
      {
        clipPath: "circle(75% at 50% 50%)",
        scale: 1,
        ease: "none",
        scrollTrigger: { trigger: root, start: "top 80%", end: "center center", scrub: 0.6 },
      }
    );
    gsap.fromTo(
      root.querySelectorAll("[data-fin-word]"),
      { opacity: 0, y: 40, filter: "blur(10px)" },
      {
        opacity: 1,
        y: 0,
        filter: "blur(0px)",
        stagger: 0.06,
        ease: "power3.out",
        scrollTrigger: { trigger: root, start: "top 40%", end: "center 40%", scrub: 0.6 },
      }
    );
  });

  const playCadence = () => {
    CADENCE.forEach((_, i) => window.setTimeout(() => field.current?.pluckAt(0, (i + 0.5) / CADENCE.length, 0.7), i * 220));
  };

  return (
    <section ref={ref} aria-labelledby="story-finale" className="ro-story-dark relative isolate flex min-h-[100svh] flex-col overflow-hidden">
      <div data-fin-photo className="absolute inset-0 -z-10" aria-hidden>
        <Image src="/story/photos/oud-dark-wall.webp" alt="" fill sizes="100vw" className="object-cover" />
      </div>
      <div className="ro-story-finale-veil absolute inset-0 -z-10" aria-hidden />
      <div className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col items-center justify-center px-5 py-24 text-center md:px-10">
        <h2 id="story-finale" className="ro-story-display ro-story-display--fin mx-auto max-w-[16ch]">
          {c.line.split(" ").map((w, i) => (
            <span key={`${w}-${i}`} className="ro-story-line">
              <span data-fin-word className="inline-block">
                {w}&nbsp;
              </span>
            </span>
          ))}
        </h2>
        <div className="mt-12 flex flex-wrap justify-center gap-4">
          <Magnetic>
            <Link href={href("/catalog", locale)} className="ro-story-btn" data-cursor="view">
              {c.primary}
              <Arrow className="size-4" strokeWidth={1.5} aria-hidden />
            </Link>
          </Magnetic>
          <Magnetic>
            <Link href={href("/contact", locale)} className="ro-story-btn ro-story-btn--ghost" data-cursor="view">
              {c.secondary}
            </Link>
          </Magnetic>
        </div>
      </div>
      <div className="relative h-28 w-full">
        <StringField
          ref={field}
          strings={strings}
          rtl={locale === "ar"}
          maxAmp={18}
          className="ro-story-strings absolute inset-0 h-full w-full cursor-crosshair"
        />
        <button type="button" onClick={playCadence} className="ro-story-lastnote">
          {c.lastNote}
        </button>
      </div>
    </section>
  );
}
