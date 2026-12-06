"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";

export type PromoSlide = {
  id: string;
  title: string;
  body: string;
  eyebrow: string;
  cta: string;
  href: string;
  image: string | null;
  /** ink | plum | sand — the plain look when there is no occasion */
  tone: string;
  /** "" | christmas | ramadan | eid | newyear | blackfriday | winter | launch */
  theme: string;
  /** split | full | center */
  layout: string;
  /** ISO end of the offer, for the countdown */
  endsAt: string | null;
  countdown: boolean;
};

export type PromoCarouselLabels = {
  region: string;
  prev: string;
  next: string;
  pause: string;
  play: string;
  /** "{i} of {n}" */
  slideOf: string;
  days: string;
  hours: string;
  minutes: string;
  seconds: string;
  endsIn: string;
};

const DWELL = 7000;

/** Time left until endsAt; `ready` stays false until the browser takes over, so the server and the first paint agree. */
function useCountdown(endsAt: string | null, on: boolean) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    if (!on || !endsAt) return;
    setNow(Date.now());
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [endsAt, on]);
  if (!on || !endsAt) return null;
  if (now === null) return { d: -1, h: -1, m: -1, s: -1 };
  const left = Math.max(0, new Date(endsAt).getTime() - now);
  const s = Math.floor(left / 1000);
  return { d: Math.floor(s / 86400), h: Math.floor((s % 86400) / 3600), m: Math.floor((s % 3600) / 60), s: s % 60 };
}

/** The occasion's own scenery: drawn in CSS and SVG, behind the words. */
function Scenery({ theme }: { theme: string }) {
  if (theme === "christmas" || theme === "winter") {
    return (
      <div className="pc-scene pc-snow" aria-hidden>
        {Array.from({ length: 36 }, (_, i) => (
          <i key={i} style={{ "--x": `${(i * 37) % 100}%`, "--d": `${(i % 9) * 0.9}s`, "--s": `${0.5 + ((i * 7) % 10) / 10}` } as CSSProperties} />
        ))}
        {theme === "christmas" ? (
          <svg className="pc-garland" viewBox="0 0 1200 60" preserveAspectRatio="none">
            <path d="M0 8 Q150 52 300 8 T600 8 T900 8 T1200 8" fill="none" stroke="currentColor" strokeWidth="2" />
            {Array.from({ length: 12 }, (_, i) => (
              <circle key={i} cx={50 + i * 100} cy={i % 2 ? 22 : 30} r="6" className={`pc-bulb pc-b${i % 3}`} />
            ))}
          </svg>
        ) : null}
      </div>
    );
  }
  if (theme === "ramadan") {
    return (
      <div className="pc-scene pc-ramadan" aria-hidden>
        <svg className="pc-moon" viewBox="0 0 100 100">
          <path d="M62 10a42 42 0 1 0 28 72A36 36 0 1 1 62 10z" fill="currentColor" />
        </svg>
        {[18, 34, 74].map((x, i) => (
          <svg key={x} className="pc-lantern" style={{ "--x": `${x}%`, "--d": `${i * 0.7}s`, "--h": `${40 + i * 26}px` } as CSSProperties} viewBox="0 0 40 90">
            <line x1="20" y1="0" x2="20" y2="20" stroke="currentColor" strokeWidth="1.5" />
            <path d="M12 20h16l6 14-6 34H12L6 34z" fill="currentColor" opacity=".9" />
            <path d="M14 36h12l-2 26h-8z" className="pc-flame" />
          </svg>
        ))}
        {Array.from({ length: 22 }, (_, i) => (
          <b key={i} className="pc-star" style={{ "--x": `${(i * 41) % 100}%`, "--y": `${(i * 23) % 70}%`, "--d": `${(i % 7) * 0.5}s` } as CSSProperties} />
        ))}
      </div>
    );
  }
  if (theme === "eid" || theme === "newyear" || theme === "launch") {
    return (
      <div className={`pc-scene pc-${theme}`} aria-hidden>
        {theme === "newyear"
          ? [22, 70, 48].map((x, i) => (
              <span key={x} className="pc-burst" style={{ "--x": `${x}%`, "--y": `${20 + i * 14}%`, "--d": `${i * 1.1}s` } as CSSProperties}>
                {Array.from({ length: 12 }, (_, k) => (
                  <i key={k} style={{ "--a": `${k * 30}deg` } as CSSProperties} />
                ))}
              </span>
            ))
          : null}
        {theme === "launch" ? <span className="pc-rays" /> : null}
        {Array.from({ length: theme === "eid" ? 30 : 14 }, (_, i) => (
          <b key={i} className="pc-spark" style={{ "--x": `${(i * 29) % 100}%`, "--y": `${(i * 47) % 100}%`, "--d": `${(i % 8) * 0.4}s` } as CSSProperties} />
        ))}
      </div>
    );
  }
  if (theme === "blackfriday") {
    return (
      <div className="pc-scene pc-bf" aria-hidden>
        <span className="pc-bf__band">{"BLACK FRIDAY · ".repeat(12)}</span>
      </div>
    );
  }
  return <div className="pc-scene pc-plain" aria-hidden />;
}

function SlideBody({ s, labels, active, rtl, still }: { s: PromoSlide; labels: PromoCarouselLabels; active: boolean; rtl: boolean; still: boolean }) {
  const left = useCountdown(s.endsAt, s.countdown && active);
  const Arrow = rtl ? ArrowLeft : ArrowRight;
  return (
    <>
      <Scenery theme={s.theme} />
      {s.image ? (
        <div className="pc-media">
          {/* eslint-disable-next-line @next/next/no-img-element -- uploads are served as they are */}
          <img src={s.image} alt="" loading={active ? "eager" : "lazy"} decoding="async" draggable={false} />
        </div>
      ) : null}
      <div className="pc-copy">
        {s.eyebrow ? <p className="pc-eyebrow">{s.eyebrow}</p> : null}
        {s.title ? <h2 className="pc-title">{s.title}</h2> : null}
        {s.body ? <p className="pc-body">{s.body}</p> : null}
        {left ? (
          <div
            className="pc-count"
            role="timer"
            aria-label={left.d < 0 ? labels.endsIn : `${labels.endsIn} ${left.d} ${labels.days} ${left.h} ${labels.hours} ${left.m} ${labels.minutes}`}
          >
            <span className="pc-count__k">{labels.endsIn}</span>
            {(
              [
                [left.d, labels.days],
                [left.h, labels.hours],
                [left.m, labels.minutes],
                [left.s, labels.seconds],
              ] as const
            ).map(([v, l]) => (
              <span key={l} className="pc-count__u" aria-hidden>
                <b>{v < 0 ? "--" : String(v).padStart(2, "0")}</b>
                <small>{l}</small>
              </span>
            ))}
          </div>
        ) : null}
        {s.cta && s.href ? (
          still ? (
            // a preview shows the button, it does not leave the editor
            <span className="pc-cta">
              {s.cta}
              <Arrow className="pc-cta__arrow" width={18} height={18} strokeWidth={1.75} aria-hidden />
            </span>
          ) : (
            <Link href={s.href} className="pc-cta" prefetch={false} tabIndex={active ? 0 : -1}>
              {s.cta}
              <Arrow className="pc-cta__arrow" width={18} height={18} strokeWidth={1.75} aria-hidden />
            </Link>
          )
        ) : null}
      </div>
    </>
  );
}

/**
 * The house's occasion carousel: one slide at a time, moving on its own with a
 * visible timer that pauses under the pointer, on focus, or by the button;
 * swipe, arrows and the keyboard step it. `still` = a single slide, as in the
 * admin's preview.
 */
export function PromoCarousel({
  slides,
  labels,
  rtl,
  variant = "store",
  still = false,
}: {
  slides: PromoSlide[];
  labels: PromoCarouselLabels;
  rtl: boolean;
  variant?: "store" | "trader" | "preview";
  still?: boolean;
}) {
  const [at, setAt] = useState(0);
  const [paused, setPaused] = useState(false);
  const [hold, setHold] = useState(false);
  const [calm, setCalm] = useState(false);
  const [tick, setTick] = useState(0);
  const swipe = useRef<{ x: number; y: number } | null>(null);
  const n = slides.length;
  const go = useCallback((i: number) => {
    setAt(((i % n) + n) % n);
    setTick((t) => t + 1);
  }, [n]);

  useEffect(() => {
    setCalm(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }, []);
  const moving = !still && n > 1 && !paused && !hold && !calm;
  useEffect(() => {
    if (!moving) return;
    const id = window.setTimeout(() => go(at + 1), DWELL);
    return () => window.clearTimeout(id);
  }, [moving, at, go, tick]);
  useEffect(() => {
    if (at >= n) setAt(0);
  }, [at, n]);

  if (!n) return null;
  const Prev = rtl ? ChevronRight : ChevronLeft;
  const Next = rtl ? ChevronLeft : ChevronRight;

  return (
    <section
      className={`pc pc--${variant}`}
      aria-roledescription="carousel"
      aria-label={labels.region}
      onMouseEnter={() => setHold(true)}
      onMouseLeave={() => setHold(false)}
      onFocus={() => setHold(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setHold(false);
      }}
      onKeyDown={(e) => {
        if (n < 2) return;
        const fwd = rtl ? "ArrowLeft" : "ArrowRight";
        const back = rtl ? "ArrowRight" : "ArrowLeft";
        if (e.key === fwd) go(at + 1);
        else if (e.key === back) go(at - 1);
      }}
      onPointerDown={(e) => {
        if (e.pointerType !== "mouse") swipe.current = { x: e.clientX, y: e.clientY };
      }}
      onPointerUp={(e) => {
        const s0 = swipe.current;
        swipe.current = null;
        if (!s0 || n < 2) return;
        const dx = e.clientX - s0.x;
        if (Math.abs(dx) < 48 || Math.abs(dx) < Math.abs(e.clientY - s0.y) * 1.4) return;
        go(at + ((rtl ? dx > 0 : dx < 0) ? 1 : -1));
      }}
    >
      <div className="pc-track" aria-live={moving ? "off" : "polite"}>
        {slides.map((s, i) => (
          <article
            key={s.id}
            className={`pc-slide pc-l-${s.layout || "split"} pc-t-${s.theme || `tone-${s.tone || "ink"}`}`}
            data-on={i === at || undefined}
            aria-roledescription="slide"
            aria-label={labels.slideOf.replace("{i}", String(i + 1)).replace("{n}", String(n))}
            aria-hidden={i !== at}
            inert={i !== at || undefined}
          >
            <SlideBody s={s} labels={labels} active={i === at} rtl={rtl} still={still} />
          </article>
        ))}
      </div>

      {n > 1 ? (
        <>
          <div className="pc-bars" role="group" aria-label={labels.region}>
            {slides.map((s, i) => (
              <button
                key={s.id}
                type="button"
                aria-label={labels.slideOf.replace("{i}", String(i + 1)).replace("{n}", String(n))}
                aria-current={i === at || undefined}
                onClick={() => go(i)}
              >
                <i
                  key={i === at ? `run-${tick}` : "idle"}
                  data-state={i < at ? "done" : i === at ? (moving ? "run" : "hold") : "todo"}
                  style={{ "--dwell": `${DWELL}ms` } as CSSProperties}
                />
              </button>
            ))}
          </div>
          <div className="pc-ctrl">
            <button type="button" onClick={() => setPaused((p) => !p)} aria-label={paused ? labels.play : labels.pause} aria-pressed={paused}>
              {paused ? <Play width={16} height={16} strokeWidth={1.75} aria-hidden /> : <Pause width={16} height={16} strokeWidth={1.75} aria-hidden />}
            </button>
            <button type="button" onClick={() => go(at - 1)} aria-label={labels.prev}>
              <Prev width={18} height={18} strokeWidth={1.75} aria-hidden />
            </button>
            <button type="button" onClick={() => go(at + 1)} aria-label={labels.next}>
              <Next width={18} height={18} strokeWidth={1.75} aria-hidden />
            </button>
          </div>
        </>
      ) : null}
    </section>
  );
}
