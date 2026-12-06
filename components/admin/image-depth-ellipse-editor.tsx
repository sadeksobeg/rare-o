"use client";

import { useEffect, useState } from "react";
import { RotateCcw } from "lucide-react";
import { DepthFieldMedia } from "@/components/storefront/depth-field-media";
import {
  DEFAULT_DEPTH_ELLIPSE,
  normalizeDepthEllipse,
  type DepthEllipse,
} from "@/lib/catalog/depth-field";

/**
 * Admin control for depth-field ellipse: centre, radii, rotation, feather.
 * Live preview uses the same presentation as the storefront.
 */
export function ImageDepthEllipseEditor({
  path,
  blurPath,
  alt,
  value,
  onChange,
  labels,
}: {
  path: string;
  blurPath?: string | null;
  alt: string;
  value: Partial<DepthEllipse>;
  onChange: (next: DepthEllipse) => void;
  labels: {
    help: string;
    reset: string;
    rx: string;
    ry: string;
    rot: string;
    feather: string;
  };
}) {
  const [e, setE] = useState(() => normalizeDepthEllipse(value));

  useEffect(() => {
    setE(normalizeDepthEllipse(value));
  }, [value.focalX, value.focalY, value.focusRx, value.focusRy, value.focusRot, value.feather, path]);

  const commit = (patch: Partial<DepthEllipse>) => {
    const next = normalizeDepthEllipse({ ...e, ...patch });
    setE(next);
    onChange(next);
  };

  return (
    <div className="space-y-4">
      <p className="text-sm text-[var(--rad-tx2)]">{labels.help}</p>
      <div className="relative mx-auto aspect-[4/5] w-full max-w-[280px] overflow-hidden rounded-[12px] border border-[var(--rad-line)]">
        <DepthFieldMedia path={path} blurPath={blurPath} alt={alt} ellipse={e} className="size-full" />
        {/* Guide ring (approx, unrotated for readability) */}
        <span
          className="pointer-events-none absolute rounded-[50%] border border-dashed border-white/55"
          style={{
            left: `${e.focalX - e.focusRx}%`,
            top: `${e.focalY - e.focusRy}%`,
            width: `${e.focusRx * 2}%`,
            height: `${e.focusRy * 2}%`,
            transform: `rotate(${e.focusRot}deg)`,
            transformOrigin: "center center",
          }}
          aria-hidden
        />
      </div>

      <div className="grid gap-3">
        <label className="grid gap-1 text-xs text-[var(--rad-tx2)]">
          {labels.rx}
          <input
            type="range"
            min={12}
            max={70}
            step={1}
            value={e.focusRx}
            onChange={(ev) => commit({ focusRx: Number(ev.target.value) })}
          />
        </label>
        <label className="grid gap-1 text-xs text-[var(--rad-tx2)]">
          {labels.ry}
          <input
            type="range"
            min={15}
            max={80}
            step={1}
            value={e.focusRy}
            onChange={(ev) => commit({ focusRy: Number(ev.target.value) })}
          />
        </label>
        <label className="grid gap-1 text-xs text-[var(--rad-tx2)]">
          {labels.rot}
          <input
            type="range"
            min={-60}
            max={60}
            step={1}
            value={e.focusRot}
            onChange={(ev) => commit({ focusRot: Number(ev.target.value) })}
          />
        </label>
        <label className="grid gap-1 text-xs text-[var(--rad-tx2)]">
          {labels.feather}
          <input
            type="range"
            min={4}
            max={40}
            step={1}
            value={e.feather}
            onChange={(ev) => commit({ feather: Number(ev.target.value) })}
          />
        </label>
        <div className="grid grid-cols-2 gap-2">
          <label className="grid gap-1 text-xs text-[var(--rad-tx2)]">
            X
            <input
              type="range"
              min={0}
              max={100}
              step={1}
              value={e.focalX}
              onChange={(ev) => commit({ focalX: Number(ev.target.value) })}
            />
          </label>
          <label className="grid gap-1 text-xs text-[var(--rad-tx2)]">
            Y
            <input
              type="range"
              min={0}
              max={100}
              step={1}
              value={e.focalY}
              onChange={(ev) => commit({ focalY: Number(ev.target.value) })}
            />
          </label>
        </div>
      </div>

      <button
        type="button"
        className="rad-btn rad-gh rad-sm"
        onClick={() => commit(DEFAULT_DEPTH_ELLIPSE)}
      >
        <RotateCcw className="size-3.5" strokeWidth={1.5} aria-hidden /> {labels.reset}
      </button>
    </div>
  );
}
