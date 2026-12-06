"use client";

import { useEffect, useState, type ReactNode } from "react";
import {
  DEFAULT_STAGE_SCALE,
  objectPositionStyle,
  stageFrameStyle,
} from "@/lib/catalog/image-focal";

/**
 * The purchase bar: in whenever the main button is out of sight, above it (a
 * phone browsing the piece) or past it; out at the footer, so the request is
 * never a scroll away.
 */
export function PieceDock({
  image,
  focalX = 50,
  focalY = 50,
  stageScale = DEFAULT_STAGE_SCALE,
  brandStage = false,
  name,
  children,
}: {
  image: string | null;
  focalX?: number;
  focalY?: number;
  stageScale?: number;
  brandStage?: boolean;
  name: string;
  children: ReactNode;
}) {
  const [on, setOn] = useState(false);
  useEffect(() => {
    const cta = document.getElementById("pdp-cta");
    const end = document.querySelector("[data-piece-end]");
    let past = false;
    let ended = false;
    const ios: IntersectionObserver[] = [];
    if (cta) {
      const io = new IntersectionObserver(([e]) => {
        past = !e!.isIntersecting;
        setOn(past && !ended);
      });
      io.observe(cta);
      ios.push(io);
    }
    if (end) {
      const io = new IntersectionObserver(([e]) => {
        ended = e!.isIntersecting || e!.boundingClientRect.top < 0;
        setOn(past && !ended);
      });
      io.observe(end);
      ios.push(io);
    }
    return () => ios.forEach((i) => i.disconnect());
  }, []);
  return (
    <div className="ro-pc-dock" data-on={on || undefined} inert={!on || undefined}>
      {image ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={image}
          alt=""
          loading="lazy"
          decoding="async"
          className={brandStage ? "ro-stage-fit" : undefined}
          style={
            brandStage
              ? stageFrameStyle(focalX, focalY, stageScale)
              : objectPositionStyle(focalX, focalY)
          }
        />
      ) : null}
      <p className="ro-pc-dock__name">{name}</p>
      {children}
    </div>
  );
}
