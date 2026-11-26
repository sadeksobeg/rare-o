/**
 * The shape of an oud from its measures. Pure maths, millimetres.
 *
 * The soundboard is drawn the way luthiers lay it out: a near-semicircle below
 * the widest line, and one tangent arc on each side from there up to the neck.
 * The bowl's depth follows the width, the bridge stands where the string length
 * puts it. Origin: the neck joint; y grows toward the tail.
 */
import { parseOudSpecs } from "@/lib/catalog/oud-specs";

export type OudWood = "rosewood" | "walnut" | "mahogany" | "ebony" | "maple" | "spruce" | "cedar";

export type OudParams = {
  /** face width, bowl depth, face length, neck length, vibrating string length */
  W: number;
  D: number;
  L: number;
  N: number;
  S: number;
  /** Which of them were given (the rest are the common Arabic size). */
  given: ("W" | "D" | "L" | "N" | "S")[];
  wood: { back: OudWood; face: OudWood; pegs: OudWood; fingerboard: OudWood; bridge: OudWood };
  /** 0 matte … 1 mirror */
  gloss: number;
  /** the piece's own soundboard, read from its photograph */
  face?: { profile: number[]; texture: string; board?: string };
};

/** A common Arabic oud, for what was not given and for the comparison outline. */
export const COMMON_OUD = { W: 365, D: 185, L: 490, N: 195, S: 610 } as const;

const RANGE = { W: [240, 520], D: [110, 290], L: [340, 680], N: [130, 300], S: [450, 800] } as const;

/** A number typed in centimetres is read as centimetres; an impossible one is not used for the drawing. */
function measure(k: keyof typeof RANGE, v: number | undefined): number | null {
  if (v == null || !Number.isFinite(v) || v <= 0) return null;
  const [lo, hi] = RANGE[k];
  const mm = v < lo / 4 ? v * 10 : v;
  return mm >= lo && mm <= hi ? mm : null;
}

const WOODS: [RegExp, OudWood][] = [
  [/أبنوس|ابنوس|ebony/i, "ebony"],
  [/ورد|روز|سيسم|سيسام|بليساندر|rosewood|palisander|sheesham|cocobolo|wenge|زيتون/i, "rosewood"],
  [/ماهوغ|ماهوج|موغ|mahogany|sapele|سابيلي/i, "mahogany"],
  [/قيقب|maple|زان|beech|ليمون|lemon/i, "maple"],
  [/شوح|سبروس|صنوبر|spruce|pine|fir/i, "spruce"],
  [/أرز|ارز|سيدار|cedar/i, "cedar"],
  [/جوز|walnut|توت|mulberry|مشمش|apricot|كرز|cherry/i, "walnut"],
];
export function woodFromText(text: string | undefined, fallback: OudWood): OudWood {
  return WOODS.find(([re]) => re.test(text ?? ""))?.[1] ?? fallback;
}

export function oudParams(specsRaw: unknown): OudParams {
  const specs = parseOudSpecs(specsRaw);
  const m = specs?.measures ?? {};
  const given: OudParams["given"] = [];
  const pick = (k: keyof typeof RANGE, v: number | undefined) => {
    const mm = measure(k, v);
    if (mm == null) return null;
    given.push(k);
    return mm;
  };
  let W = pick("W", m.faceWidthMm);
  let L = pick("L", m.faceLengthMm);
  // One of the two alone sets the scale of the other.
  if (W == null && L != null) W = (L * COMMON_OUD.W) / COMMON_OUD.L;
  if (L == null && W != null) L = (W * COMMON_OUD.L) / COMMON_OUD.W;
  W ??= COMMON_OUD.W;
  L ??= COMMON_OUD.L;
  const D = pick("D", m.faceDepthMm) ?? (W * COMMON_OUD.D) / COMMON_OUD.W;
  const N = pick("N", m.neckLengthMm) ?? COMMON_OUD.N;
  const S = pick("S", m.stringLengthMm) ?? N + L * 0.83;
  const t = (k: "back" | "face" | "pegs" | "fingerboard" | "bridge") => {
    const v = specs?.wood?.[k];
    return v ? `${v.ar} ${v.en}` : undefined;
  };
  const finish = specs?.finish ? `${specs.finish.ar} ${specs.finish.en}` : "";
  return {
    W,
    D,
    L,
    N,
    S,
    given,
    wood: {
      back: woodFromText(t("back"), "walnut"),
      face: woodFromText(t("face"), "spruce"),
      pegs: woodFromText(t("pegs"), "ebony"),
      fingerboard: woodFromText(t("fingerboard"), "ebony"),
      bridge: woodFromText(t("bridge"), "rosewood"),
    },
    ...(specs?.face ? { face: { profile: specs.face.profile, texture: specs.face.texture, board: specs.face.board } } : {}),
    gloss: /مطف|مات|زيت|شمع|matte|satin|oil|wax/i.test(finish) ? 0.2 : /لامع|لكر|gloss|lacquer|poly/i.test(finish) ? 1 : 0.7,
  };
}

export const NECK_HALF = { joint: 28, nut: 18.5 };
/** Half the soundboard's width where it meets the neck (a little wider than the neck). */
export const FACE_JOINT_HALF = 31;

/**
 * Proportions of the Arabic oud, from published luthiers' measures and
 * photographs measured flat (docs/storefront/OUD-ANATOMY-SPEC.md).
 * Distances along the face are fractions of its length from the neck joint;
 * across it, fractions of its width.
 */
export const OUD_LAYOUT = {
  /** the widest line sits low: two thirds of the way down */
  widest: 0.66,
  rose: { y: 0.34, r: 0.12, ring: 0.155 },
  small: { y: 0.51, x: 0.235, r: 0.055, ring: 0.078 },
  guard: { top: 0.45, bottom: 0.7, half: 0.25 },
  bridge: { half: 0.15, wings: 0.235 },
  /** how far the fingerboard's heart runs onto the face */
  heart: 0.075,
  ribs: 21,
} as const;

/** Distance from the widest line to the tail. */
export function tailDepth(p: { W: number; L: number; face?: { profile: number[] } }): number {
  const pr = p.face?.profile;
  if (pr) return p.L * (1 - pr.indexOf(Math.max(...pr)) / (pr.length - 1));
  return p.L * (1 - OUD_LAYOUT.widest);
}

/**
 * Half the face width at `y` below the neck joint. Not an egg: from the joint
 * the shoulders open almost straight, round off only near the widest line,
 * and the base below it is broad and full.
 */
export function halfWidth(p: { W: number; L: number; face?: { profile: number[] } }, y: number): number {
  const half = p.W / 2;
  const pr = p.face?.profile;
  if (pr) {
    // the outline as photographed, at the entered size
    const f = Math.min(1, Math.max(0, y / p.L)) * (pr.length - 1);
    const i = Math.min(pr.length - 2, Math.floor(f));
    return Math.max(y <= 0 ? FACE_JOINT_HALF : 0, half * (pr[i]! + (pr[i + 1]! - pr[i]!) * (f - i)));
  }
  const top = p.L * OUD_LAYOUT.widest;
  if (y <= 0) return FACE_JOINT_HALF;
  if (y < top) {
    const u = y / top;
    // leaves the joint at an angle, not as a flare
    const g = 1 - Math.pow(1 - u, 1.9);
    return FACE_JOINT_HALF + (half - FACE_JOINT_HALF) * g;
  }
  const u = Math.min(1, (y - top) / (p.L - top));
  // a slightly squared semi-ellipse: fuller than a circle toward the tail
  return half * Math.pow(Math.max(0, 1 - Math.pow(u, 2.3)), 1 / 2.3);
}

/** Bowl depth behind the face at `y`. */
export function bowlDepth(p: { W: number; L: number; D: number; face?: { profile: number[] } }, y: number): number {
  return (halfWidth(p, y) / (p.W / 2)) * p.D;
}

/** Where the bridge stands below the neck joint (kept on the soundboard, 70–110 mm from the tail). */
export function bridgeY(p: { L: number; N: number; S: number }): number {
  return Math.min(p.L - 70, Math.max(p.L - 130, p.S - p.N));
}

/** Sound holes: the great rose and the two small ones. */
export function soundHoles(p: { W: number; L: number }) {
  const { rose, small } = OUD_LAYOUT;
  return {
    main: { y: p.L * rose.y, r: p.W * rose.r, ring: p.W * rose.ring },
    small: { y: p.L * small.y, x: p.W * small.x, r: p.W * small.r, ring: p.W * small.ring },
  };
}

/** The pick guard between the small roses: a broad shape with four lobes, as on Arabic ouds. */
export function guardPath(p: { W: number; L: number }): string {
  const { top, bottom, half } = OUD_LAYOUT.guard;
  const t = p.L * top;
  const b = p.L * bottom;
  const h = b - t;
  const w = p.W * half;
  const f = (n: number) => n.toFixed(1);
  // centred on x = 0, y grows toward the tail. Narrow between the small
  // roses, it opens only below them, so it never runs over their rings.
  const P = (x: number, y: number) => `${f(x * w)} ${f(t + y * h)}`;
  const right = [
    `C${P(0.12, 0.1)} ${P(0.26, -0.02)} ${P(0.48, 0.05)}`,
    `C${P(0.58, 0.09)} ${P(0.48, 0.36)} ${P(0.56, 0.5)}`,
    `C${P(0.7, 0.62)} ${P(1.02, 0.64)} ${P(1, 0.82)}`,
    `C${P(0.98, 1.0)} ${P(0.7, 1.01)} ${P(0.46, 0.97)}`,
    `C${P(0.22, 0.93)} ${P(0.1, 0.8)} ${P(0, 0.88)}`,
  ];
  const left = [
    `C${P(-0.1, 0.8)} ${P(-0.22, 0.93)} ${P(-0.46, 0.97)}`,
    `C${P(-0.7, 1.01)} ${P(-0.98, 1.0)} ${P(-1, 0.82)}`,
    `C${P(-1.02, 0.64)} ${P(-0.7, 0.62)} ${P(-0.56, 0.5)}`,
    `C${P(-0.48, 0.36)} ${P(-0.58, 0.09)} ${P(-0.48, 0.05)}`,
    `C${P(-0.26, -0.02)} ${P(-0.12, 0.1)} ${P(0, 0.06)}`,
  ];
  void b;
  return [`M${P(0, 0.06)}`, ...right, ...left, "Z"].join("");
}

/**
 * The bridge seen from above, in millimetres round its centre (y toward the
 * neck): a bar the strings tie to, ending in a curled moustache each side.
 */
export function bridgeOutline(W: number): [number, number][] {
  const a = W * OUD_LAYOUT.bridge.half;
  const e = W * OUD_LAYOUT.bridge.wings;
  type P = [number, number];
  const bez = (p0: P, c1: P, c2: P, p1: P, out: P[]) => {
    for (let i = 1; i <= 10; i++) {
      const t = i / 10;
      const u = 1 - t;
      out.push([
        u * u * u * p0[0] + 3 * u * u * t * c1[0] + 3 * u * t * t * c2[0] + t * t * t * p1[0],
        u * u * u * p0[1] + 3 * u * u * t * c1[1] + 3 * u * t * t * c2[1] + t * t * t * p1[1],
      ]);
    }
  };
  const right: P[] = [[a, 11], [a + 4, 2]];
  bez([a + 4, 2], [a + 22, -1], [e - 16, 2], [e, -10], right);
  bez([e, -10], [e + 5, -15], [e - 1, -22], [e - 10, -18], right);
  bez([e - 10, -18], [e - 22, -10], [a + 14, -14], [a + 2, -13], right);
  const left = right.map(([x, y]) => [-x, y] as P).reverse();
  return [...right, ...left];
}

/** The face as an SVG path, centred on x = 0. */
export function facePath(p: { W: number; L: number }, steps = 72): string {
  const right: string[] = [];
  const left: string[] = [];
  for (let i = 0; i <= steps; i++) {
    // denser toward the tail, where the curve turns fastest
    const y = p.L * (1 - Math.pow(1 - i / steps, 1.6));
    const w = halfWidth(p, y);
    right.push(`${w.toFixed(1)} ${y.toFixed(1)}`);
    left.unshift(`${(-w).toFixed(1)} ${y.toFixed(1)}`);
  }
  return `M${right.join("L")}L${left.join("L")}Z`;
}
