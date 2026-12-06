"use client";

import { useEffect, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from "react";
import { Crosshair, Monitor, RotateCcw, Smartphone } from "lucide-react";
import { clampFocal, objectPositionStyle } from "@/lib/catalog/image-focal";

/**
 * Drag the photo inside the same 4:5 crop plane the storefront PDP uses
 * (`.ro-sc__frame`), with live desktop + mobile shells matching the site.
 */
export function ImageFocalEditor({
  path,
  alt,
  focalX,
  focalY,
  onChange,
  labels,
}: {
  path: string;
  alt: string;
  focalX: number;
  focalY: number;
  onChange: (x: number, y: number) => void;
  labels: {
    drag: string;
    reset: string;
    preview: string;
    desktop: string;
    mobile: string;
    catalog: string;
  };
}) {
  const frame = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; y: number; fx: number; fy: number } | null>(null);
  const [x, setX] = useState(clampFocal(focalX));
  const [y, setY] = useState(clampFocal(focalY));

  useEffect(() => {
    setX(clampFocal(focalX));
    setY(clampFocal(focalY));
  }, [focalX, focalY, path]);

  const commit = (nx: number, ny: number) => {
    const fx = clampFocal(nx);
    const fy = clampFocal(ny);
    setX(fx);
    setY(fy);
    onChange(fx, fy);
  };

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { x: e.clientX, y: e.clientY, fx: x, fy: y };
  };

  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    const el = frame.current;
    if (!d || !el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width < 1 || rect.height < 1) return;
    // Dragging the image right reveals more of the left → lower focalX.
    const nx = d.fx - ((e.clientX - d.x) / rect.width) * 100;
    const ny = d.fy - ((e.clientY - d.y) / rect.height) * 100;
    commit(nx, ny);
  };

  const onPointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (drag.current) {
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        /* already released */
      }
    }
    drag.current = null;
  };

  const pos = objectPositionStyle(x, y);
  const stageStyle = {
    background:
      "radial-gradient(ellipse 70% 60% at 50% 45%, color-mix(in srgb, #6b3a7a 55%, transparent), transparent 78%), #0d0a11",
  } as CSSProperties;

  return (
    <div className="space-y-4">
      <p className="text-sm text-[var(--rad-tx2)]">{labels.drag}</p>

      {/* Drag surface = same 4:5 plane as storefront `.ro-sc__frame` */}
      <div
        className="mx-auto w-full max-w-[320px] overflow-hidden rounded-[1.1rem] border border-[var(--rad-line)] p-3 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.04)]"
        style={stageStyle}
      >
        <div
          ref={frame}
          className="relative aspect-[4/5] w-full cursor-grab touch-none overflow-hidden rounded-[0.85rem] active:cursor-grabbing"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          role="application"
          aria-label={labels.drag}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={path}
            alt={alt}
            draggable={false}
            className="pointer-events-none absolute inset-0 size-full object-contain p-2 select-none"
            style={pos}
          />
          <span className="pointer-events-none absolute inset-0 grid place-items-center" aria-hidden>
            <Crosshair className="size-7 text-white/80 drop-shadow-[0_1px_6px_#000]" strokeWidth={1.5} />
          </span>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs tabular-nums text-[var(--rad-tx2)]">
          <bdi dir="ltr">
            {x.toFixed(0)}% · {y.toFixed(0)}%
          </bdi>
        </p>
        <button type="button" className="rad-btn rad-gh rad-sm" onClick={() => commit(50, 50)}>
          <RotateCcw className="size-3.5" strokeWidth={1.5} aria-hidden /> {labels.reset}
        </button>
      </div>

      <div>
        <p className="mb-2 text-xs text-[var(--rad-tx2)]">{labels.preview}</p>
        <div className="grid gap-3 sm:grid-cols-2">
          {/* Desktop: wide stage chrome, 4:5 frame height-first (matches `.ro-sc__frame`) */}
          <figure className="space-y-1.5">
            <figcaption className="flex items-center gap-1.5 text-[11px] text-[var(--rad-tx2)]">
              <Monitor className="size-3.5" strokeWidth={1.5} aria-hidden />
              {labels.desktop}
            </figcaption>
            <div
              className="flex h-[220px] items-center justify-center overflow-hidden rounded-[1rem] border border-[var(--rad-line)] px-3 py-2"
              style={stageStyle}
            >
              <div className="relative h-full max-w-full overflow-hidden rounded-[0.85rem] aspect-[4/5]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={path} alt="" className="absolute inset-0 size-full object-contain p-1.5" style={pos} />
              </div>
            </div>
          </figure>

          {/* Mobile: tall phone stage, same height-first 4:5 frame */}
          <figure className="space-y-1.5">
            <figcaption className="flex items-center gap-1.5 text-[11px] text-[var(--rad-tx2)]">
              <Smartphone className="size-3.5" strokeWidth={1.5} aria-hidden />
              {labels.mobile}
            </figcaption>
            <div className="mx-auto w-[150px] overflow-hidden rounded-[1.35rem] border border-[var(--rad-line)] bg-[var(--rad-sunken)] p-1.5 shadow-sm">
              <div
                className="flex h-[240px] items-center justify-center overflow-hidden rounded-[1.05rem] px-1.5"
                style={stageStyle}
              >
                <div className="relative h-full max-w-full overflow-hidden rounded-[0.75rem] aspect-[4/5]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={path} alt="" className="absolute inset-0 size-full object-contain p-1.5" style={pos} />
                </div>
              </div>
            </div>
          </figure>
        </div>

        {/* Catalog card — same 4:5 brand plate used on /catalog cards */}
        <figure className="mt-3 space-y-1.5">
          <figcaption className="text-[11px] text-[var(--rad-tx2)]">{labels.catalog}</figcaption>
          <div
            className="relative aspect-[4/5] w-[112px] overflow-hidden rounded-[var(--ro-r-xs,10px)] border border-[var(--rad-line)]"
            style={stageStyle}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={path} alt="" className="absolute inset-0 size-full object-contain p-1.5" style={pos} />
          </div>
        </figure>
      </div>
    </div>
  );
}
