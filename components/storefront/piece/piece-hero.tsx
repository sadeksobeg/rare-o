"use client";

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { Maximize2, Volume2 } from "lucide-react";
import type { Piece } from "@/lib/catalog/piece";
import type { PieceCopy } from "@/lib/storefront/piece-copy";

/**
 * The opening: the piece alone under one light. A dark photograph continues into
 * the stage (its rim colour is the stage's colour); a bright one hangs as a lit
 * plate. The light follows the pointer and the piece leans a little toward it.
 */
export function PieceHero({
  piece,
  copy,
  crumbs,
  badges,
  children,
  onOpen,
}: {
  piece: Piece;
  copy: PieceCopy;
  crumbs: ReactNode;
  badges?: ReactNode;
  children: ReactNode;
  onOpen: () => void;
}) {
  const root = useRef<HTMLElement>(null);
  const hero = piece.views[0] ?? null;
  const ratio = hero ? hero.tone.width / hero.tone.height : 1.5;

  useEffect(() => {
    const el = root.current;
    if (!el || !window.matchMedia("(hover: hover) and (prefers-reduced-motion: no-preference)").matches) return;
    let raf = 0;
    let x = 0.5;
    let y = 0.4;
    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      x = (e.clientX - r.left) / r.width;
      y = (e.clientY - r.top) / r.height;
      raf ||= requestAnimationFrame(() => {
        raf = 0;
        el.style.setProperty("--lx", x.toFixed(3));
        el.style.setProperty("--ly", y.toFixed(3));
      });
    };
    el.addEventListener("pointermove", move, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      el.removeEventListener("pointermove", move);
    };
  }, []);

  return (
    <section
      ref={root}
      className="ro-pc-hero ro-story-dark"
      data-tone={hero ? (hero.tone.light ? "light" : "dark") : "none"}
      data-shape={ratio > 1.15 ? "wide" : "tall"}
      style={{ "--edge": hero && !hero.tone.light ? hero.tone.edge : "var(--ink-950)", "--ratio": ratio } as CSSProperties}
      aria-label={piece.name}
    >
      {hero ? (
        <div className="ro-pc-hero__media">
          {/* eslint-disable-next-line @next/next/no-img-element -- uploads are served as they are */}
          <img src={hero.path} alt={hero.alt} width={hero.tone.width} height={hero.tone.height} fetchPriority="high" decoding="async" />
          <span className="ro-pc-hero__beam" aria-hidden />
        </div>
      ) : (
        <div className="ro-pc-hero__media ro-pc-hero__media--none" aria-hidden />
      )}
      <span className="ro-pc-hero__light" aria-hidden />
      <div className="ro-pc-hero__in">
        {crumbs}
        <div className="ro-pc-hero__copy">
          {badges}
          {piece.category ? <p className="ro-story-kicker ro-pc-in" style={{ "--d": "0.15s" } as CSSProperties}>{piece.category}</p> : null}
          <h1 className="ro-pc-name">
            {piece.name.split(/\s+/).map((w, i) => (
              <span key={`${w}-${i}`} className="ro-pc-name__w" style={{ "--d": `${0.25 + i * 0.12}s` } as CSSProperties}>
                {w}{" "}
              </span>
            ))}
          </h1>
          <div className="ro-pc-in" style={{ "--d": "0.6s" } as CSSProperties}>
            {children}
          </div>
          <div className="ro-pc-hero__links ro-pc-in" style={{ "--d": "0.75s" } as CSSProperties}>
            {hero ? (
              <button type="button" onClick={onOpen}>
                <Maximize2 className="size-4" strokeWidth={1.5} aria-hidden /> {copy.look}
              </button>
            ) : null}
            {piece.audio ? (
              <a href="#piece-sound">
                <Volume2 className="size-4" strokeWidth={1.5} aria-hidden /> {copy.listen}
              </a>
            ) : null}
          </div>
        </div>
      </div>
      <span className="ro-pc-hero__cue" aria-hidden>
        {copy.scroll}
      </span>
    </section>
  );
}
