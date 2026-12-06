import type { CSSProperties } from "react";

/** Clamp a focal axis to the usable 0–100 range. */
export function clampFocal(n: number): number {
  if (!Number.isFinite(n)) return 50;
  return Math.min(100, Math.max(0, Math.round(n * 10) / 10));
}

/** Brand-stage zoom as percent of natural contain (40–200). */
export const DEFAULT_STAGE_SCALE = 100;
export const STAGE_SCALE_MIN = 40;
export const STAGE_SCALE_MAX = 200;

export function clampStageScale(n: number): number {
  if (!Number.isFinite(n)) return DEFAULT_STAGE_SCALE;
  return Math.min(
    STAGE_SCALE_MAX,
    Math.max(STAGE_SCALE_MIN, Math.round(n))
  );
}

export function objectPositionStyle(
  focalX = 50,
  focalY = 50
): CSSProperties {
  return { objectPosition: `${clampFocal(focalX)}% ${clampFocal(focalY)}%` };
}

/**
 * Frame a cut-out on the fixed 4:5 plate: pan via translate, zoom via scale.
 * CSS vars let hover zoom multiply without fighting the framing transform.
 */
export function stageFrameStyle(
  focalX = 50,
  focalY = 50,
  stageScale = DEFAULT_STAGE_SCALE
): CSSProperties {
  const x = clampFocal(focalX);
  const y = clampFocal(focalY);
  const s = clampStageScale(stageScale) / 100;
  return {
    objectPosition: "center",
    ["--stage-x" as string]: `${x - 50}%`,
    ["--stage-y" as string]: `${y - 50}%`,
    ["--stage-s" as string]: String(s),
  };
}
