import { buildHoles, polar } from "@/components/storefront/story/rose-geometry";

/**
 * The rose on phones: one bitmap per frame instead of masked SVG layers (which
 * mobile browsers re-raster tile by tile), and lights painted once with dither
 * so dark gradients stay smooth instead of breaking into rings.
 */
export type RoseState = {
  holes: { s: number; ring: number }[];
  engrave: number;
  inlay: number;
  glow: number;
  ember: { x: number; y: number; o: number };
};

type RGB = [number, number, number];

function token(name: string, fallback: RGB): RGB {
  const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  const m = /^#([0-9a-f]{6})$/i.exec(v);
  if (!m) return fallback;
  const n = parseInt(m[1], 16);
  return [n >> 16, (n >> 8) & 255, n & 255];
}
const css = (c: RGB, a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;

/** Radial light with per-pixel dither; `stops` = [radius 0–1, colour, alpha]. */
export function paintLight(canvas: HTMLCanvasElement, stops: [number, RGB, number][], rays = 0) {
  const n = 384;
  canvas.width = canvas.height = n;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const img = ctx.createImageData(n, n);
  const half = n / 2;
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const dx = (x + 0.5 - half) / half;
      const dy = (y + 0.5 - half) / half;
      const r = Math.sqrt(dx * dx + dy * dy);
      let k = 0;
      while (k < stops.length - 2 && r > stops[k + 1][0]) k++;
      const [r0, c0, a0] = stops[k];
      const [r1, c1, a1] = stops[k + 1];
      const u = Math.min(1, Math.max(0, (r - r0) / (r1 - r0)));
      // linear colour: easing each segment would leave a ring at every stop
      const e = u;
      let a = a0 + (a1 - a0) * u;
      a *= 1 - Math.pow(Math.min(1, r), 6);
      if (rays) {
        // broad soft beams, not hard wedges
        const t = Math.atan2(dy, dx);
        a *= 0.45 + 0.3 * Math.sin(t * rays) + 0.25 * Math.sin(t * (rays - 5) + 1.3);
        a *= Math.min(1, r * 3);
      }
      const i = (y * n + x) * 4;
      const dither = Math.random() - 0.5;
      for (let ch = 0; ch < 3; ch++) img.data[i + ch] = c0[ch] + (c1[ch] - c0[ch]) * e + dither * 2;
      img.data[i + 3] = r >= 1 ? 0 : Math.max(0, a * 255 + dither * 3);
    }
  }
  ctx.putImageData(img, 0, 0);
}

export function lightPalette() {
  return {
    white: token("--sand-50", [251, 247, 240]),
    cream: token("--sand-200", [244, 231, 216]),
    gold: token("--amber-400", [196, 165, 116]),
    violet: token("--plum-400", [150, 100, 190]),
    plum: token("--plum-500", [110, 60, 160]),
    ink: token("--ink-950", [8, 6, 10]),
  };
}

export function createRose(canvas: HTMLCanvasElement, onReady: () => void) {
  const holes = buildHoles();
  const paths = holes.map((h) => new Path2D(h.d));
  const p = lightPalette();
  const state: RoseState = {
    holes: holes.map((h) => ({ s: 0, ring: h.ring })),
    engrave: 0,
    inlay: 0,
    glow: 0.15,
    ember: { x: 0, y: 0, o: 0 },
  };
  const make = () => document.createElement("canvas");
  const board = make();
  const cut = make();
  const tint = make();
  let size = 0;
  let disposed = false;
  const wood = new Image();

  const paintBoard = () => {
    board.width = board.height = size;
    const b = board.getContext("2d");
    if (!b) return;
    b.setTransform(size / 200, 0, 0, size / 200, size / 2, size / 2);
    b.beginPath();
    b.arc(0, 0, 97, 0, Math.PI * 2);
    b.clip();
    b.fillStyle = css(p.gold);
    b.fillRect(-100, -100, 200, 200);
    if (wood.complete && wood.naturalWidth) {
      b.drawImage(wood, -100, -100, 200, 200);
      b.globalCompositeOperation = "multiply";
      b.fillStyle = css(p.gold, 0.9);
      b.fillRect(-100, -100, 200, 200);
      b.globalCompositeOperation = "source-over";
    }
    // gentle dome: lit from the upper start, falling away at the edge
    const g = b.createRadialGradient(-34, -40, 8, 0, 0, 104);
    g.addColorStop(0, css(p.white, 0.26));
    g.addColorStop(0.5, css(p.white, 0));
    g.addColorStop(1, css(p.ink, 0.3));
    b.fillStyle = g;
    b.fillRect(-100, -100, 200, 200);
  };

  const fit = () => {
    const w = canvas.clientWidth;
    if (!w) return;
    const next = Math.round(w * Math.min(2.5, window.devicePixelRatio || 1));
    if (next === size) return;
    size = next;
    for (const c of [canvas, cut, tint]) c.width = c.height = size;
    paintBoard();
    draw();
  };

  const silhouette = (color: string) => {
    const t = tint.getContext("2d");
    if (!t) return;
    t.globalCompositeOperation = "copy";
    t.drawImage(cut, 0, 0);
    t.globalCompositeOperation = "source-in";
    t.fillStyle = color;
    t.fillRect(0, 0, size, size);
  };

  function draw() {
    if (!size || disposed) return;
    const ctx = canvas.getContext("2d");
    const c = cut.getContext("2d");
    if (!ctx || !c) return;
    const u = size / 200;

    // the board with its openings
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalCompositeOperation = "copy";
    c.drawImage(board, 0, 0);
    c.globalCompositeOperation = "destination-out";
    c.fillStyle = "black";
    for (let i = 0; i < paths.length; i++) {
      const s = state.holes[i].s;
      if (s <= 0.002) continue;
      const [hx, hy] = holes[i].c;
      c.setTransform(u * s, 0, 0, u * s, size / 2 + hx * u * (1 - s), size / 2 + hy * u * (1 - s));
      c.fill(paths[i]);
    }

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, size, size);
    // light inside the bowl
    const open = Math.min(1, state.glow);
    const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, 96 * u);
    g.addColorStop(0, css(p.white, 0.25 + 0.75 * open));
    g.addColorStop(0.3, css(p.cream, 0.2 + 0.75 * open));
    g.addColorStop(0.62, css(p.gold, 0.2 + 0.7 * open));
    g.addColorStop(1, css(p.violet, 0.3 + 0.6 * open));
    ctx.fillStyle = css(p.ink);
    ctx.beginPath();
    ctx.arc(size / 2, size / 2, 96 * u, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = g;
    ctx.fill();
    // thickness of the wood, then its lit edge, then the face
    silhouette(css(p.ink, 0.85));
    ctx.drawImage(tint, 0.9 * u, 1.4 * u);
    silhouette(css(p.white, 0.7));
    ctx.drawImage(tint, -0.5 * u, -0.5 * u);
    ctx.drawImage(cut, 0, 0);

    ctx.setTransform(u, 0, 0, u, size / 2, size / 2);
    ctx.lineCap = "butt";
    if (state.engrave > 0) {
      ctx.strokeStyle = css(p.ink, 0.7);
      ctx.lineWidth = 0.5;
      [95, 93.2, 83.2, 55.5, 33.5].forEach((r, k) => {
        const q = Math.min(1, Math.max(0, state.engrave * 1.6 - k * 0.15));
        if (!q) return;
        ctx.beginPath();
        ctx.arc(0, 0, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * q);
        ctx.stroke();
      });
    }
    if (state.inlay > 0) {
      ctx.strokeStyle = css(p.ink, 0.7 * state.inlay);
      ctx.lineWidth = 1.4;
      ctx.setLineDash([1.2, 1.2]);
      ctx.beginPath();
      ctx.arc(0, 0, 94.1, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    if (state.ember.o > 0) {
      const { x, y, o } = state.ember;
      const e = ctx.createRadialGradient(x, y, 0, x, y, 9);
      e.addColorStop(0, css(p.white, o));
      e.addColorStop(0.2, css(p.cream, 0.75 * o));
      e.addColorStop(1, css(p.gold, 0));
      ctx.fillStyle = e;
      ctx.beginPath();
      ctx.arc(x, y, 9, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  wood.onload = () => {
    if (disposed) return;
    if (size) paintBoard();
    draw();
    onReady();
  };
  wood.src = "/story/wood/maple-1k.webp";
  const ro = new ResizeObserver(fit);
  ro.observe(canvas);
  fit();
  return {
    state,
    draw,
    setEmber(ring: number, a: number) {
      const [x, y] = polar(ring, a);
      state.ember.x = x;
      state.ember.y = y;
    },
    dispose() {
      disposed = true;
      ro.disconnect();
    },
  };
}
