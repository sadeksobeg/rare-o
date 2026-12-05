/**
 * Lab palette — hex mirrors of styles/tokens.css plum/ink only.
 * Do not invent colors; do not edit the token source from here.
 */
export const LAB_PALETTE = {
  plum900: "#1f0a32",
  plum800: "#2a0d44",
  plum700: "#32104f",
  plum600: "#46206a",
  plum500: "#6b3d9a",
  plum400: "#8f63b8",
  plum300: "#b794d4",
  plum200: "#d4c2e8",
  ink950: "#08060a",
  ink900: "#100c14",
  sand200: "#f4e7d8",
  sand50: "#fffcf8",
} as const;

export type LabPaletteKey = keyof typeof LAB_PALETTE;
