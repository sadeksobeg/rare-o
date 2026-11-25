"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Maximize2 } from "lucide-react";
import type { Piece } from "@/lib/catalog/piece";
import type { PieceCopy } from "@/lib/storefront/piece-copy";

/**
 * Walking round the piece: one sticky stage, each step of scroll uncovers the
 * next side. The rail is a fingerboard: one string, a fret per view, and the
 * string answers when the view changes. Everything moves by transform, opacity
 * and clip-path; with reduced motion the sides simply change.
 */
export function PieceViews({ piece, copy, onOpen }: { piece: Piece; copy: PieceCopy; onOpen: (i: number) => void }) {
  const root = useRef<HTMLElement>(null);
  const [at, setAt] = useState(0);
  const views = piece.views;

  useEffect(() => {
    const steps = root.current?.querySelectorAll<HTMLElement>("[data-step]");
    if (!steps?.length) return;
    const io = new IntersectionObserver(
      (es) => {
        for (const e of es) if (e.isIntersecting) setAt(Number((e.target as HTMLElement).dataset.step));
      },
      { rootMargin: "-50% 0px -50% 0px" }
    );
    steps.forEach((s) => io.observe(s));
    return () => io.disconnect();
  }, [views.length]);

  if (views.length < 2) return null;
  const go = (i: number) => {
    const step = root.current?.querySelector<HTMLElement>(`[data-step="${i}"]`);
    if (!step) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    step.scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "center" });
  };
  const cur = views[at]!;

  return (
    <section ref={root} className="ro-pc-views ro-story-dark" style={{ "--n": views.length } as CSSProperties} aria-labelledby="piece-views">
      <h2 id="piece-views" className="sr-only">
        {copy.views}
      </h2>
      <div className="ro-pc-views__stage" style={{ "--edge": cur.tone.light ? "var(--ink-950)" : cur.tone.edge } as CSSProperties}>
        {views.map((v, i) => (
          <figure
            key={v.path}
            className="ro-pc-view"
            data-state={i === at ? "on" : i < at ? "past" : "next"}
            data-tone={v.tone.light ? "light" : "dark"}
            data-shape={v.tone.width / v.tone.height > 1.15 ? "wide" : "tall"}
            style={{ "--ratio": v.tone.width / v.tone.height } as CSSProperties}
            aria-hidden={i !== at}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={v.path} alt={v.alt} width={v.tone.width} height={v.tone.height} loading="lazy" decoding="async" />
          </figure>
        ))}
        <span className="ro-pc-views__shade" aria-hidden />
        <div className="ro-pc-views__cap" aria-live="polite">
          <p className="ro-pc-views__n" aria-hidden>
            <bdi dir="ltr">{String(at + 1).padStart(2, "0")}</bdi>
          </p>
          <p key={at} className="ro-pc-views__label">
            {cur.label}
          </p>
          {cur.note ? (
            <p key={`n${at}`} className="ro-pc-views__note">
              {cur.note}
            </p>
          ) : null}
          <button type="button" className="ro-pc-ghost" onClick={() => onOpen(at)} aria-label={`${copy.open}: ${cur.label}`}>
            <Maximize2 className="size-4" strokeWidth={1.5} aria-hidden /> {copy.look}
          </button>
        </div>
        <ol className="ro-pc-frets" aria-label={copy.views}>
          <li key={at} className="ro-pc-frets__string" aria-hidden />
          {views.map((v, i) => (
            <li key={v.path}>
              <button type="button" aria-label={v.label} aria-current={i === at ? "true" : undefined} onClick={() => go(i)}>
                <i />
                <span>{v.label}</span>
              </button>
            </li>
          ))}
        </ol>
      </div>
      <div className="ro-pc-views__steps" aria-hidden>
        {views.map((v, i) => (
          <div key={v.path} data-step={i} />
        ))}
      </div>
    </section>
  );
}
