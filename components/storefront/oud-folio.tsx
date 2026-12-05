"use client";

import Image from "next/image";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";
import type { Locale } from "@/lib/i18n/config";
import { cn } from "@/lib/utils";

/**
 * Six real oud parts as a cinematic carousel — one stage, not a long scroll.
 */

export type FolioKey =
  | "sadr"
  | "shamsiya"
  | "awtars"
  | "path"
  | "musht"
  | "risha";

type Shape = "portrait" | "circle" | "band" | "token";

export const FOLIO_KEYS: FolioKey[] = [
  "sadr",
  "shamsiya",
  "awtars",
  "path",
  "musht",
  "risha",
];

export const PLATES: Record<
  FolioKey,
  {
    index: string;
    src: string;
    shape: Shape;
    name: { ar: string; en: string };
    material: { ar: string; en: string };
    title: { ar: string; en: string };
    body: { ar: string; en: string };
  }
> = {
  sadr: {
    index: "٠١",
    src: "/brand/folio/sadr-full.jpg",
    shape: "portrait",
    name: { ar: "صدر العود", en: "The soundboard" },
    material: { ar: "تنوب · شمسية وقمريات ورقمة", en: "Spruce · rose, twin roses, and pickguard" },
    title: { ar: "صدرٌ يحمل الصوت.", en: "A chest that carries the sound." },
    body: {
      ar: "لوح التنوب: شمسية كبيرة وقمريتان، ورقمة مزخرفة، ثم المشط في الأسفل.",
      en: "A spruce plate: one large rose, two smaller ones, an ornate pickguard, then the bridge below.",
    },
  },
  shamsiya: {
    index: "٠٢",
    src: "/brand/folio/shamsiya.jpg",
    shape: "circle",
    name: { ar: "الشمسية", en: "The rose" },
    material: { ar: "خرط طبقي · حلقات خشب متداخلة", en: "Layered piercing · interlaced wood rings" },
    title: { ar: "نجمة في القلب.", en: "A star in the heart." },
    body: {
      ar: "تُفرَّغ الشمسية في صدر العود. منها يمرّ النفس، وبها يُعرف البيت.",
      en: "The rose is opened in the soundboard. Breath passes through it, and the house is known by it.",
    },
  },
  awtars: {
    index: "٠٣",
    src: "/brand/folio/awtars.jpg",
    shape: "band",
    name: { ar: "الأوتار", en: "The strings" },
    material: { ar: "خمسة مجارٍ مزدوجة · فوق الشمسية", en: "Five double courses · over the rose" },
    title: { ar: "خمسة مجارٍ.", en: "Five courses." },
    body: {
      ar: "خمسة مجارٍ مزدوجة تمتد من المشط إلى البنجق. النغم يُشدّ على خمسة مجارٍ.",
      en: "Five double courses run from the bridge to the pegbox. The tone is drawn across five courses.",
    },
  },
  path: {
    index: "٠٤",
    src: "/brand/folio/sadr.jpg",
    shape: "band",
    name: { ar: "مسار النغمة", en: "The path of tone" },
    material: { ar: "من المشط نحو الشمسية والرقبة", en: "From bridge toward rose and neck" },
    title: { ar: "الطريق إلى الصوت.", en: "The path to the sound." },
    body: {
      ar: "من المشط والرقمة تمرّ المجاري فوق الشمسية نحو الرقبة. هذا مسار النغمة على الصدر.",
      en: "From bridge and pickguard the courses pass over the rose toward the neck.",
    },
  },
  musht: {
    index: "٠٥",
    src: "/brand/folio/musht.jpg",
    shape: "band",
    name: { ar: "المشط", en: "The bridge" },
    material: { ar: "عقد الأوتار · رقمة قريبة", en: "Where the courses are tied" },
    title: { ar: "حيث تُعقد الأوتار.", en: "Where the strings are tied." },
    body: {
      ar: "على المشط تُعقد المجاري. الأوتار تُربط هنا وتمتد نحو البنجق.",
      en: "At the bridge the courses are tied, then drawn up toward the pegbox.",
    },
  },
  risha: {
    index: "٠٦",
    src: "/brand/folio/risha-pro.jpg",
    shape: "token",
    name: { ar: "الريشة", en: "The risha" },
    material: { ar: "شريحة رفيعة طويلة · على المجاري", en: "A long thin blade · on the courses" },
    title: { ar: "ما يوقظ الوتر.", en: "What wakes the string." },
    body: {
      ar: "ريشة العود شريحة رفيعة طويلة. توضع على المجاري، والضربة المرنة توقظ الصوت.",
      en: "The oud risha is a long thin blade. It rests on the courses, and a flexible stroke wakes the sound.",
    },
  },
};

const SHAPE_FRAME: Record<Shape, string> = {
  portrait: "aspect-[3/4] w-[min(72vw,22rem)] md:w-[min(40vw,26rem)] rounded-[1.25rem]",
  circle: "aspect-square w-[min(68vw,20rem)] md:w-[min(36vw,24rem)] rounded-full",
  band: "aspect-[5/4] w-[min(88vw,28rem)] md:w-[min(46vw,32rem)] rounded-[1rem]",
  token: "aspect-square w-[min(48vw,14rem)] md:w-[min(28vw,16rem)] rounded-[1.5rem]",
};

const AUTO_MS = 5600;

function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduced(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);
  return reduced;
}

export function OudFolio({ locale }: { locale: Locale }) {
  const isAr = locale === "ar";
  const reduced = usePrefersReducedMotion();
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [progress, setProgress] = useState(0);
  const [animKey, setAnimKey] = useState(0);
  const dragX = useRef<number | null>(null);
  const rootRef = useRef<HTMLElement>(null);

  const go = useCallback(
    (next: number) => {
      const n = ((next % FOLIO_KEYS.length) + FOLIO_KEYS.length) % FOLIO_KEYS.length;
      setIndex(n);
      setAnimKey((k) => k + 1);
      setProgress(0);
    },
    []
  );

  const next = useCallback(() => go(index + 1), [go, index]);
  const prev = useCallback(() => go(index - 1), [go, index]);

  useEffect(() => {
    if (reduced || paused) return;
    let raf = 0;
    let start = performance.now();
    const tick = (now: number) => {
      const t = now - start;
      const p = Math.min(1, t / AUTO_MS);
      setProgress(p);
      if (p >= 1) {
        start = now;
        setIndex((i) => (i + 1) % FOLIO_KEYS.length);
        setAnimKey((k) => k + 1);
        setProgress(0);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [reduced, paused, index]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!rootRef.current?.contains(document.activeElement) && document.activeElement !== document.body) {
        return;
      }
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        isAr ? next() : prev();
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        isAr ? prev() : next();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isAr, next, prev]);

  const onPointerDown = (e: ReactPointerEvent) => {
    dragX.current = e.clientX;
    setPaused(true);
  };
  const onPointerUp = (e: ReactPointerEvent) => {
    if (dragX.current == null) return;
    const dx = e.clientX - dragX.current;
    dragX.current = null;
    setPaused(false);
    if (Math.abs(dx) < 48) return;
    const forward = isAr ? dx > 0 : dx < 0;
    forward ? next() : prev();
  };

  const key = FOLIO_KEYS[index];
  const plate = PLATES[key];

  return (
    <section
      ref={rootRef}
      id="story"
      data-story="folio"
      data-folio-band
      className="relative scroll-mt-24 overflow-hidden bg-[#0B080D] text-[var(--ro-sand-100)]"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setPaused(false);
      }}
    >
      <style>{`
        @keyframes ro-car-copy {
          from { opacity: 0; transform: translateY(28px); }
          to { opacity: 1; transform: none; }
        }
        @keyframes ro-car-frame {
          from { opacity: 0; transform: scale(1.12); filter: blur(8px); }
          to { opacity: 1; transform: none; filter: none; }
        }
        @keyframes ro-car-glow {
          from { opacity: 0; transform: scale(0.92); }
          to { opacity: 0.55; transform: none; }
        }
        @media (prefers-reduced-motion: reduce) {
          .ro-car-anim { animation: none !important; }
        }
      `}</style>

      <div
        className="pointer-events-none absolute inset-0 opacity-40"
        aria-hidden
        style={{
          background:
            "radial-gradient(ellipse 70% 55% at 70% 45%, color-mix(in srgb, var(--ro-plum-300) 28%, transparent), transparent 70%), radial-gradient(ellipse 50% 40% at 20% 80%, color-mix(in srgb, var(--ro-sand-100) 8%, transparent), transparent 65%)",
        }}
      />

      <div className="relative mx-auto grid min-h-[min(92vh,52rem)] max-w-[1440px] grid-cols-1 items-center gap-10 px-5 py-20 md:grid-cols-12 md:gap-8 md:px-8 md:py-24 lg:px-12">
        <div className="relative z-10 md:col-span-5 lg:col-span-5">
          <p className="ro-type-overline text-[var(--ro-plum-300)]">
            {isAr ? "دفتر الصانع" : "The maker’s folio"}
          </p>
          <h2 className="mt-3 max-w-[14ch] font-display text-3xl leading-tight md:text-5xl">
            {isAr ? "ستّ قطع، وصوتٌ واحد." : "Six parts. One voice."}
          </h2>

          <div
            key={`copy-${animKey}`}
            className="ro-car-anim mt-10"
            style={{
              animation: reduced ? undefined : "ro-car-copy 700ms cubic-bezier(0.22,1,0.36,1) both",
            }}
          >
            <div className="flex items-baseline justify-between gap-4">
              <span className="font-display text-2xl text-[var(--ro-plum-300)]">{plate.index}</span>
              <span className="text-sm text-[color-mix(in_srgb,var(--ro-sand-100)_68%,transparent)]">
                {isAr ? plate.name.ar : plate.name.en}
              </span>
            </div>
            <h3 className="mt-5 max-w-[12ch] font-display text-[clamp(2.2rem,5.5vw,3.75rem)] leading-[1.08]">
              {isAr ? plate.title.ar : plate.title.en}
            </h3>
            <p className="mt-4 max-w-[36ch] text-base leading-relaxed text-[color-mix(in_srgb,var(--ro-sand-100)_78%,transparent)] md:text-lg">
              {isAr ? plate.body.ar : plate.body.en}
            </p>
            <p className="mt-3 text-xs text-[color-mix(in_srgb,var(--ro-sand-100)_52%,transparent)]">
              {isAr ? plate.material.ar : plate.material.en}
            </p>
          </div>

          <div className="mt-10 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={prev}
              className="inline-flex h-11 min-w-11 items-center justify-center border border-[color-mix(in_srgb,var(--ro-sand-100)_28%,transparent)] px-4 text-sm transition-[border-color,background-color,transform] duration-300 hover:border-[var(--ro-sand-100)] hover:bg-[color-mix(in_srgb,var(--ro-sand-100)_8%,transparent)] active:scale-[0.97]"
              aria-label={isAr ? "السابق" : "Previous"}
            >
              {isAr ? "→" : "←"}
            </button>
            <button
              type="button"
              onClick={next}
              className="inline-flex h-11 min-w-11 items-center justify-center border border-[color-mix(in_srgb,var(--ro-sand-100)_28%,transparent)] px-4 text-sm transition-[border-color,background-color,transform] duration-300 hover:border-[var(--ro-sand-100)] hover:bg-[color-mix(in_srgb,var(--ro-sand-100)_8%,transparent)] active:scale-[0.97]"
              aria-label={isAr ? "التالي" : "Next"}
            >
              {isAr ? "←" : "→"}
            </button>
            {!reduced ? (
              <div
                className="ms-2 h-[2px] w-24 overflow-hidden bg-[color-mix(in_srgb,var(--ro-sand-100)_18%,transparent)]"
                aria-hidden
              >
                <div
                  className="h-full bg-[var(--ro-plum-300)] transition-[width] duration-100 ease-linear"
                  style={{ width: `${progress * 100}%` }}
                />
              </div>
            ) : null}
          </div>
        </div>

        <div
          className="relative z-10 flex flex-col items-center md:col-span-7 lg:col-span-7"
          onPointerDown={onPointerDown}
          onPointerUp={onPointerUp}
          onPointerCancel={() => {
            dragX.current = null;
            setPaused(false);
          }}
          style={{ touchAction: "pan-y" }}
        >
          <div className="relative flex min-h-[min(58vh,28rem)] w-full items-center justify-center">
            <div
              key={`glow-${animKey}`}
              className="ro-car-anim pointer-events-none absolute size-[min(70vw,26rem)] rounded-full"
              style={{
                background:
                  "radial-gradient(circle, color-mix(in srgb, var(--ro-plum-300) 35%, transparent), transparent 70%)",
                animation: reduced ? undefined : "ro-car-glow 900ms cubic-bezier(0.22,1,0.36,1) both",
              }}
              aria-hidden
            />
            <figure
              key={`frame-${animKey}`}
              className={cn(
                "ro-car-anim relative overflow-hidden shadow-[0_40px_80px_-30px_rgba(0,0,0,0.85)] ring-1 ring-[color-mix(in_srgb,var(--ro-sand-100)_18%,transparent)]",
                SHAPE_FRAME[plate.shape]
              )}
              style={{
                animation: reduced
                  ? undefined
                  : "ro-car-frame 900ms cubic-bezier(0.22,1,0.36,1) both",
              }}
            >
              <Image
                src={plate.src}
                alt={isAr ? plate.name.ar : plate.name.en}
                fill
                sizes="(max-width: 768px) 80vw, 420px"
                className="object-cover"
                priority={index === 0}
              />
            </figure>
          </div>

          <div
            className="mt-8 flex w-full max-w-xl flex-wrap items-center justify-center gap-2.5"
            role="tablist"
            aria-label={isAr ? "قطع العود" : "Oud parts"}
          >
            {FOLIO_KEYS.map((k, i) => {
              const p = PLATES[k];
              const active = i === index;
              return (
                <button
                  key={k}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  aria-label={isAr ? p.name.ar : p.name.en}
                  onClick={() => go(i)}
                  className={cn(
                    "group relative overflow-hidden transition-[transform,box-shadow,opacity] duration-500",
                    p.shape === "circle" ? "rounded-full" : "rounded-md",
                    p.shape === "band" ? "h-12 w-16" : "size-12",
                    active
                      ? "opacity-100 ring-2 ring-[var(--ro-plum-300)] ring-offset-2 ring-offset-[#0B080D]"
                      : "opacity-55 hover:opacity-90"
                  )}
                >
                  <Image
                    src={p.src}
                    alt=""
                    fill
                    sizes="64px"
                    className="object-cover transition-transform duration-500 group-hover:scale-110"
                  />
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
