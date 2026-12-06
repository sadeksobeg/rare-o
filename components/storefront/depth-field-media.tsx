"use client";

import type { CSSProperties } from "react";
import {
  depthEllipseMaskStyle,
  normalizeDepthEllipse,
  type DepthEllipse,
} from "@/lib/catalog/depth-field";
import { objectPositionStyle } from "@/lib/catalog/image-focal";
import { cn } from "@/lib/utils";

/**
 * Depth-of-field plate: blurred same-photo backdrop + sharp original under a soft ellipse.
 * Instrument pixels are never rewritten — only CSS presentation.
 */
export function DepthFieldMedia({
  path,
  blurPath,
  alt,
  ellipse,
  className,
  imgClassName,
  priority,
  sizes = "(max-width: 768px) 100vw, 50vw",
}: {
  path: string;
  blurPath?: string | null;
  alt: string;
  ellipse: Partial<DepthEllipse>;
  className?: string;
  imgClassName?: string;
  priority?: boolean;
  sizes?: string;
}) {
  const e = normalizeDepthEllipse(ellipse);
  const pos = objectPositionStyle(e.focalX, e.focalY);
  const mask = depthEllipseMaskStyle(e);
  const backdrop = blurPath?.trim() || path;

  const sharpWrapStyle = {
    ...mask,
    transform: `rotate(${e.focusRot}deg)`,
    transformOrigin: `${e.focalX}% ${e.focalY}%`,
  } as CSSProperties;

  const sharpImgStyle = {
    ...pos,
    transform: `rotate(${-e.focusRot}deg) scale(1.06)`,
    transformOrigin: `${e.focalX}% ${e.focalY}%`,
  } as CSSProperties;

  return (
    <div className={cn("ro-dof", className)} data-dof="">
      <div className="ro-dof__back" aria-hidden>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={backdrop}
          alt=""
          className="ro-dof__blur"
          style={pos}
          loading={priority ? "eager" : "lazy"}
          decoding="async"
          draggable={false}
        />
        <span className="ro-dof__tint" />
      </div>
      <div className="ro-dof__sharp" style={sharpWrapStyle}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={path}
          alt={alt}
          className={cn("ro-dof__fg", imgClassName)}
          style={sharpImgStyle}
          loading={priority ? "eager" : "lazy"}
          decoding="async"
          draggable={false}
          sizes={sizes}
        />
      </div>
    </div>
  );
}
