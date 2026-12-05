"use client";

import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
} from "react";
import { pluck, prepareSound } from "@/components/storefront/story/oud-sound";

export type StringSpec = {
  /** Vertical position, 0 (top) → 1 (bottom). */
  y: number;
  /** Line width in CSS px. */
  width: number;
  /** Pitch for a pluck at horizontal fraction x (0 = inline-start). */
  hz: (x: number) => number;
};

export type StringFieldHandle = {
  /** Pluck string `i` at fraction x (0–1, inline-start based). */
  pluckAt: (i: number, x?: number, velocity?: number) => void;
};

type Vib = {
  amp: number;
  t0: number;
  at: number;
  freq: number;
};

const DECAY_MS = 1500;

/**
 * Canvas of vibrating strings. Pointer sweeps pluck, a press near a string
 * bends it and releases into a pluck. Purely visual; the accessible controls
 * live outside (buttons / keys) and call `pluckAt`.
 */
export const StringField = forwardRef<
  StringFieldHandle,
  {
    strings: StringSpec[];
    rtl: boolean;
    className?: string;
    /** Called on every pluck (index, x). */
    onPluck?: (i: number, x: number) => void;
    /** Max visual amplitude in px. */
    maxAmp?: number;
  }
>(function StringField({ strings, rtl, className, onPluck, maxAmp = 26 }, ref) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const vib = useRef<Vib[]>([]);
  const bend = useRef<{ i: number; x: number; dy: number } | null>(null);
  const last = useRef<{ x: number; y: number; t: number } | null>(null);
  const lastPluck = useRef<number[]>([]);
  const raf = useRef<number | null>(null);
  const size = useRef({ w: 0, h: 0, dpr: 1 });
  const visible = useRef(true);

  const stringsRef = useRef(strings);
  stringsRef.current = strings;
  const onPluckRef = useRef(onPluck);
  onPluckRef.current = onPluck;

  const draw = useCallback(() => {
    const c = canvasRef.current;
    if (!c) return;
    const g = c.getContext("2d");
    if (!g) return;
    const { w, h, dpr } = size.current;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, w, h);
    const now = performance.now();
    let active = false;
    const css = getComputedStyle(c);
    const base = css.getPropertyValue("--sf-string").trim() || "#e8dccb";
    const glow = css.getPropertyValue("--sf-glow").trim() || "#b794d4";

    stringsRef.current.forEach((s, i) => {
      const y0 = s.y * h;
      const v = vib.current[i];
      const b = bend.current && bend.current.i === i ? bend.current : null;
      let amp = 0;
      let at = 0.5;
      let osc = 0;
      if (b) {
        amp = b.dy;
        at = b.x;
        osc = 1;
        active = true;
      } else if (v) {
        const t = now - v.t0;
        const env = Math.exp(-t / (DECAY_MS / 3.2));
        if (env > 0.01) {
          amp = v.amp * env;
          at = v.at;
          osc = Math.sin((2 * Math.PI * v.freq * t) / 1000);
          active = true;
        } else {
          vib.current[i] = undefined as unknown as Vib;
        }
      }
      const energy = Math.min(1, Math.abs(amp * osc) / maxAmp);
      g.beginPath();
      const steps = 64;
      for (let k = 0; k <= steps; k++) {
        const fx = k / steps;
        const shape = fx < at ? fx / Math.max(at, 0.001) : (1 - fx) / Math.max(1 - at, 0.001);
        const px = rtl ? w - fx * w : fx * w;
        const py = y0 + amp * osc * shape;
        if (k === 0) g.moveTo(px, py);
        else g.lineTo(px, py);
      }
      g.lineWidth = Math.max(1.3, s.width);
      g.strokeStyle = base;
      g.shadowColor = glow;
      g.shadowBlur = 4 + energy * 22;
      g.globalAlpha = 0.82 + energy * 0.18;
      g.stroke();
      g.globalAlpha = 1;
      g.shadowBlur = 0;
    });

    if (active && visible.current) {
      raf.current = requestAnimationFrame(draw);
    } else {
      raf.current = null;
    }
  }, [maxAmp, rtl]);

  const kick = useCallback(() => {
    if (raf.current == null) raf.current = requestAnimationFrame(draw);
  }, [draw]);

  const doPluck = useCallback(
    (i: number, x = 0.5, velocity = 0.7) => {
      const s = stringsRef.current[i];
      if (!s) return;
      const now = performance.now();
      if (now - (lastPluck.current[i] ?? 0) < 30) return;
      lastPluck.current[i] = now;
      const v = Math.min(1, Math.max(0.2, velocity));
      vib.current[i] = {
        amp: maxAmp * v * (Math.random() > 0.5 ? 1 : -1),
        t0: now,
        at: Math.min(0.92, Math.max(0.08, x)),
        freq: 9 + i * 1.6,
      };
      pluck(s.hz(x), v);
      onPluckRef.current?.(i, x);
      kick();
    },
    [kick, maxAmp]
  );

  useImperativeHandle(ref, () => ({ pluckAt: doPluck }), [doPluck]);

  useEffect(() => {
    const c = canvasRef.current;
    if (!c) return;
    const fit = () => {
      const r = c.getBoundingClientRect();
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      size.current = { w: r.width, h: r.height, dpr };
      c.width = Math.round(r.width * dpr);
      c.height = Math.round(r.height * dpr);
      draw();
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(c);
    // After a graphics reset the canvas comes back empty.
    c.addEventListener("contextrestored", fit);

    // The strings breathe while in view: a silent strum on arrival, then a soft
    // touch now and then. Never over a real hand.
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let timer = 0;
    const touch = (i: number, share: number) => {
      const now = performance.now();
      const v = vib.current[i];
      if (bend.current || (v && now - v.t0 < DECAY_MS)) return;
      vib.current[i] = { amp: maxAmp * share * (Math.random() > 0.5 ? 1 : -1), t0: now, at: 0.25 + Math.random() * 0.5, freq: 9 + i * 1.6 };
      kick();
    };
    const breathe = () => {
      window.clearTimeout(timer);
      if (calm || !visible.current) return;
      timer = window.setTimeout(() => {
        if (!visible.current) return;
        touch(Math.floor(Math.random() * stringsRef.current.length), 0.3);
        breathe();
      }, 3600);
    };
    const arrive = () => {
      if (calm) return;
      stringsRef.current.forEach((_, i) => window.setTimeout(() => visible.current && touch(i, 0.6), 250 + i * 110));
      breathe();
    };
    const io = new IntersectionObserver(([e]) => {
      visible.current = e.isIntersecting;
      if (e.isIntersecting) {
        prepareSound();
        kick();
        arrive();
      }
    });
    io.observe(c);
    return () => {
      visible.current = false;
      window.clearTimeout(timer);
      c.removeEventListener("contextrestored", fit);
      ro.disconnect();
      io.disconnect();
      if (raf.current != null) cancelAnimationFrame(raf.current);
    };
  }, [draw, kick, maxAmp]);

  const localPoint = (e: React.PointerEvent) => {
    const r = canvasRef.current!.getBoundingClientRect();
    const xPx = e.clientX - r.left;
    const fx = rtl ? 1 - xPx / r.width : xPx / r.width;
    return { fx, y: e.clientY - r.top, h: r.height };
  };

  const onMove = (e: React.PointerEvent) => {
    const { fx, y, h } = localPoint(e);
    const now = performance.now();
    if (bend.current) {
      const s = stringsRef.current[bend.current.i];
      const dy = Math.max(-maxAmp * 1.4, Math.min(maxAmp * 1.4, y - s.y * h));
      bend.current = { ...bend.current, x: fx, dy };
      if (Math.abs(dy) >= maxAmp * 1.35) {
        const i = bend.current.i;
        bend.current = null;
        doPluck(i, fx, 1);
      }
      kick();
      last.current = { x: fx, y, t: now };
      return;
    }
    const prev = last.current;
    if (prev && fx >= 0 && fx <= 1) {
      const dt = Math.max(1, now - prev.t);
      stringsRef.current.forEach((s, i) => {
        const sy = s.y * h;
        if ((prev.y - sy) * (y - sy) <= 0 && prev.y !== y) {
          const speed = Math.abs(y - prev.y) / dt;
          doPluck(i, fx, 0.35 + Math.min(0.65, speed * 0.6));
        }
      });
    }
    last.current = { x: fx, y, t: now };
  };

  const onDown = (e: React.PointerEvent) => {
    const { fx, y, h } = localPoint(e);
    let best = -1;
    let bestD = 22;
    stringsRef.current.forEach((s, i) => {
      const d = Math.abs(y - s.y * h);
      if (d < bestD) {
        bestD = d;
        best = i;
      }
    });
    if (best >= 0) {
      (e.target as Element).setPointerCapture?.(e.pointerId);
      bend.current = { i: best, x: fx, dy: y - stringsRef.current[best].y * h };
      kick();
    }
    last.current = { x: fx, y, t: performance.now() };
  };

  const onUp = (e: React.PointerEvent) => {
    const b = bend.current;
    bend.current = null;
    if (b) {
      const v = Math.min(1, 0.45 + Math.abs(b.dy) / maxAmp);
      doPluck(b.i, b.x, v);
    }
    (e.target as Element).releasePointerCapture?.(e.pointerId);
  };

  return (
    <canvas
      ref={canvasRef}
      aria-hidden
      className={className}
      style={{ touchAction: "pan-y" }}
      onPointerEnter={prepareSound}
      onPointerMove={onMove}
      onPointerDown={onDown}
      onPointerUp={onUp}
      onPointerCancel={() => {
        bend.current = null;
      }}
      onPointerLeave={() => {
        last.current = null;
      }}
    />
  );
});
