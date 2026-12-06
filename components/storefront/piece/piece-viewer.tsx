"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import type { PieceView } from "@/lib/catalog/piece";
import type { PieceCopy } from "@/lib/storefront/piece-copy";

const MAX = 4;

/** Full-size viewer: wheel, double-tap or pinch to zoom, drag to move, swipe or arrows between pictures. */
export function PieceViewer({
  views,
  at,
  copy,
  rtl,
  onClose,
  onGo,
}: {
  views: PieceView[];
  at: number | null;
  copy: PieceCopy;
  rtl: boolean;
  onClose: () => void;
  onGo: (i: number) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const img = useRef<HTMLImageElement>(null);
  const s = useRef({ z: 1, x: 0, y: 0 });
  const pts = useRef(new Map<number, { x: number; y: number }>());
  const start = useRef({ d: 0, z: 1, x: 0, y: 0, px: 0, py: 0, t: 0, moved: false });
  const lastTap = useRef(0);
  const [zoomed, setZoomed] = useState(false);
  const open = at != null;

  const paint = useCallback((smooth = false) => {
    const el = img.current;
    if (!el) return;
    const v = s.current;
    v.z = Math.min(MAX, Math.max(1, v.z));
    const mx = Math.max(0, (el.offsetWidth * v.z - window.innerWidth) / 2);
    const my = Math.max(0, (el.offsetHeight * v.z - window.innerHeight) / 2);
    v.x = Math.min(mx, Math.max(-mx, v.x));
    v.y = Math.min(my, Math.max(-my, v.y));
    el.style.transition = smooth ? "transform .28s cubic-bezier(.22,1,.36,1)" : "none";
    el.style.transform = `translate3d(${v.x}px,${v.y}px,0) scale(${v.z})`;
    setZoomed(v.z > 1.02);
  }, []);

  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
    document.documentElement.classList.toggle("ro-pc-lock", open);
    return () => document.documentElement.classList.remove("ro-pc-lock");
  }, [open]);
  useEffect(() => {
    s.current = { z: 1, x: 0, y: 0 };
    paint();
  }, [at, paint]);

  const step = useCallback(
    (dir: 1 | -1) => {
      if (at == null) return;
      onGo((at + dir + views.length) % views.length);
    },
    [at, onGo, views.length]
  );
  const zoomAt = (cx: number, cy: number, z: number, smooth: boolean) => {
    const v = s.current;
    const ox = cx - window.innerWidth / 2;
    const oy = cy - window.innerHeight / 2;
    const k = Math.min(MAX, Math.max(1, z)) / v.z;
    v.x = ox - (ox - v.x) * k;
    v.y = oy - (oy - v.y) * k;
    v.z *= k;
    paint(smooth);
  };

  return (
    <dialog
      ref={dialog}
      className="ro-pc-viewer"
      aria-label={open ? views[at]?.alt : undefined}
      onClose={onClose}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") step(rtl ? -1 : 1);
        if (e.key === "ArrowLeft") step(rtl ? 1 : -1);
      }}
    >
      {open && views[at] ? (
        <>
          <div
            className="ro-pc-viewer__stage"
            data-zoomed={zoomed || undefined}
            onWheel={(e) => zoomAt(e.clientX, e.clientY, s.current.z * (e.deltaY < 0 ? 1.18 : 0.85), false)}
            onPointerDown={(e) => {
              (e.currentTarget as Element).setPointerCapture(e.pointerId);
              pts.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
              const p = [...pts.current.values()];
              start.current = {
                d: p.length > 1 ? Math.hypot(p[0]!.x - p[1]!.x, p[0]!.y - p[1]!.y) : 0,
                z: s.current.z,
                x: s.current.x,
                y: s.current.y,
                px: e.clientX,
                py: e.clientY,
                t: performance.now(),
                moved: p.length > 1,
              };
            }}
            onPointerMove={(e) => {
              if (!pts.current.has(e.pointerId)) return;
              pts.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
              const p = [...pts.current.values()];
              if (p.length > 1 && start.current.d) {
                const d = Math.hypot(p[0]!.x - p[1]!.x, p[0]!.y - p[1]!.y);
                zoomAt((p[0]!.x + p[1]!.x) / 2, (p[0]!.y + p[1]!.y) / 2, (start.current.z * d) / start.current.d, false);
                return;
              }
              const dx = e.clientX - start.current.px;
              const dy = e.clientY - start.current.py;
              if (Math.abs(dx) + Math.abs(dy) > 6) start.current.moved = true;
              if (s.current.z > 1.02) {
                s.current.x = start.current.x + dx;
                s.current.y = start.current.y + dy;
                paint();
              }
            }}
            onPointerUp={(e) => {
              const many = pts.current.size > 1;
              pts.current.delete(e.pointerId);
              if (many) return;
              const dx = e.clientX - start.current.px;
              if (s.current.z <= 1.02 && Math.abs(dx) > 60) return step((dx < 0) !== rtl ? 1 : -1);
              if (start.current.moved) return;
              const now = performance.now();
              if (now - lastTap.current < 320) zoomAt(e.clientX, e.clientY, s.current.z > 1.02 ? 1 : 2.4, true);
              lastTap.current = now;
            }}
            onPointerCancel={(e) => pts.current.delete(e.pointerId)}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img key={views[at].path} ref={img} src={views[at].path} alt={views[at].alt} draggable={false} />
          </div>
          <button type="button" className="ro-pc-viewer__x" onClick={onClose} aria-label={copy.close}>
            <X className="size-5" strokeWidth={1.5} aria-hidden />
          </button>
          {views.length > 1 ? (
            <div className="ro-pc-viewer__bar">
              <button type="button" onClick={() => step(-1)} aria-label={copy.prev}>
                <ChevronLeft className="size-5 rtl:rotate-180" strokeWidth={1.5} aria-hidden />
              </button>
              <p>
                {views[at].label} · <bdi dir="ltr">{`${at + 1} / ${views.length}`}</bdi>
              </p>
              <button type="button" onClick={() => step(1)} aria-label={copy.next}>
                <ChevronRight className="size-5 rtl:rotate-180" strokeWidth={1.5} aria-hidden />
              </button>
            </div>
          ) : null}
          <p className="ro-pc-viewer__hint">{copy.zoomHint}</p>
        </>
      ) : null}
    </dialog>
  );
}
