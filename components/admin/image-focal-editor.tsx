"use client";

import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { Crosshair, RotateCcw } from "lucide-react";
import { clampFocal, objectPositionStyle } from "@/lib/catalog/image-focal";

/**
 * Drag the photo inside a fixed frame to choose which part shows under
 * object-fit: cover (catalog cards, thumbs, framed gallery before open).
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
  labels: { drag: string; reset: string; preview: string };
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

  return (
    <div className="space-y-3">
      <p className="text-sm text-[var(--rad-tx2)]">{labels.drag}</p>
      <div
        ref={frame}
        className="relative mx-auto aspect-[4/5] w-full max-w-[280px] cursor-grab touch-none overflow-hidden rounded-[12px] border border-[var(--rad-line)] bg-[var(--rad-sunken)] active:cursor-grabbing"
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
          className="pointer-events-none absolute inset-0 size-full object-cover select-none"
          style={pos}
        />
        <span
          className="pointer-events-none absolute inset-0 grid place-items-center"
          aria-hidden
        >
          <Crosshair className="size-7 text-white/80 drop-shadow-[0_1px_6px_#000]" strokeWidth={1.5} />
        </span>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs tabular-nums text-[var(--rad-tx2)]">
          <bdi dir="ltr">
            {x.toFixed(0)}% · {y.toFixed(0)}%
          </bdi>
        </p>
        <button
          type="button"
          className="rad-btn rad-gh rad-sm"
          onClick={() => commit(50, 50)}
        >
          <RotateCcw className="size-3.5" strokeWidth={1.5} aria-hidden /> {labels.reset}
        </button>
      </div>
      <div>
        <p className="mb-1.5 text-xs text-[var(--rad-tx2)]">{labels.preview}</p>
        <div className="flex gap-2">
          <span className="relative size-14 overflow-hidden rounded-lg border border-[var(--rad-line)]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={path} alt="" className="size-full object-cover" style={pos} />
          </span>
          <span className="relative h-14 w-10 overflow-hidden rounded-lg border border-[var(--rad-line)]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={path} alt="" className="size-full object-cover" style={pos} />
          </span>
        </div>
      </div>
    </div>
  );
}
