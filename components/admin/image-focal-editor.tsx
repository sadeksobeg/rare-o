"use client";

import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
  type WheelEvent as ReactWheelEvent,
} from "react";
import { Crosshair, Minus, Monitor, Plus, RotateCcw, Smartphone, ZoomIn } from "lucide-react";
import {
  clampFocal,
  clampStageScale,
  DEFAULT_STAGE_SCALE,
  STAGE_SCALE_MAX,
  STAGE_SCALE_MIN,
  stageFrameStyle,
} from "@/lib/catalog/image-focal";

/**
 * Drag + zoom the subject inside the same 4:5 brand plate the storefront uses
 * (`.ro-sc__frame` / catalog card), with live desktop · mobile · card shells.
 */
export function ImageFocalEditor({
  path,
  alt,
  focalX,
  focalY,
  stageScale,
  onChange,
  labels,
}: {
  path: string;
  alt: string;
  focalX: number;
  focalY: number;
  stageScale: number;
  onChange: (next: { focalX: number; focalY: number; stageScale: number }) => void;
  labels: {
    drag: string;
    reset: string;
    preview: string;
    desktop: string;
    mobile: string;
    catalog: string;
    zoom: string;
    zoomIn: string;
    zoomOut: string;
  };
}) {
  const frame = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; y: number; fx: number; fy: number } | null>(null);
  const [x, setX] = useState(clampFocal(focalX));
  const [y, setY] = useState(clampFocal(focalY));
  const [scale, setScale] = useState(clampStageScale(stageScale));

  useEffect(() => {
    setX(clampFocal(focalX));
    setY(clampFocal(focalY));
    setScale(clampStageScale(stageScale));
  }, [focalX, focalY, stageScale, path]);

  const commit = (nx: number, ny: number, ns: number) => {
    const fx = clampFocal(nx);
    const fy = clampFocal(ny);
    const ss = clampStageScale(ns);
    setX(fx);
    setY(fy);
    setScale(ss);
    onChange({ focalX: fx, focalY: fy, stageScale: ss });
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
    // Subject follows the pointer (brand-stage place-on-plate).
    const sens = 100 / Math.max(0.4, scale / 100);
    const nx = d.fx + ((e.clientX - d.x) / rect.width) * sens;
    const ny = d.fy + ((e.clientY - d.y) / rect.height) * sens;
    commit(nx, ny, scale);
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

  const onWheel = (e: ReactWheelEvent<HTMLDivElement>) => {
    e.preventDefault();
    const step = e.deltaY < 0 ? 6 : -6;
    commit(x, y, scale + step);
  };

  const frameStyle = stageFrameStyle(x, y, scale);
  const stageStyle = {
    background:
      "radial-gradient(ellipse 58% 48% at 50% 38%, color-mix(in srgb, #6b3a7a 48%, transparent), transparent 68%), radial-gradient(ellipse 90% 70% at 50% 100%, color-mix(in srgb, #3d2048 55%, transparent), transparent 70%), linear-gradient(165deg, #1a121c 0%, #0d0a11 55%, #050308 100%)",
  } as CSSProperties;

  const media = (pad: string, className = "") => (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={path}
      alt=""
      draggable={false}
      className={`ro-stage-fit pointer-events-none absolute inset-0 size-full object-contain select-none ${pad} ${className}`}
      style={frameStyle}
    />
  );

  return (
    <div className="space-y-4">
      <p className="text-sm text-[var(--rad-tx2)]">{labels.drag}</p>

      <div
        className="mx-auto w-full max-w-[360px] overflow-hidden rounded-[1.1rem] border border-[var(--rad-line)] p-3 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.04)]"
        style={stageStyle}
      >
        <div
          ref={frame}
          className="relative aspect-[4/5] w-full cursor-grab touch-none overflow-hidden rounded-[0.85rem] active:cursor-grabbing"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          onWheel={onWheel}
          role="application"
          aria-label={labels.drag}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={path}
            alt={alt}
            draggable={false}
            className="ro-stage-fit pointer-events-none absolute inset-0 size-full object-contain p-2 select-none"
            style={frameStyle}
          />
          <span className="pointer-events-none absolute inset-0 grid place-items-center" aria-hidden>
            <Crosshair className="size-7 text-white/80 drop-shadow-[0_1px_6px_#000]" strokeWidth={1.5} />
          </span>
        </div>
      </div>

      <div className="space-y-2 rounded-[1rem] border border-[var(--rad-line)] bg-[var(--rad-sunken)]/40 px-3 py-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="flex items-center gap-1.5 text-xs text-[var(--rad-tx2)]">
            <ZoomIn className="size-3.5" strokeWidth={1.5} aria-hidden />
            {labels.zoom}
          </p>
          <p className="text-xs tabular-nums text-[var(--rad-tx2)]">
            <bdi dir="ltr">{scale}%</bdi>
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            className="rad-btn rad-gh rad-sm shrink-0"
            aria-label={labels.zoomOut}
            onClick={() => commit(x, y, scale - 8)}
          >
            <Minus className="size-3.5" strokeWidth={1.5} aria-hidden />
          </button>
          <input
            type="range"
            min={STAGE_SCALE_MIN}
            max={STAGE_SCALE_MAX}
            step={1}
            value={scale}
            aria-label={labels.zoom}
            className="h-2 w-full cursor-pointer accent-[var(--rad-ac,#8a52c4)]"
            onChange={(e) => commit(x, y, Number(e.target.value))}
          />
          <button
            type="button"
            className="rad-btn rad-gh rad-sm shrink-0"
            aria-label={labels.zoomIn}
            onClick={() => commit(x, y, scale + 8)}
          >
            <Plus className="size-3.5" strokeWidth={1.5} aria-hidden />
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs tabular-nums text-[var(--rad-tx2)]">
          <bdi dir="ltr">
            {x.toFixed(0)}% · {y.toFixed(0)}% · {scale}%
          </bdi>
        </p>
        <button
          type="button"
          className="rad-btn rad-gh rad-sm"
          onClick={() => commit(50, 50, DEFAULT_STAGE_SCALE)}
        >
          <RotateCcw className="size-3.5" strokeWidth={1.5} aria-hidden /> {labels.reset}
        </button>
      </div>

      <div>
        <p className="mb-2 text-xs text-[var(--rad-tx2)]">{labels.preview}</p>
        <div className="grid gap-3 sm:grid-cols-2">
          <figure className="space-y-1.5">
            <figcaption className="flex items-center gap-1.5 text-[11px] text-[var(--rad-tx2)]">
              <Monitor className="size-3.5" strokeWidth={1.5} aria-hidden />
              {labels.desktop}
            </figcaption>
            <div
              className="flex h-[260px] items-center justify-center overflow-hidden rounded-[1rem] border border-[var(--rad-line)] px-3 py-2"
              style={stageStyle}
            >
              <div className="relative h-full max-w-full overflow-hidden rounded-[0.85rem] aspect-[4/5]">
                {media("p-1.5")}
              </div>
            </div>
          </figure>

          <figure className="space-y-1.5">
            <figcaption className="flex items-center gap-1.5 text-[11px] text-[var(--rad-tx2)]">
              <Smartphone className="size-3.5" strokeWidth={1.5} aria-hidden />
              {labels.mobile}
            </figcaption>
            <div className="mx-auto w-[158px] overflow-hidden rounded-[1.35rem] border border-[var(--rad-line)] bg-[var(--rad-sunken)] p-1.5 shadow-sm">
              <div
                className="flex h-[250px] items-center justify-center overflow-hidden rounded-[1.05rem] px-1.5"
                style={stageStyle}
              >
                <div className="relative h-full max-w-full overflow-hidden rounded-[0.75rem] aspect-[4/5]">
                  {media("p-1.5")}
                </div>
              </div>
            </div>
          </figure>
        </div>

        <figure className="mt-4 space-y-1.5">
          <figcaption className="text-[11px] text-[var(--rad-tx2)]">{labels.catalog}</figcaption>
          <div
            className="ro-card-lift relative w-[168px] overflow-hidden rounded-[var(--ro-r-sm,14px)] border border-[var(--rad-line)]"
            style={stageStyle}
          >
            <div className="relative aspect-[4/5] w-full overflow-hidden">{media("p-3")}</div>
            <div className="space-y-1 bg-[color-mix(in_srgb,var(--rad-surface)_92%,transparent)] px-2.5 py-2">
              <div className="h-2.5 w-3/4 rounded-sm bg-[var(--rad-line)]" />
              <div className="h-2 w-1/2 rounded-sm bg-[var(--rad-line)] opacity-70" />
            </div>
          </div>
        </figure>
      </div>
    </div>
  );
}
