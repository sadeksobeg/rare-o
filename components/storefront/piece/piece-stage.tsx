"use client";

import { useCallback, useState, type ReactNode } from "react";
import type { Piece } from "@/lib/catalog/piece";
import { pieceCopy } from "@/lib/storefront/piece-copy";
import type { Locale } from "@/lib/i18n/config";
import { PieceSpecs } from "@/components/storefront/piece/piece-anatomy";
import { PieceDock } from "@/components/storefront/piece/piece-dock";
import { PieceFilm } from "@/components/storefront/piece/piece-film";
import { PieceHero } from "@/components/storefront/piece/piece-hero";
import { PieceSound } from "@/components/storefront/piece/piece-sound";
import { PieceStory } from "@/components/storefront/piece/piece-story";
import { PieceViewer } from "@/components/storefront/piece/piece-viewer";

/** One piece on a stage of its own. The same stage serves the store and the trader portal. */
export function PieceStage({
  piece,
  locale,
  crumbs,
  badges,
  buy,
  dock,
  children,
}: {
  piece: Piece;
  locale: Locale;
  crumbs: ReactNode;
  badges?: ReactNode;
  buy: ReactNode;
  dock?: ReactNode;
  children?: ReactNode;
}) {
  const copy = pieceCopy(locale);
  const [open, setOpen] = useState<number | null>(null);
  const close = useCallback(() => setOpen(null), []);
  return (
    <div className="ro-pc" data-page="piece">
      <PieceHero piece={piece} copy={copy} crumbs={crumbs} badges={badges} rtl={locale === "ar"} onZoom={setOpen}>
        {buy}
      </PieceHero>
      <PieceStory piece={piece} copy={copy} />
      <PieceSpecs piece={piece} copy={copy} />
      {piece.video ? <PieceFilm src={piece.video} poster={piece.views[0]?.path ?? null} copy={copy} /> : null}
      {/* the piece's own recording only: no strings to play on the page */}
      {piece.audio ? <PieceSound src={piece.audio} copy={copy} /> : null}
      <div data-piece-end>{children}</div>
      {dock ? (
        <PieceDock
          image={piece.views[0]?.path ?? null}
          focalX={piece.views[0]?.ellipse.focalX}
          focalY={piece.views[0]?.ellipse.focalY}
          stageScale={piece.views[0]?.stageScale}
          brandStage={piece.presentation === "brand_stage"}
          name={piece.name}
        >
          {dock}
        </PieceDock>
      ) : null}
      <PieceViewer views={piece.views} at={open} copy={copy} rtl={locale === "ar"} onClose={close} onGo={setOpen} />
    </div>
  );
}
