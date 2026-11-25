"use client";

import { useState } from "react";
import type { Piece } from "@/lib/catalog/piece";
import type { PieceCopy } from "@/lib/storefront/piece-copy";
import { useInView } from "@/components/storefront/piece/use-in-view";

const BODY = "M182 300C150 396 50 496 50 622 50 742 130 806 200 806S350 742 350 622C350 496 250 396 218 300Z";
const SIDE = "M470 300C496 372 596 486 596 626 596 744 534 806 470 806Z";
const NECK = "M182 300 187 112H213L218 300Z";
const PEGBOX = "M187 112 190 64Q200 50 210 64L213 112Z";

/** Drawing part that answers to each spec. */
const PART: Record<string, string> = {
  face: "face",
  back: "back",
  pegs: "pegs",
  fingerboard: "neck",
  bridge: "bridge",
  faceWidth: "w",
  faceLength: "l",
  faceDepth: "d",
  neckLength: "n",
  stringLength: "s",
  standardNeck: "neck",
  finish: "back",
};

/** The oud drawn line by line; its real woods and measures sit on the drawing. */
export function PieceAnatomy({ piece, copy }: { piece: Piece; copy: PieceCopy }) {
  const [ref, seen] = useInView<HTMLElement>({ margin: "0px 0px -25% 0px" });
  const [on, setOn] = useState<string | null>(null);
  if (piece.specs.length === 0) return null;
  const has = (k: string) => piece.specs.find((s) => s.key === k);
  const part = on ? PART[on] : null;
  const cls = (p: string) => (part === p ? "is-on" : undefined);
  const groups = (
    [
      ["wood", copy.woods],
      ["measures", copy.measures],
      ["details", copy.details],
    ] as const
  ).map(([g, title]) => ({ title, rows: piece.specs.filter((s) => s.group === g) }));

  const dim = (key: string, x1: number, y1: number, x2: number, y2: number, tx: number, ty: number) => {
    const s = has(key);
    if (!s) return null;
    const vertical = x1 === x2;
    return (
      <g className={`ro-pc-dim ${cls(PART[key]!) ?? ""}`}>
        <path d={`M${x1} ${y1}L${x2} ${y2}`} pathLength={1} />
        <path d={vertical ? `M${x1 - 7} ${y1}h14M${x2 - 7} ${y2}h14` : `M${x1} ${y1 - 7}v14M${x2} ${y2 - 7}v14`} pathLength={1} />
        <text x={tx} y={ty} textAnchor="middle" direction="ltr" transform={vertical ? `rotate(-90 ${tx} ${ty})` : undefined}>
          {s.value}
        </text>
      </g>
    );
  };

  return (
    <section ref={ref} className="ro-pc-anat ro-story-dark" data-seen={seen || undefined} data-focus={part ? "" : undefined} aria-labelledby="piece-anatomy">
      <div className="ro-pc-anat__draw" dir="ltr">
        <svg viewBox="-60 20 730 850" role="img" aria-label={copy.anatomy}>
          <g className="ro-pc-line">
            <path className={cls("back")} d={SIDE} pathLength={1} />
            {[0.2, 0.4, 0.6, 0.8].map((k) => (
              <path
                key={k}
                className={`thin ${cls("back") ?? ""}`}
                d={`M470 300C${470 + 26 * k} 372 ${470 + 126 * k} 486 ${470 + 126 * k} 626 ${470 + 126 * k} 744 ${470 + 64 * k} 806 470 806`}
                pathLength={1}
              />
            ))}
            <path className={cls("neck")} d="M470 300V112L536 84" pathLength={1} />
            <path className={cls("face")} d={BODY} pathLength={1} />
            <path className={`thin ${cls("face") ?? ""}`} d="M184 318C156 406 64 504 64 622 64 734 138 792 200 792S336 734 336 622C336 504 244 406 216 318" pathLength={1} />
            <path className={cls("neck")} d={NECK} pathLength={1} />
            <path className={cls("pegs")} d={PEGBOX} pathLength={1} />
            {[70, 80, 90, 100].map((y) => (
              <path key={y} className={cls("pegs")} d={`M${188 - (y - 60) / 40} ${y}h-30M${212 + (y - 60) / 40} ${y}h30`} pathLength={1} />
            ))}
            <circle className={cls("face")} cx="200" cy="500" r="50" pathLength={1} />
            <circle className={`thin ${cls("face") ?? ""}`} cx="200" cy="500" r="40" pathLength={1} />
            {Array.from({ length: 8 }, (_, i) => (
              <path key={i} className={`thin ${cls("face") ?? ""}`} transform={`rotate(${i * 45} 200 500)`} d="M200 462Q212 482 200 500 188 482 200 462Z" pathLength={1} />
            ))}
            <circle className={cls("face")} cx="136" cy="600" r="20" pathLength={1} />
            <circle className={cls("face")} cx="264" cy="600" r="20" pathLength={1} />
            <path className={cls("bridge")} d="M146 716H254V730H146Z" pathLength={1} />
            {[-10, -6, -2, 2, 6, 10].map((d) => (
              <path key={d} className={`thin ${cls("s") ?? ""}`} d={`M${200 + d} 112L${200 + d * 3.2} 716`} pathLength={1} />
            ))}
          </g>
          <g>
            {dim("faceWidth", 50, 838, 350, 838, 200, 862)}
            {dim("faceLength", 14, 300, 14, 806, 0, 553)}
            {dim("neckLength", 150, 112, 150, 300, 138, 206)}
            {dim("stringLength", 388, 112, 388, 716, 408, 414)}
            {dim("faceDepth", 470, 838, 596, 838, 533, 862)}
          </g>
        </svg>
      </div>
      <div className="ro-pc-anat__copy">
        <h2 id="piece-anatomy" className="ro-pc-h2">
          {copy.anatomy}
        </h2>
        <p className="ro-story-lede">{copy.anatomyLead}</p>
        {groups.map((g) =>
          g.rows.length ? (
            <div key={g.title} className="ro-pc-anat__group">
              <h3>{g.title}</h3>
              <ul>
                {g.rows.map((s) => (
                  <li key={s.key}>
                    <button
                      type="button"
                      aria-pressed={on === s.key}
                      onPointerEnter={(e) => e.pointerType === "mouse" && setOn(s.key)}
                      onPointerLeave={(e) => e.pointerType === "mouse" && setOn(null)}
                      onFocus={() => setOn(s.key)}
                      onBlur={() => setOn(null)}
                      onClick={() => setOn(s.key)}
                    >
                      <span>{s.label}</span>
                      <b>{s.value}</b>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ) : null
        )}
      </div>
    </section>
  );
}
