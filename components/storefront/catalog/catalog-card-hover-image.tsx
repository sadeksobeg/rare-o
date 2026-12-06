"use client";

import { useState } from "react";
import { RoImage } from "@/components/ui/ro-image";
import { objectPositionStyle } from "@/lib/catalog/image-focal";
import { cn } from "@/lib/utils";

/**
 * Lazy second catalog image — loads only after pointerenter so grid LCP stays primary-only.
 */
export function CatalogCardHoverImage({
  path,
  alt,
  focalX = 50,
  focalY = 50,
  fit = "cover",
  className,
}: {
  path: string;
  alt: string;
  focalX?: number;
  focalY?: number;
  fit?: "cover" | "contain";
  className?: string;
}) {
  const [armed, setArmed] = useState(false);

  return (
    <div
      className={cn(
        "absolute inset-0 overflow-hidden rounded-[var(--ro-r-xs)]",
        className
      )}
      onPointerEnter={() => setArmed(true)}
      aria-hidden
    >
      {armed ? (
        <RoImage
          src={path}
          alt={alt}
          fill
          sizes="(max-width: 640px) 45vw, (max-width: 1024px) 30vw, 240px"
          quality={72}
          className={cn(
            "opacity-0 transition-opacity duration-500 group-hover:opacity-100",
            fit === "contain" ? "object-contain p-3" : "object-cover"
          )}
          style={objectPositionStyle(focalX, focalY)}
        />
      ) : null}
    </div>
  );
}
