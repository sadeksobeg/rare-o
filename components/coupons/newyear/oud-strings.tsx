"use client";

import { useCallback, useEffect, useRef } from "react";
import { Volume2, VolumeX } from "lucide-react";
import { pluck, prepareSound, setSoundEnabled, useSoundEnabled } from "@/components/storefront/story/oud-sound";

/**
 * The hero oud: a real photograph with its eleven strings drawn on top.
 * Sweep across them (mouse or finger) to play; sound stays off until asked.
 * String ends were measured on /brand/lab/oud-cut2.webp (819 × 1024).
 */
const VB = { w: 819, h: 1024 };
const NUT = { y: 82, x0: 399, x1: 441 };
const BRIDGE = { y: 818, x0: 368, x1: 456 };

// Low → high: one bass string, then five double courses (Arabic tuning).
const NOTES = [
  { hz: 65.41, ar: "قرار راست", en: "Qarar Rast" },
  { hz: 87.31, ar: "جهاركاه", en: "Jaharkah" },
  { hz: 87.31, ar: "جهاركاه", en: "Jaharkah" },
  { hz: 110.0, ar: "عشيران", en: "ʿUshayran" },
  { hz: 110.0, ar: "عشيران", en: "ʿUshayran" },
  { hz: 146.83, ar: "دوكاه", en: "Dukah" },
  { hz: 146.83, ar: "دوكاه", en: "Dukah" },
  { hz: 196.0, ar: "نوى", en: "Nawa" },
  { hz: 196.0, ar: "نوى", en: "Nawa" },
  { hz: 261.63, ar: "كردان", en: "Kurdan" },
  { hz: 261.63, ar: "كردان", en: "Kurdan" },
];
// Double courses sit close together: widen the gaps between courses.
const SLOT = [0, 1.25, 1.85, 3.05, 3.65, 4.85, 5.45, 6.65, 7.25, 8.45, 9.05];
const SPAN = SLOT[SLOT.length - 1];
const strings = SLOT.map((s) => {
  const f = s / SPAN;
  return { top: NUT.x0 + (NUT.x1 - NUT.x0) * f, bottom: BRIDGE.x0 + (BRIDGE.x1 - BRIDGE.x0) * f };
});
const xAt = (i: number, y: number) => {
  const t = (y - NUT.y) / (BRIDGE.y - NUT.y);
  return strings[i].top + (strings[i].bottom - strings[i].top) * t;
};

export function OudStrings({ lang, alt }: { lang: "ar" | "en"; alt: string }) {
  const sound = useSoundEnabled();
  const svgRef = useRef<SVGSVGElement>(null);
  const lineRefs = useRef<Array<SVGGElement | null>>([]);
  const last = useRef<{ x: number; y: number } | null>(null);
  const touched = useRef(false);
  const ringsRef = useRef<HTMLSpanElement>(null);
  const lastRing = useRef(0);

  const hit = useCallback((i: number, velocity: number, audible = true) => {
    const g = lineRefs.current[i];
    if (g) {
      g.classList.remove("is-hit");
      void g.getBoundingClientRect();
      g.classList.add("is-hit");
    }
    // A ring of light leaves the rosette, like the sound leaving the bowl.
    const now = performance.now();
    if (ringsRef.current && now - lastRing.current > 90) {
      lastRing.current = now;
      const ring = document.createElement("i");
      ring.style.setProperty("--s", String(0.7 + velocity * 0.9));
      ringsRef.current.appendChild(ring);
      window.setTimeout(() => ring.remove(), 1700);
    }
    if (audible) pluck(NOTES[i].hz, velocity);
  }, []);

  // A quiet visual strum so the strings announce themselves (no sound).
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let timers: number[] = [];
    const strum = () => {
      if (touched.current) return;
      timers = strings.map((_, i) => window.setTimeout(() => hit(i, 0.4, false), 900 + i * 55));
    };
    strum();
    const every = window.setInterval(strum, 9000);
    return () => {
      window.clearInterval(every);
      timers.forEach((t) => window.clearTimeout(t));
    };
  }, [hit]);

  const toLocal = (e: React.PointerEvent) => {
    const svg = svgRef.current;
    const m = svg?.getScreenCTM();
    if (!svg || !m) return null;
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
    return { x: p.x, y: p.y };
  };

  const onMove = (e: React.PointerEvent) => {
    const p = toLocal(e);
    if (!p) return;
    const prev = last.current;
    last.current = p;
    if (!prev || p.y < NUT.y || p.y > BRIDGE.y + 20) return;
    const speed = Math.min(1, Math.hypot(p.x - prev.x, p.y - prev.y) / 40);
    for (let i = 0; i < strings.length; i++) {
      const a = prev.x - xAt(i, Math.min(BRIDGE.y, prev.y));
      const b = p.x - xAt(i, Math.min(BRIDGE.y, p.y));
      if (a === 0 || Math.sign(a) !== Math.sign(b)) {
        touched.current = true;
        hit(i, 0.35 + speed * 0.65);
      }
    }
  };

  const onDown = (e: React.PointerEvent) => {
    prepareSound();
    const p = toLocal(e);
    last.current = p;
    if (!p || p.y < NUT.y || p.y > BRIDGE.y + 20) return;
    let best = -1;
    let d = 14;
    strings.forEach((_, i) => {
      const dx = Math.abs(p.x - xAt(i, Math.min(BRIDGE.y, p.y)));
      if (dx < d) {
        d = dx;
        best = i;
      }
    });
    if (best >= 0) {
      touched.current = true;
      hit(best, 0.7);
    }
  };

  const strumAll = () => {
    touched.current = true;
    strings.forEach((_, i) => window.setTimeout(() => hit(i, 0.55), i * 45));
  };

  return (
    <div className="ny-oud-frame">
      {/* eslint-disable-next-line @next/next/no-img-element -- lab hero, a static brand photograph */}
      <img src="/brand/lab/oud-cut2.webp" alt={alt} width={VB.w} height={VB.h} fetchPriority="high" />
      <span className="ny-sheen" aria-hidden />
      {/* eslint-disable-next-line @next/next/no-img-element -- the oud's reflection on the stage floor */}
      <img className="ny-reflect" src="/brand/lab/oud-cut2.webp" alt="" aria-hidden />
      <span className="ny-rings" ref={ringsRef} aria-hidden />
      <svg
        ref={svgRef}
        viewBox={`0 0 ${VB.w} ${VB.h}`}
        className="ny-strings"
        onPointerMove={onMove}
        onPointerDown={onDown}
        onPointerLeave={() => (last.current = null)}
        aria-hidden
      >
        <defs>
          <linearGradient id="ny-str" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" style={{ stopColor: "var(--sand-200)", stopOpacity: 0 }} />
            <stop offset="0.25" style={{ stopColor: "var(--sand-200)" }} />
            <stop offset="0.85" style={{ stopColor: "var(--amber-400)" }} />
            <stop offset="1" style={{ stopColor: "var(--amber-400)", stopOpacity: 0 }} />
          </linearGradient>
        </defs>
        {/* Wide transparent band so the whole neck and face feel playable. */}
        <rect x={NUT.x0 - 140} y={NUT.y} width={BRIDGE.x1 - NUT.x0 + 280} height={BRIDGE.y - NUT.y + 20} fill="transparent" />
        {strings.map((s, i) => (
          <g key={i} ref={(el) => void (lineRefs.current[i] = el)} className="ny-str" style={{ "--d": `${(i % 3) * 0.02}s` } as React.CSSProperties}>
            <line x1={s.top} y1={NUT.y} x2={s.bottom} y2={BRIDGE.y} stroke="url(#ny-str)" strokeWidth={i === 0 ? 2.4 : 1.6} />
          </g>
        ))}
      </svg>
      <div className="ny-oud-ui">
        <button
          type="button"
          className={`ny-sound ${sound ? "is-on" : ""}`}
          aria-pressed={sound}
          onClick={() => {
            setSoundEnabled(!sound);
            if (!sound) window.setTimeout(strumAll, 250);
          }}
        >
          {sound ? <Volume2 size={16} strokeWidth={1.5} aria-hidden /> : <VolumeX size={16} strokeWidth={1.5} aria-hidden />}
          {sound ? (lang === "ar" ? "صوت العود يعمل" : "Oud sound on") : lang === "ar" ? "شغّل صوت العود" : "Turn on the oud"}
        </button>
        <span className="ny-hint">{lang === "ar" ? "مرّر إصبعك على الأوتار واعزف" : "Sweep across the strings to play"}</span>
      </div>
    </div>
  );
}

/** Rast arpeggio for a revealed prize: longer and higher the rarer it is. */
export function playPrize(rarity: "common" | "rare" | "epic" | "legendary") {
  const rast = [130.81, 146.83, 160.1, 174.61, 196.0, 220.0, 240.0, 261.63, 293.66, 329.63];
  const n = { common: 4, rare: 5, epic: 7, legendary: 10 }[rarity];
  rast.slice(0, n).forEach((hz, i) => window.setTimeout(() => pluck(hz, 0.55 + i * 0.03), i * 110));
  window.setTimeout(() => {
    pluck(130.81, 0.8);
    pluck(196.0, 0.7);
    pluck(261.63, 0.7);
  }, n * 110 + 160);
}

export function knock() {
  prepareSound();
  pluck(65.41, 0.9);
}

/** Gold dust rising through the spotlight, and a gentle 3D tilt that follows the pointer. */
export function StageLife() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    const stage = canvas?.parentElement;
    if (!canvas || !ctx || !stage) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const gold = getComputedStyle(stage).getPropertyValue("--amber-400").trim() || "rgb(196 165 116)";
    const cream = getComputedStyle(stage).getPropertyValue("--sand-200").trim() || "rgb(244 231 216)";
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    let w = 0;
    let h = 0;
    const size = () => {
      w = stage.clientWidth;
      h = stage.clientHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    size();
    const motes = Array.from({ length: 46 }, () => ({ x: Math.random(), y: Math.random(), r: Math.random() * 1.8 + 0.4, v: Math.random() * 0.0009 + 0.0003, p: Math.random() * 6.28, c: Math.random() < 0.7 ? gold : cream }));
    let raf = 0;
    let visible = true;
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
    io.observe(stage);
    const draw = (t: number) => {
      raf = requestAnimationFrame(draw);
      if (!visible) return;
      ctx.clearRect(0, 0, w, h);
      for (const m of motes) {
        if (!reduce) {
          m.y -= m.v;
          if (m.y < -0.02) {
            m.y = 1.02;
            m.x = 0.25 + Math.random() * 0.5;
          }
        }
        const x = (m.x + Math.sin(t / 1400 + m.p) * 0.012) * w;
        const y = m.y * h;
        const fade = Math.min(1, m.y * 3) * Math.min(1, (1 - m.y) * 4);
        ctx.globalAlpha = 0.75 * fade * (0.6 + 0.4 * Math.sin(t / 500 + m.p));
        ctx.fillStyle = m.c;
        ctx.beginPath();
        ctx.arc(x, y, m.r, 0, 6.28);
        ctx.fill();
      }
    };
    raf = requestAnimationFrame(draw);
    window.addEventListener("resize", size);

    // Tilt: only for a mouse, never for touch or reduced motion.
    const fine = window.matchMedia("(pointer: fine)").matches && !reduce;
    let tx = 0;
    let ty = 0;
    let cx = 0;
    let cy = 0;
    let tiltRaf = 0;
    const onMove = (e: PointerEvent) => {
      const r = stage.getBoundingClientRect();
      tx = ((e.clientX - r.left) / r.width - 0.5) * 2;
      ty = ((e.clientY - r.top) / r.height - 0.5) * 2;
    };
    const tilt = () => {
      tiltRaf = requestAnimationFrame(tilt);
      cx += (tx - cx) * 0.06;
      cy += (ty - cy) * 0.06;
      stage.style.setProperty("--tx", cx.toFixed(3));
      stage.style.setProperty("--ty", cy.toFixed(3));
    };
    if (fine) {
      window.addEventListener("pointermove", onMove);
      tiltRaf = requestAnimationFrame(tilt);
    }
    return () => {
      cancelAnimationFrame(raf);
      cancelAnimationFrame(tiltRaf);
      io.disconnect();
      window.removeEventListener("resize", size);
      window.removeEventListener("pointermove", onMove);
    };
  }, []);
  return <canvas ref={ref} className="ny-dust" aria-hidden />;
}
