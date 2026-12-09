/**
 * Coupon art palette: hex mirrors of styles/tokens.css (ink / sand / plum + the
 * amber accent). SVG exported to PNG cannot read CSS variables, so the values are
 * mirrored here, like lib/lab/oud-art/palette.ts. Never add a colour that is not
 * in tokens.css.
 */
export const P = {
  ink950: "#08060a",
  ink900: "#100c14",
  ink800: "#18131f",
  ink700: "#241c2e",
  ink600: "#3a3048",
  ink400: "#7a6e88",
  plum900: "#1f0a32",
  plum800: "#2a0d44",
  plum700: "#32104f",
  plum600: "#46206a",
  plum500: "#6b3d9a",
  plum400: "#8f63b8",
  plum300: "#b794d4",
  plum200: "#d4c2e8",
  plum100: "#ebe3f4",
  sand50: "#fffcf8",
  sand100: "#f8f4ee",
  sand200: "#f4e7d8",
  sand300: "#e8dccb",
  sand400: "#d4c0a6",
  sand500: "#b89c7a",
  amber: "#c4a574",
} as const;

export type ThemeColors = {
  bgA: string;
  bgB: string;
  card: string;
  cardEdge: string;
  ink: string;
  soft: string;
  accent: string;
  gold: string;
  pattern: string;
  /** foil gradient: edge, light, mid */
  foil: [string, string, string];
};

export const THEMES: Record<"night" | "ivory" | "plum", ThemeColors> = {
  night: {
    bgA: P.ink950,
    bgB: P.plum900,
    card: P.ink900,
    cardEdge: P.ink700,
    ink: P.sand50,
    soft: P.plum200,
    accent: P.plum300,
    gold: P.amber,
    pattern: P.plum500,
    foil: [P.amber, P.sand200, P.amber],
  },
  ivory: {
    bgA: P.sand100,
    bgB: P.sand200,
    card: P.sand50,
    cardEdge: P.sand300,
    ink: P.ink900,
    soft: P.ink600,
    accent: P.plum600,
    gold: P.sand500,
    pattern: P.sand400,
    foil: [P.plum700, P.plum400, P.plum600],
  },
  plum: {
    bgA: P.plum800,
    bgB: P.plum500,
    card: P.plum900,
    cardEdge: P.plum700,
    ink: P.sand50,
    soft: P.plum100,
    accent: P.plum200,
    gold: P.amber,
    pattern: P.plum400,
    foil: [P.amber, P.sand200, P.amber],
  },
};

/** Rarity colours for the chests (study §8): sand · light plum · deep plum glow · amber. */
export const RARITY = {
  common: { main: P.sand300, deep: P.sand500, glow: P.sand200 },
  rare: { main: P.plum300, deep: P.plum500, glow: P.plum200 },
  epic: { main: P.plum400, deep: P.plum700, glow: P.plum300 },
  legendary: { main: P.amber, deep: P.sand500, glow: P.sand200 },
} as const;
