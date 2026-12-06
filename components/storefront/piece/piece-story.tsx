"use client";

import { Fragment, type CSSProperties } from "react";
import type { Piece } from "@/lib/catalog/piece";
import type { PieceCopy } from "@/lib/storefront/piece-copy";
import { useInView } from "@/components/storefront/piece/use-in-view";

/** The text of the piece, lit word by word as it is reached. */
export function PieceStory({ piece, copy }: { piece: Piece; copy: PieceCopy }) {
  const [ref, seen] = useInView<HTMLElement>();
  if (!piece.description && piece.extras.length === 0) return null;
  const paras = piece.description.split(/\n+/).filter(Boolean);
  const [lead, ...rest] = paras;
  const words = (lead ?? "").split(/\s+/).filter(Boolean);
  return (
    <section ref={ref} className="ro-pc-story ro-story-dark" data-seen={seen || undefined} aria-labelledby="piece-story">
      <h2 id="piece-story" className="ro-story-kicker">
        {copy.story}
      </h2>
      {words.length ? (
        <p className={words.length > 46 ? "ro-pc-story__lead ro-pc-story__lead--long" : "ro-pc-story__lead"}>
          {words.map((w, i) => (
            <Fragment key={`${w}-${i}`}>
              <span className="ro-pc-w" style={{ "--i": Math.min(i, 60) } as CSSProperties}>
                {w}
              </span>{" "}
            </Fragment>
          ))}
        </p>
      ) : null}
      {rest.map((p, i) => (
        <p key={i} className="ro-pc-story__p">
          {p}
        </p>
      ))}
      {piece.extras.length ? (
        <ul className="ro-pc-story__x" aria-label={copy.extras}>
          {piece.extras.map((x) => (
            <li key={x}>{x}</li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
