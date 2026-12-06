import type { CSSProperties } from "react";

/** Clamp a focal axis to the usable 0–100 range. */
export function clampFocal(n: number): number {
  if (!Number.isFinite(n)) return 50;
  return Math.min(100, Math.max(0, Math.round(n * 10) / 10));
}

export function objectPositionStyle(
  focalX = 50,
  focalY = 50
): CSSProperties {
  return { objectPosition: `${clampFocal(focalX)}% ${clampFocal(focalY)}%` };
}
