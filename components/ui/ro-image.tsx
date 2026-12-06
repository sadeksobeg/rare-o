"use client";

import { useState } from "react";
import Image, { type ImageProps } from "next/image";
import { cn } from "@/lib/utils";

/** Runtime uploads are volume-mounted; Next's `/_next/image` optimizer cannot read them. */
export function isRuntimeUploadSrc(src: unknown): src is string {
  return typeof src === "string" && (src.startsWith("/uploads/") || src.startsWith("blob:"));
}

/**
 * Drop-in for next/image that uses a plain `<img>` for `/uploads/…`
 * (and blob previews) so admin + storefront media actually render.
 */
export function RoImage({
  className,
  alt,
  src,
  fill,
  priority,
  width,
  height,
  sizes,
  quality,
  style,
  ...rest
}: ImageProps) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <span
        aria-hidden
        className={cn(
          fill ? "absolute inset-0 size-full" : undefined,
          "bg-ro-sunken",
          className
        )}
      />
    );
  }

  if (isRuntimeUploadSrc(src)) {
    if (fill) {
      return (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt={alt}
          className={cn("absolute inset-0 size-full", className)}
          style={style}
          loading={priority ? "eager" : "lazy"}
          decoding="async"
          onError={() => setFailed(true)}
        />
      );
    }
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={src}
        alt={alt}
        className={className}
        style={style}
        loading={priority ? "eager" : "lazy"}
        decoding="async"
        width={typeof width === "number" ? width : undefined}
        height={typeof height === "number" ? height : undefined}
        onError={() => setFailed(true)}
      />
    );
  }
  return (
    <Image
      alt={alt}
      className={className}
      src={src}
      fill={fill}
      priority={priority}
      width={width}
      height={height}
      sizes={sizes}
      quality={quality}
      style={style}
      onError={() => setFailed(true)}
      {...rest}
    />
  );
}
