"use client";

import { useEffect, useRef } from "react";
import { P } from "@/lib/coupons/palette";

/**
 * Night sky: twinkling stars and brand-coloured fireworks on a canvas.
 * Colours are read from the CSS tokens at runtime. With reduced motion the
 * stars are drawn once and no rocket is launched.
 * Other components can ask for a show: window.dispatchEvent(new CustomEvent("ro:fireworks", { detail: { x, y, n } })).
 */
export function NewYearSky() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const css = getComputedStyle(document.documentElement);
    const tok = (n: string, f: string) => css.getPropertyValue(n).trim() || f;
    const palette = [tok("--amber-400", P.amber), tok("--plum-300", P.plum300), tok("--sand-200", P.sand200), tok("--plum-200", P.plum200)];
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    let w = 0;
    let h = 0;
    type Star = { x: number; y: number; r: number; p: number };
    type Spark = { x: number; y: number; vx: number; vy: number; life: number; max: number; c: string };
    type Rocket = { x: number; y: number; vy: number; tx: number; ty: number; c: string };
    let stars: Star[] = [];
    let sparks: Spark[] = [];
    let rockets: Rocket[] = [];

    const resize = () => {
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      stars = Array.from({ length: Math.round((w * h) / 5200) }, () => ({ x: Math.random() * w, y: Math.random() * h * 0.85, r: Math.random() * 1.2 + 0.2, p: Math.random() * Math.PI * 2 }));
    };
    resize();
    window.addEventListener("resize", resize);

    const explode = (x: number, y: number, n = 70) => {
      const c = palette[Math.floor(Math.random() * palette.length)];
      for (let i = 0; i < n; i += 1) {
        const a = (Math.PI * 2 * i) / n + Math.random() * 0.2;
        const s = Math.random() * 3.4 + 1.2;
        sparks.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 0, max: 60 + Math.random() * 40, c: Math.random() < 0.2 ? palette[2] : c });
      }
    };
    const launch = (tx = Math.random() * w * 0.8 + w * 0.1, ty = Math.random() * h * 0.35 + h * 0.08) => {
      rockets.push({ x: tx + (Math.random() - 0.5) * 80, y: h + 10, vy: -(9 + Math.random() * 3), tx, ty, c: palette[0] });
    };
    const onShow = (e: Event) => {
      if (reduce) return;
      const d = (e as CustomEvent<{ x?: number; y?: number; n?: number }>).detail ?? {};
      const n = d.n ?? 5;
      for (let i = 0; i < n; i += 1) setTimeout(() => launch(d.x ? d.x + (Math.random() - 0.5) * 300 : undefined, d.y), i * 180);
    };
    window.addEventListener("ro:fireworks", onShow);

    let raf = 0;
    let t = 0;
    let next = 40;
    const frame = () => {
      t += 1;
      ctx.clearRect(0, 0, w, h);
      for (const s of stars) {
        ctx.globalAlpha = reduce ? 0.7 : 0.35 + 0.65 * Math.abs(Math.sin(t * 0.02 + s.p));
        ctx.fillStyle = palette[2];
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
      if (reduce) return;
      if (--next <= 0 && !document.hidden) {
        launch();
        next = 70 + Math.random() * 110;
      }
      rockets = rockets.filter((r) => {
        r.y += r.vy;
        r.vy *= 0.985;
        ctx.globalAlpha = 0.9;
        ctx.fillStyle = r.c;
        ctx.fillRect(r.x, r.y, 2, 8);
        if (r.y <= r.ty || r.vy > -2) {
          explode(r.x, r.y);
          return false;
        }
        return true;
      });
      ctx.globalCompositeOperation = "lighter";
      sparks = sparks.filter((p) => {
        p.life += 1;
        p.vx *= 0.975;
        p.vy = p.vy * 0.975 + 0.045;
        p.x += p.vx;
        p.y += p.vy;
        const k = 1 - p.life / p.max;
        ctx.globalAlpha = Math.max(0, k);
        ctx.fillStyle = p.c;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 1.6 * k + 0.4, 0, Math.PI * 2);
        ctx.fill();
        return p.life < p.max;
      });
      ctx.globalCompositeOperation = "source-over";
      ctx.globalAlpha = 1;
      raf = requestAnimationFrame(frame);
    };
    frame();
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      window.removeEventListener("ro:fireworks", onShow);
    };
  }, []);

  return (
    <div className="ny-sky" aria-hidden>
      <div className="ny-aurora a1" />
      <div className="ny-aurora a2" />
      <canvas ref={ref} className="absolute inset-0 h-full w-full" />
    </div>
  );
}
