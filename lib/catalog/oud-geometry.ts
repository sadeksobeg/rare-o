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
    gloss: /مطف|مات|زيت|شمع|matte|satin|oil|wax/i.test(finish) ? 0.2 : /لامع|لكر|gloss|lacquer|poly/i.test(finish) ? 1 : 0.7,
  };
}

export const NECK_HALF = { joint: 28, nut: 18.5 };

/** Distance from the widest line to the tail: a full round bottom, never more than 44% of the face. */
export function tailDepth(p: { W: number; L: number }): number {
  return Math.min(p.W / 2, p.L * 0.44);
}

/** Half the face width at `y` below the neck joint. */
export function halfWidth(p: { W: number; L: number }, y: number): number {
  const half = p.W / 2;
  const b = tailDepth(p);
  const h = p.L - b;
  if (y >= h) {
    const u = Math.min(1, (y - h) / b);
    return half * Math.sqrt(Math.max(0, 1 - u * u));
  }
  // Circle tangent to the widest line, through the neck joint.
  const d = half - NECK_HALF.joint;
  const R = (d * d + h * h) / (2 * d);
  const t = h - Math.max(0, y);
  return Math.max(0, half - R + Math.sqrt(Math.max(0, R * R - t * t)));
}

/** Bowl depth behind the face at `y`. */
export function bowlDepth(p: { W: number; L: number; D: number }, y: number): number {
  return (halfWidth(p, y) / (p.W / 2)) * p.D;
}

/** Where the bridge stands below the neck joint (kept on the soundboard). */
export function bridgeY(p: { L: number; N: number; S: number }): number {
  return Math.min(p.L * 0.9, Math.max(p.L * 0.68, p.S - p.N));
}

/** Sound holes: the great rose and the two small ones. */
export function soundHoles(p: { W: number; L: number }) {
  return {
    main: { y: p.L * 0.42, r: p.W * 0.152 },
    small: { y: p.L * 0.615, x: p.W * 0.272, r: p.W * 0.066 },
  };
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
