import type { CSSProperties } from "react";

import { clampFocal } from "@/lib/catalog/image-focal";

export type DepthEllipse = {
  focalX: number;
  focalY: number;
  focusRx: number;
  focusRy: number;
  focusRot: number;
  feather: number;
};

export const DEFAULT_DEPTH_ELLIPSE: DepthEllipse = {
  focalX: 50,
  focalY: 48,
  focusRx: 42,
  focusRy: 55,
  focusRot: 0,
  feather: 18,
};

export function clampRx(n: number): number {
  if (!Number.isFinite(n)) return DEFAULT_DEPTH_ELLIPSE.focusRx;
  return Math.min(70, Math.max(12, Math.round(n * 10) / 10));
}

export function clampRy(n: number): number {
  if (!Number.isFinite(n)) return DEFAULT_DEPTH_ELLIPSE.focusRy;
  return Math.min(80, Math.max(15, Math.round(n * 10) / 10));
}

export function clampRot(n: number): number {
  if (!Number.isFinite(n)) return 0;
  // Keep a readable range for admin; wrap gently.
  let r = n % 180;
  if (r > 90) r -= 180;
  if (r < -90) r += 180;
  return Math.round(r * 10) / 10;
}

export function clampFeather(n: number): number {
  if (!Number.isFinite(n)) return DEFAULT_DEPTH_ELLIPSE.feather;
  return Math.min(40, Math.max(4, Math.round(n * 10) / 10));
}

export function normalizeDepthEllipse(input: Partial<DepthEllipse>): DepthEllipse {
  return {
    focalX: clampFocal(input.focalX ?? DEFAULT_DEPTH_ELLIPSE.focalX),
    focalY: clampFocal(input.focalY ?? DEFAULT_DEPTH_ELLIPSE.focalY),
    focusRx: clampRx(input.focusRx ?? DEFAULT_DEPTH_ELLIPSE.focusRx),
    focusRy: clampRy(input.focusRy ?? DEFAULT_DEPTH_ELLIPSE.focusRy),
    focusRot: clampRot(input.focusRot ?? DEFAULT_DEPTH_ELLIPSE.focusRot),
    feather: clampFeather(input.feather ?? DEFAULT_DEPTH_ELLIPSE.feather),
  };
}

/**
 * Soft elliptical CSS mask. Hard core then feather to transparent.
 * Percentages are relative to the masked element's box.
 */
export function depthEllipseMaskStyle(e: DepthEllipse): CSSProperties {
  const el = normalizeDepthEllipse(e);
  const solid = Math.max(28, Math.min(82, 100 - el.feather * 1.6));
  const gradient = `radial-gradient(ellipse ${el.focusRx}% ${el.focusRy}% at ${el.focalX}% ${el.focalY}%, #000 0%, #000 ${solid}%, transparent 100%)`;
  return {
    WebkitMaskImage: gradient,
    maskImage: gradient,
    WebkitMaskRepeat: "no-repeat",
    maskRepeat: "no-repeat",
    WebkitMaskSize: "100% 100%",
    maskSize: "100% 100%",
  };
}

export function isDepthFieldPresentation(v: string | null | undefined): boolean {
  return (v ?? "").trim() === "depth_field";
}

/** Ink + plum brand plate for cut-out / transparent product photos. */
export function isBrandStagePresentation(v: string | null | undefined): boolean {
  return (v ?? "").trim() === "brand_stage";
}
