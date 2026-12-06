"use client";

import type { CSSProperties, ReactNode } from "react";
import { Volume2 } from "lucide-react";
import type { Piece } from "@/lib/catalog/piece";
import type { PieceCopy } from "@/lib/storefront/piece-copy";
import { PieceShowcase } from "@/components/storefront/piece/piece-showcase";

/**
 * The top of the page: the piece's showcase (photographs and anatomy) beside
 * its name, price and request. On a phone the showcase comes first, edge to
 * edge, like an app's product screen.
 */
export function PieceHero({
  piece,
  copy,
  crumbs,
  badges,
  children,
  rtl,
  onZoom,
}: {
  piece: Piece;
  copy: PieceCopy;
  crumbs: ReactNode;
  badges?: ReactNode;
  children: ReactNode;
  rtl: boolean;
  onZoom: (i: number) => void;
}) {
  return (
    <section className="ro-pc-top ro-story-dark" aria-label={piece.name}>
      <div className="ro-pc-top__stage">
        <PieceShowcase piece={piece} copy={copy} rtl={rtl} onZoom={onZoom} />
      </div>
      <div className="ro-pc-top__info">
        {crumbs}
        <div className="ro-pc-top__copy">
          {badges}
          {piece.category ? (
            <p className="ro-story-kicker ro-pc-in" style={{ "--d": "0.1s" } as CSSProperties}>
              {piece.category}
            </p>
          ) : null}
          <h1 className="ro-pc-name ro-pc-top__name">
            {piece.name.split(/\s+/).map((w, i) => (
              <span key={`${w}-${i}`} className="ro-pc-name__w" style={{ "--d": `${0.15 + i * 0.1}s` } as CSSProperties}>
                {w}{" "}
              </span>
            ))}
          </h1>
          <div className="ro-pc-in" style={{ "--d": "0.4s" } as CSSProperties}>
            {children}
          </div>
          {piece.audio ? (
            <div className="ro-pc-hero__links ro-pc-in" style={{ "--d": "0.55s" } as CSSProperties}>
              <a href="#piece-sound">
                <Volume2 className="size-4" strokeWidth={1.5} aria-hidden /> {copy.listen}
              </a>
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}
