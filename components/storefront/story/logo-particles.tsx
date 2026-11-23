"use client";

import { useEffect, useRef } from "react";

/**
 * The house mark assembled from thousands of "sawdust" particles.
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
    let bucket: Float32Array[] = [];
    const bucketLen = new Int32Array(12);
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
      dpr = Math.min(2, window.devicePixelRatio || 1);
      W = r.width;
      H = r.height;
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      if (!img.complete || !img.naturalWidth || W < 10) return;

      // Rasterise the mark and sample its alpha on a grid.
      const side = Math.min(W, H) * (window.innerWidth < 900 ? 0.92 : 0.98);
      const off = document.createElement("canvas");
      const res = 300;
      off.width = res;
      off.height = res;
      const o = off.getContext("2d", { willReadFrequently: true })!;
      o.drawImage(img, 0, 0, res, res);
      const data = o.getImageData(0, 0, res, res).data;
      const pts: number[] = [];
      for (let y = 0; y < res; y++) {
        for (let x = 0; x < res; x++) {
          if (data[(y * res + x) * 4 + 3] > 110) pts.push(x, y);
        }
      }
      const weak = (navigator.hardwareConcurrency || 8) <= 4;
      const budget = Math.min(pts.length / 2, W < 600 ? 5200 : weak ? 5000 : 8000);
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
      const ox = (W - side) / 2;
      const oy = (H - side) / 2;
      for (let i = 0; i < n; i++) {
        const k = Math.floor(i * step) * 2;
        const jx = (Math.random() - 0.5) * (side / res) * 1.1;
        const jy = (Math.random() - 0.5) * (side / res) * 1.1;
        tx[i] = ox + (pts[k] / res) * side + jx;
        ty[i] = oy + (pts[k + 1] / res) * side + jy;
        // Start on a wide vortex ring around the centre.
        const a = Math.random() * Math.PI * 2;
        const rad = side * (0.7 + Math.random() * 0.9);
        px[i] = reduce ? tx[i] : W / 2 + Math.cos(a) * rad;
        py[i] = reduce ? ty[i] : H / 2 + Math.sin(a) * rad;
        vx[i] = 0;
        vy[i] = 0;
        sz[i] = 0.9 + Math.random() * 1.3;
        // Diagonal gradient across the mark: cream top-start → plum bottom-end.
        hue[i] = Math.min(1, Math.max(0, ((pts[k] * 0.4 + pts[k + 1]) / (1.4 * res)) * 1.15 + (Math.random() - 0.5) * 0.35));
        seed[i] = Math.random() * 1000;
      }
    };

    const css = () => {
      const s = getComputedStyle(canvas);
      return {
        cream: s.getPropertyValue("--lp-a").trim() || "244,231,216",
        plum: s.getPropertyValue("--lp-b").trim() || "183,148,212",
        glint: s.getPropertyValue("--lp-c").trim() || "212,192,166",
      };
    };
    let colors = css();

    let lastDraw = 0;
    let lastMove = 0;
    let lastScatter = -1;
    // Phones: a closed-form path (no springs), so it plays identically at 60 or
    // 120 Hz and never stutters. The dust then hands over to the crisp mark.
    const phone = !reduce && window.matchMedia("(max-width: 899px)").matches;
    const drawPhone = (now: number) => {
      const t = (now - t0) / 1000;
      const sc = scatter.current;
      const cx = W / 2;
      const cy = H / 2;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      // visible while gathering, gone once the mark is solid, back as dust on scroll
      const fade = t < 1.45 ? Math.min(1, t / 0.35) : Math.max(0, 1 - (t - 1.45) / 0.5);
      const dust = sc > 0.01 ? Math.min(1, sc * 5) * Math.max(0, 1 - sc * 1.5) : 0;
      const alpha = Math.max(fade, dust);
      if (alpha > 0) {
        ctx.globalCompositeOperation = "lighter";
        const cols = [colors.cream, colors.glint, colors.plum];
        for (let c = 0; c < 3; c++) {
          ctx.fillStyle = `rgba(${cols[c]},${(0.8 * alpha).toFixed(3)})`;
          ctx.beginPath();
          for (let i = 0; i < n; i++) {
            const h = hue[i];
            if ((h < 0.5 ? 0 : h < 0.62 ? 1 : 2) !== c) continue;
            const r01 = (seed[i] % 100) / 100;
            const k = Math.min(1, Math.max(0, (t - r01 * 0.45) / 1.15));
            const e = 1 - Math.pow(1 - k, 4);
            const dx = tx[i] - cx;
            const dy = ty[i] - cy;
            // unwinding spiral: the radius closes while the angle catches up
            const swirl = (1 - e) * (1.6 + r01 * 1.1);
            const grow = 1 + (1 - e) * (1.1 + r01 * 1.6);
            const cs = Math.cos(swirl);
            const sn = Math.sin(swirl);
            let x = cx + (dx * cs - dy * sn) * grow;
            let y = cy + (dx * sn + dy * cs) * grow;
            if (sc > 0) {
              x += Math.sin(seed[i] + sc * 3) * sc * 90 + dx * sc * 0.9;
              y += dy * sc * 0.6 - sc * (70 + r01 * 220);
            }
            const s = (0.8 + r01 * 0.9) * (1 - sc * 0.4);
            ctx.rect(x - s / 2, y - s / 2, s, s);
          }
          ctx.fill();
        }
        ctx.globalCompositeOperation = "source-over";
      }
      // Nothing moves once the mark is solid: stop until the scroll wakes it.
      const moving = t < 2.05 || sc !== lastScatter;
      lastScatter = sc;
      raf = visible && moving ? requestAnimationFrame(draw) : 0;
    };
    const draw = (now: number) => {
      if (phone) {
        drawPhone(now);
        return;
      }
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
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      const assemble = reduce ? 1 : Math.min(1, t / 2.6);
      const ease = 1 - Math.pow(1 - assemble, 3);
      const sc = scatter.current;
      ctx.globalCompositeOperation = "lighter";
      const cx = W / 2;
      const cy = H / 2;

      if (bucket.length !== 12 || bucket[0].length < n * 3) {
        bucket = Array.from({ length: 12 }, () => new Float32Array(n * 3));
      }
      for (let i = 0; i < n; i++) {
        // Target with breathing shimmer and scroll scatter.
        let gx = tx[i] + Math.sin(t * 1.3 + seed[i]) * 0.35;
        let gy = ty[i] + Math.cos(t * 1.1 + seed[i]) * 0.35;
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

        // Batch into 3 colours × 4 brightness levels: one fill per bucket.
        const speed = Math.min(1, Math.abs(vx[i]) + Math.abs(vy[i]));
        const h = hue[i];
        const ci = h < 0.5 ? 0 : h < 0.62 ? 1 : 2;
        const level = Math.min(3, Math.floor(speed * 6 + (seed[i] % 2)));
        const b = ci * 4 + level;
        const s = sz[i] * (1 + speed * 0.8);
        const o = bucketLen[b] * 3;
        bucket[b][o] = px[i] - s / 2;
        bucket[b][o + 1] = py[i] - s / 2;
        bucket[b][o + 2] = s;
        bucketLen[b]++;
      }
      const base = (0.5 + 0.45 * ease) * (1 - sc * 0.85);
      const cols = [colors.cream, colors.glint, colors.plum];
      for (let b = 0; b < 12; b++) {
        const len = bucketLen[b];
        if (!len) continue;
        const alpha = Math.min(1, base * (0.75 + (b % 4) * 0.12) + (b % 4) * 0.05);
        ctx.fillStyle = `rgba(${cols[Math.floor(b / 4)]},${alpha.toFixed(3)})`;
        ctx.beginPath();
        const arr = bucket[b];
        for (let k = 0; k < len; k++) ctx.rect(arr[k * 3], arr[k * 3 + 1], arr[k * 3 + 2], arr[k * 3 + 2]);
        ctx.fill();
        bucketLen[b] = 0;
      }
      ctx.globalCompositeOperation = "source-over";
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
      if (phone && !raf && visible) raf = requestAnimationFrame(draw);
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
