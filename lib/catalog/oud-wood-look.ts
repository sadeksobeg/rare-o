/**
 * Curated wood families + shade steps for the 3D anatomy model.
 * Storefront spec text stays free-form; this only paints the teardown.
 */
export type OudWood =
  | "rosewood"
  | "walnut"
  | "mahogany"
  | "ebony"
  | "maple"
  | "spruce"
  | "cedar";

export const OUD_WOOD_IDS: readonly OudWood[] = [
  "spruce",
  "maple",
  "cedar",
  "walnut",
  "mahogany",
  "rosewood",
  "ebony",
] as const;

/** Texture file stem under /story/wood/{file}-1k.webp + material tint. */
export const OUD_WOOD_LOOK: Record<
  OudWood,
  { file: string; tint: number; hex: string; labelAr: string; labelEn: string }
> = {
  spruce: {
    file: "maple",
    tint: 0xf0cf98,
    hex: "#e2bf88",
    labelAr: "شوح / سبروس",
    labelEn: "Spruce",
  },
  maple: {
    file: "maple",
    tint: 0xe6c79a,
    hex: "#dcbb8a",
    labelAr: "قيقب",
    labelEn: "Maple",
  },
  cedar: {
    file: "maple",
    tint: 0xc98f5c,
    hex: "#b9804f",
    labelAr: "أرز",
    labelEn: "Cedar",
  },
  walnut: {
    file: "walnut",
    tint: 0x9a7350,
    hex: "#6f4e34",
    labelAr: "جوز",
    labelEn: "Walnut",
  },
  mahogany: {
    file: "mahogany",
    tint: 0xb8724c,
    hex: "#8a4c30",
    labelAr: "ماهوغاني",
    labelEn: "Mahogany",
  },
  rosewood: {
    file: "rosewood",
    tint: 0xbd765a,
    hex: "#7a3f2a",
    labelAr: "خشب الورد",
    labelEn: "Rosewood",
  },
  ebony: {
    file: "ebony",
    tint: 0x4b403c,
    hex: "#1d1714",
    labelAr: "أبنوس",
    labelEn: "Ebony",
  },
};

export type OudWoodShade = "pale" | "light" | "natural" | "deep" | "dark";

export const OUD_WOOD_SHADES: readonly {
  id: OudWoodShade;
  /** Multiplier on the family tint — kept narrow so grain stays readable. */
  factor: number;
  labelAr: string;
  labelEn: string;
}[] = [
  { id: "pale", factor: 0.78, labelAr: "فاتح جداً", labelEn: "Very light" },
  { id: "light", factor: 0.9, labelAr: "فاتح", labelEn: "Light" },
  { id: "natural", factor: 1, labelAr: "طبيعي", labelEn: "Natural" },
  { id: "deep", factor: 1.12, labelAr: "غامق", labelEn: "Deep" },
  { id: "dark", factor: 1.26, labelAr: "غامق جداً", labelEn: "Very dark" },
] as const;

export const DEFAULT_WOOD_SHADE: OudWoodShade = "natural";

export function isOudWood(v: unknown): v is OudWood {
  return typeof v === "string" && (OUD_WOOD_IDS as readonly string[]).includes(v);
}

export function isOudWoodShade(v: unknown): v is OudWoodShade {
  return typeof v === "string" && OUD_WOOD_SHADES.some((s) => s.id === v);
}

export function woodShadeFactor(shade: OudWoodShade | undefined): number {
  return OUD_WOOD_SHADES.find((s) => s.id === (shade ?? DEFAULT_WOOD_SHADE))?.factor ?? 1;
}

/** Mix hex toward white (f < 1) or black (f > 1) for swatch previews. */
export function shadeHex(hex: string, factor: number): string {
  const n = hex.replace("#", "");
  if (n.length !== 6) return hex;
  const ch = (i: number) => {
    let c = parseInt(n.slice(i, i + 2), 16);
    if (!Number.isFinite(c)) return 0;
    if (factor < 1) c = Math.round(c + (255 - c) * (1 - factor));
    else c = Math.round(c / factor);
    return Math.min(255, Math.max(0, c));
  };
  const h = (v: number) => v.toString(16).padStart(2, "0");
  return `#${h(ch(0))}${h(ch(2))}${h(ch(4))}`;
}
