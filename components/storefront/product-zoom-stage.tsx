"use client";

import { useEffect, useRef, useState } from "react";
import { RoImage } from "@/components/ui/ro-image";
import { cn } from "@/lib/utils";

/**
 * Desktop cinematic zoom: soft loupe that follows the pointer + floating
 * detail panel (Animorio / Synchronized style). Reduced-motion → click only.
 */
export function ProductZoomStage({
  src,
  alt,
  priority,
  onEnlarge,
  enlargeLabel,
  className,
}: {
  src: string;
  alt: string;
  priority?: boolean;
  onEnlarge: () => void;
  enlargeLabel: string;
  className?: string;
}) {
  const ref = useRef<HTMLButtonElement>(null);
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null);
  const [reduce, setReduce] = useState(false);
  const raf = useRef<number | null>(null);
  const target = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    setReduce(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }, []);

  useEffect(() => {
    return () => {
      if (raf.current != null) cancelAnimationFrame(raf.current);
    };
  }, []);

  function tick() {
    const t = target.current;
    if (!t) {
      raf.current = null;
      return;
    }
    setPos((prev) => {
      if (!prev) return t;
      const nx = prev.x + (t.x - prev.x) * 0.22;
      const ny = prev.y + (t.y - prev.y) * 0.22;
      if (Math.abs(nx - t.x) < 0.08 && Math.abs(ny - t.y) < 0.08) return t;
      return { x: nx, y: ny };
    });
    raf.current = requestAnimationFrame(tick);
  }

  return (
    <button
      ref={ref}
      type="button"
      aria-label={enlargeLabel}
      className={cn(
        "group relative hidden aspect-[4/5] w-full cursor-zoom-in overflow-hidden bg-[var(--ro-ink-950)] focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[var(--ro-focus)] lg:block",
        className
      )}
      onClick={onEnlarge}
      onMouseLeave={() => {
        target.current = null;
        setPos(null);
        if (raf.current != null) cancelAnimationFrame(raf.current);
        raf.current = null;
      }}
      onMouseMove={(e) => {
        if (reduce) return;
        const box = ref.current?.getBoundingClientRect();
        if (!box) return;
        target.current = {
          x: ((e.clientX - box.left) / box.width) * 100,
          y: ((e.clientY - box.top) / box.height) * 100,
        };
        if (raf.current == null) raf.current = requestAnimationFrame(tick);
      }}
    >
      <RoImage
        src={src}
        alt={alt}
        fill
        sizes="(max-width: 1024px) 100vw, 52vw"
        priority={priority}
        className={cn(
          "object-cover transition-opacity duration-300 ease-out",
          pos && !reduce ? "opacity-[0.42]" : "opacity-100"
        )}
      />

      {pos && !reduce ? (
        <>
          {/* Magnified backdrop under loupe */}
          <span
            aria-hidden
            className="absolute inset-0 bg-no-repeat opacity-100"
            style={{
            backgroundImage: `url("${src.replace(/\\/g, "\\\\").replace(/"/g, '\\"')}")`,
            backgroundSize: "240%",
            backgroundPosition: `${pos.x}% ${pos.y}%`,
            clipPath: `circle(17% at ${pos.x}% ${pos.y}%)`,
            WebkitClipPath: `circle(17% at ${pos.x}% ${pos.y}%)`,
          }}
        />
          {/* Loupe ring */}
          <span
            aria-hidden
            className="pointer-events-none absolute size-[min(34%,11rem)] -translate-x-1/2 -translate-y-1/2 rounded-[var(--ro-r-full)] border border-ro-canvas/70 shadow-[0_0_0_1px_color-mix(in_srgb,var(--ro-ink-950)_35%,transparent),0_18px_40px_color-mix(in_srgb,var(--ro-ink-950)_45%,transparent)]"
            style={{ left: `${pos.x}%`, top: `${pos.y}%` }}
          />
          {/* Side detail glass panel */}
          <span
            aria-hidden
            className="pointer-events-none absolute end-4 top-1/2 hidden h-[58%] w-[28%] -translate-y-1/2 overflow-hidden rounded-[var(--ro-r-sm)] border border-ro-canvas/25 bg-ro-canvas/10 shadow-[var(--ro-e2)] backdrop-blur-[2px] xl:block"
          >
            <span
              className="absolute inset-0 bg-no-repeat"
              style={{
                backgroundImage: `url("${src.replace(/\\/g, "\\\\").replace(/"/g, '\\"')}")`,
                backgroundSize: "320%",
                backgroundPosition: `${pos.x}% ${pos.y}%`,
              }}
            />
            <span className="absolute inset-0 bg-gradient-to-b from-ro-canvas/10 via-transparent to-[color-mix(in_srgb,var(--ro-ink-950)_25%,transparent)]" />
          </span>
        </>
      ) : null}

      <span
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_48%,color-mix(in_srgb,var(--ro-ink-950)_42%,transparent)_100%)]"
      />
    </button>
  );
}
