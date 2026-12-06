"use client";

import { useEffect, useRef } from "react";

/** The canvas is this much larger than the mark's box (styles/story.css). */
const SPREAD = 1.4;

/**
 * The house mark as fine sawdust: tens of thousands of soft grains, written
 * straight into the pixel buffer (no per-grain canvas calls).
 * - assembles from a slow vortex on load
 * - the cursor parts the particles; they spring back
 * - a `ro-story:pluck` window event sends a ripple through the mark
 * - `--scatter` (0–1, set by scroll) drifts the mark apart into dust
 * Reduced motion: draws the assembled mark once, no loop.
 */
export function LogoParticles({
  src = "/brand/logo-mark.svg",
  className,
  label,
}: {
  src?: string;
  className?: string;
  label: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const scatter = useRef(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    // Phones show the compositor-driven mark (.ro-mark) instead: no canvas work.
    if (window.matchMedia("(max-width: 899px)").matches) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let W = 0;
    let H = 0;
    let dpr = 1;
    let n = 0;
    let tx = new Float32Array(0); // target
    let ty = new Float32Array(0);
    let px = new Float32Array(0); // position
    let py = new Float32Array(0);
    let vx = new Float32Array(0);
    let vy = new Float32Array(0);
    let sz = new Float32Array(0);
    let hue = new Float32Array(0); // 0 cream → 1 plum
    let seed = new Float32Array(0);
    let free = new Float32Array(0); // how far a grain wanders off the mark
    let buf: ImageData | null = null;
    let raf = 0;
    let visible = true;
    const t0 = performance.now();
    const mouse = { x: -9999, y: -9999, active: false };
    const ripples: { x: number; y: number; t: number }[] = [];

    const img = new Image();
    img.decoding = "async";
    img.src = src;

    const build = () => {
      const r = canvas.getBoundingClientRect();
      dpr = Math.min(1.5, window.devicePixelRatio || 1);
      W = r.width;
      H = r.height;
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      buf = canvas.width && canvas.height ? ctx.createImageData(canvas.width, canvas.height) : null;
      if (!img.complete || !img.naturalWidth || W < 10) return;

      // Rasterise the mark and sample its alpha on a grid.
      const side = (Math.min(W, H) / SPREAD) * 0.98;
      const off = document.createElement("canvas");
      const res = 720;
      off.width = res;
      off.height = res;
      const o = off.getContext("2d", { willReadFrequently: true })!;
      o.drawImage(img, 0, 0, res, res);
      const data = o.getImageData(0, 0, res, res).data;
      const pts: number[] = [];
      for (let y = 0; y < res; y++) {
        for (let x = 0; x < res; x++) {
          if (data[(y * res + x) * 4 + 3] > 128) pts.push(x, y);
        }
      }
      const weak = (navigator.hardwareConcurrency || 8) <= 4;
      const budget = Math.min(pts.length / 2, weak ? 15000 : 32000);
      const step = pts.length / 2 / budget;
      n = Math.floor(budget);
      tx = new Float32Array(n);
      ty = new Float32Array(n);
      px = new Float32Array(n);
      py = new Float32Array(n);
      vx = new Float32Array(n);
      vy = new Float32Array(n);
      sz = new Float32Array(n);
      hue = new Float32Array(n);
      seed = new Float32Array(n);
      free = new Float32Array(n);
      // Any share of the grains covers the whole mark, so a slow machine can drop some.
      const order = Uint32Array.from({ length: n }, (_, i) => i);
      for (let i = n - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [order[i], order[j]] = [order[j], order[i]];
      }
      const ox = (W - side) / 2;
      const oy = (H - side) / 2;
      for (let i = 0; i < n; i++) {
        const k = Math.min(pts.length / 2 - 1, Math.floor((order[i] + Math.random()) * step)) * 2;
        const jx = (Math.random() - 0.5) * (side / res);
        const jy = (Math.random() - 0.5) * (side / res);
        tx[i] = ox + (pts[k] / res) * side + jx;
        ty[i] = oy + (pts[k + 1] / res) * side + jy;
        // Start on a wide vortex ring around the centre.
        const a = Math.random() * Math.PI * 2;
        const rad = side * (0.7 + Math.random() * 0.9);
        px[i] = reduce ? tx[i] : W / 2 + Math.cos(a) * rad;
        py[i] = reduce ? ty[i] : H / 2 + Math.sin(a) * rad;
        vx[i] = 0;
        vy[i] = 0;
        // Mostly fine grain, a few bright ones.
        sz[i] = 0.62 + Math.pow(Math.random(), 3) * 0.75;
        // A small share floats off the edges like dust in light.
        free[i] = Math.random() < 0.035 ? 4 + Math.random() * 26 : 0;
        // Diagonal gradient across the mark: cream top-start → plum bottom-end.
        hue[i] = Math.min(1, Math.max(0, ((pts[k] * 0.4 + pts[k + 1]) / (1.4 * res)) * 1.2 + (Math.random() - 0.5) * 0.16));
        seed[i] = Math.random() * 1000;
      }
    };

    const css = () => {
      const s = getComputedStyle(canvas);
      const rgb = (v: string) => v.split(",").map(Number);
      return {
        cream: rgb(s.getPropertyValue("--lp-a").trim() || "244,231,216"),
        plum: rgb(s.getPropertyValue("--lp-b").trim() || "183,148,212"),
      };
    };
    let colors = css();

    let grow = 1;
    let cost = 0; // recent milliseconds per frame
    let lastDraw = 0;
    let lastMove = 0;
    let lastScatter = -1;
    const draw = (now: number) => {
      // Once assembled and nobody is interacting, 30 fps is enough for the shimmer.
      const idle =
        now - t0 > 3200 && now - lastMove > 1500 && ripples.length === 0 && scatter.current === lastScatter;
      lastScatter = scatter.current;
      if (idle && now - lastDraw < 33) {
        if (!reduce && visible) raf = requestAnimationFrame(draw);
        return;
      }
      lastDraw = now;
      const t = (now - t0) / 1000;
      if (!buf) return;
      const began = performance.now();
      const px8 = buf.data;
      const bw = buf.width;
      const bh = buf.height;
      px8.fill(0);
      const assemble = reduce ? 1 : Math.min(1, t / 2.6);
      const ease = 1 - Math.pow(1 - assemble, 3);
      const sc = scatter.current;
      const cx = W / 2;
      const cy = H / 2;

      const base = (0.45 + 0.55 * ease) * (1 - sc * 0.85);
      const [cr, cg, cb] = colors.cream;
      const [pr, pg, pb] = colors.plum;
      for (let i = 0; i < n; i++) {
        // Target with breathing shimmer and scroll scatter.
        let gx = tx[i] + Math.sin(t * 1.3 + seed[i]) * 0.35;
        let gy = ty[i] + Math.cos(t * 1.1 + seed[i]) * 0.35;
        if (free[i]) {
          gx += Math.sin(t * 0.32 + seed[i]) * free[i];
          gy += Math.cos(t * 0.27 + seed[i] * 1.7) * free[i];
        }
        if (sc > 0) {
          const dx = tx[i] - cx;
          const dy = ty[i] - cy;
          gx += dx * sc * 1.6 + Math.sin(seed[i]) * sc * 220;
          gy += dy * sc * 1.6 - sc * (120 + (seed[i] % 260));
        }
        // Spring toward target, stronger as the mark assembles.
        const k = 0.012 + ease * 0.06;
        vx[i] += (gx - px[i]) * k;
        vy[i] += (gy - py[i]) * k;
        // Vortex while assembling.
        if (ease < 1) {
          const dx = px[i] - cx;
          const dy = py[i] - cy;
          vx[i] += -dy * 0.004 * (1 - ease);
          vy[i] += dx * 0.004 * (1 - ease);
        }
        // Cursor parts the dust.
        if (mouse.active) {
          const dx = px[i] - mouse.x;
          const dy = py[i] - mouse.y;
          const d2 = dx * dx + dy * dy;
          if (d2 < 9000) {
            const f = (1 - d2 / 9000) * 2.4;
            const d = Math.sqrt(d2) || 1;
            vx[i] += (dx / d) * f;
            vy[i] += (dy / d) * f;
          }
        }
        // Pluck ripples.
        for (let r = 0; r < ripples.length; r++) {
          const rp = ripples[r];
          const age = (now - rp.t) / 1000;
          const front = age * 520;
          const dx = px[i] - rp.x;
          const dy = py[i] - rp.y;
          const d = Math.sqrt(dx * dx + dy * dy) || 1;
          const band = Math.abs(d - front);
          if (band < 40) {
            const f = (1 - band / 40) * 1.6 * Math.max(0, 1 - age);
            vx[i] += (dx / d) * f;
            vy[i] += (dy / d) * f;
          }
        }
        vx[i] *= 0.82;
        vy[i] *= 0.82;
        px[i] += vx[i];
        py[i] += vy[i];

        // One soft grain: coverage falls off with the distance to each pixel's centre.
        const speed = Math.min(1, Math.abs(vx[i]) + Math.abs(vy[i]));
        const twinkle = seed[i] % 1 < 0.06 ? 0.75 + 0.5 * Math.sin(t * 2.2 + seed[i]) : 1;
        const a = 255 * base * twinkle * (0.82 + speed * 0.18);
        const rad = sz[i] * grow * dpr * (1 + speed * 0.35) + 0.5;
        const X = px[i] * dpr;
        const Y = py[i] * dpr;
        const x0 = Math.max(0, Math.floor(X - rad));
        const x1 = Math.min(bw - 1, Math.floor(X + rad));
        const y0 = Math.max(0, Math.floor(Y - rad));
        const y1 = Math.min(bh - 1, Math.floor(Y + rad));
        if (x0 > x1 || y0 > y1) continue;
        const h = hue[i];
        const R = cr + (pr - cr) * h;
        const G = cg + (pg - cg) * h;
        const B = cb + (pb - cb) * h;
        for (let y = y0; y <= y1; y++) {
          const ey = y + 0.5 - Y;
          for (let x = x0; x <= x1; x++) {
            const ex = x + 0.5 - X;
            const c = rad - Math.sqrt(ex * ex + ey * ey);
            if (c <= 0) continue;
            const o = (y * bw + x) * 4;
            px8[o] = R;
            px8[o + 1] = G;
            px8[o + 2] = B;
            px8[o + 3] += c < 1 ? a * c : a;
          }
        }
      }
      ctx.putImageData(buf, 0, 0);
      // Judged once the opening is over; what is left grows a little to keep the body.
      if (t > 4) cost += (performance.now() - began - cost) * 0.05;
      if (cost > 8 && n > 12000) {
        grow *= 1.07;
        n = Math.floor(n * 0.85);
        cost = 5;
      }
      while (ripples.length && (now - ripples[0].t) / 1000 > 1.4) ripples.shift();

      if (!reduce && visible) raf = requestAnimationFrame(draw);
    };

    const start = () => {
      build();
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(draw);
    };
    if (img.complete) start();
    else img.onload = start;

    const ro = new ResizeObserver(() => {
      build();
      if (reduce) requestAnimationFrame(draw);
    });
    ro.observe(canvas);
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible && !reduce) {
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(draw);
      }
    });
    io.observe(canvas);

    const onMove = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      mouse.x = e.clientX - r.left;
      mouse.y = e.clientY - r.top;
      lastMove = performance.now();
      mouse.active = mouse.x > -60 && mouse.y > -60 && mouse.x < r.width + 60 && mouse.y < r.height + 60;
    };
    const onLeave = () => {
      mouse.active = false;
    };
    const onPluck = () => {
      ripples.push({ x: W / 2, y: H * 0.62, t: performance.now() });
    };
    const onScatter = (e: Event) => {
      scatter.current = (e as CustomEvent<number>).detail ?? 0;
    };
    const onTheme = () => {
      colors = css();
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerleave", onLeave);
    window.addEventListener("ro-story:pluck", onPluck);
    canvas.addEventListener("ro-story:scatter", onScatter);
    window.addEventListener("resize", onTheme);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("ro-story:pluck", onPluck);
      canvas.removeEventListener("ro-story:scatter", onScatter);
      window.removeEventListener("resize", onTheme);
    };
  }, [src]);

  return <canvas ref={canvasRef} role="img" aria-label={label} className={className} />;
}
