"use client";

import { useCallback, useState, type ReactNode } from "react";
import type { Piece } from "@/lib/catalog/piece";
import { pieceCopy } from "@/lib/storefront/piece-copy";
import type { Locale } from "@/lib/i18n/config";
import { PieceAnatomy } from "@/components/storefront/piece/piece-anatomy";
import { PieceDock } from "@/components/storefront/piece/piece-dock";
import { PieceFilm } from "@/components/storefront/piece/piece-film";
import { PieceHero } from "@/components/storefront/piece/piece-hero";
import { PieceSound, PieceStrings } from "@/components/storefront/piece/piece-sound";
import { PieceStory } from "@/components/storefront/piece/piece-story";
import { PieceViewer } from "@/components/storefront/piece/piece-viewer";
import { PieceViews } from "@/components/storefront/piece/piece-views";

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
      <PieceHero piece={piece} copy={copy} crumbs={crumbs} badges={badges} onOpen={() => setOpen(0)}>
        {buy}
      </PieceHero>
      <PieceViews piece={piece} copy={copy} onOpen={setOpen} />
      <PieceStory piece={piece} copy={copy} />
      {piece.video ? <PieceFilm src={piece.video} poster={piece.views[0]?.path ?? null} copy={copy} /> : null}
      {piece.audio ? <PieceSound src={piece.audio} copy={copy} /> : piece.isOud ? <PieceStrings copy={copy} rtl={locale === "ar"} /> : null}
      <PieceAnatomy piece={piece} copy={copy} />
      <div data-piece-end>{children}</div>
      {dock ? (
        <PieceDock image={piece.views[0]?.path ?? null} name={piece.name}>
          {dock}
        </PieceDock>
      ) : null}
      <PieceViewer views={piece.views} at={open} copy={copy} rtl={locale === "ar"} onClose={close} onGo={setOpen} />
    </div>
  );
}
