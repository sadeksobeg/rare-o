/** The house rosette as cut-out paths (viewBox -100..100). Shared by the rose chapter and the oud's face. */
/** `c` is the cut's own centre: it opens from there. */
export type Hole = { d: string; ring: number; c: readonly [number, number] };

const P = (x: number, y: number) => `${x.toFixed(2)},${y.toFixed(2)}`;
export const polar = (r: number, a: number) => [r * Math.cos(a - Math.PI / 2), r * Math.sin(a - Math.PI / 2)] as const;

/** Lens/teardrop between radii r1→r2 at angle a, with half-width bulge. */
function lens(a: number, r1: number, r2: number, bulge: number) {
  const [x1, y1] = polar(r1, a);
  const [x2, y2] = polar(r2, a);
  const mid = (r1 + r2) / 2;
  const da = bulge / mid;
  const [lx, ly] = polar(mid, a - da);
  const [rx, ry] = polar(mid, a + da);
  return `M${P(x1, y1)}Q${P(lx * 1.04, ly * 1.04)} ${P(x2, y2)}Q${P(rx * 1.04, ry * 1.04)} ${P(x1, y1)}Z`;
}

/** Arc band slot between radii at angles a0→a1. */
function slot(r1: number, r2: number, a0: number, a1: number) {
  const [ax, ay] = polar(r2, a0);
  const [bx, by] = polar(r2, a1);
  const [cx, cy] = polar(r1, a1);
  const [dx, dy] = polar(r1, a0);
  return `M${P(ax, ay)}A${r2},${r2} 0 0 1 ${P(bx, by)}L${P(cx, cy)}A${r1},${r1} 0 0 0 ${P(dx, dy)}Z`;
}

function kite(a: number, r1: number, r2: number, w: number) {
  const [x1, y1] = polar(r1, a);
  const [x2, y2] = polar(r2, a);
  const rm = r1 + (r2 - r1) * 0.62;
  const [lx, ly] = polar(rm, a - w / rm);
  const [rx, ry] = polar(rm, a + w / rm);
  return `M${P(x1, y1)}L${P(lx, ly)}L${P(x2, y2)}L${P(rx, ry)}Z`;
}

function circle(cx: number, cy: number, r: number) {
  return `M${P(cx - r, cy)}a${r},${r} 0 1 0 ${r * 2},0a${r},${r} 0 1 0 ${-r * 2},0Z`;
}

export function buildHoles(): Hole[] {
  const h: Hole[] = [];
  const TAU = Math.PI * 2;
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * TAU;
    h.push({ d: slot(84.5, 90, a + 0.035, a + TAU / 36 - 0.035), ring: 0, c: polar(87, a + TAU / 72) });
  }
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU;
    h.push({ d: lens(a, 57, 81, 7.5), ring: 1, c: polar(69, a) });
    const [ex, ey] = polar(78, a + TAU / 24);
    h.push({ d: circle(ex, ey, 2.6), ring: 1, c: [ex, ey] });
    h.push({ d: kite(a + TAU / 24, 59, 71, 3.2), ring: 1, c: polar(65, a + TAU / 24) });
  }
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU + TAU / 24;
    h.push({ d: kite(a, 35, 52, 6), ring: 2, c: polar(44, a) });
    h.push({ d: lens(a + TAU / 24, 40, 50, 2.6), ring: 2, c: polar(45, a + TAU / 24) });
  }
  for (let i = 0; i < 8; i++) {
    h.push({ d: lens((i / 8) * TAU, 9, 29, 6.2), ring: 3, c: polar(19, (i / 8) * TAU) });
  }
  h.push({ d: circle(0, 0, 5.5), ring: 3, c: [0, 0] });
  return h;
}
