"use client";

import type { TeardownChapter } from "@/components/oud3d/oud-teardown";
import { soundHoles } from "@/lib/catalog/oud-geometry";
import type { Piece } from "@/lib/catalog/piece";
import type { PieceCopy } from "@/lib/storefront/piece-copy";

/** The anatomy's chapters for this piece: its own woods and measures on each part. */
export function pieceChapters(piece: Piece, copy: PieceCopy): TeardownChapter[] {
  if (!piece.oud) return [];
  const val = (k: string) => piece.specs.find((s) => s.key === k)?.value;
  const join = (...xs: (string | undefined | false)[]) => xs.filter(Boolean).join(" · ");
  const tag = (name: string, wood?: string) => (wood ? `${name} · ${wood}` : name);
  return [
    {
      title: copy.tdFace,
      lines: [copy.tdFaceLine, join(val("face"), val("faceWidth") && val("faceLength") && `${val("faceWidth")} × ${val("faceLength")}`)].filter(Boolean),
      labels: [
        { at: "face", text: tag(copy.tdFace, val("face")) },
        {
          at: "rose",
          text: (() => {
            const h = soundHoles(piece.oud);
            const across = Math.round(h.main.rx * 2);
            return h.main.oval
              ? `${copy.tdRose} · ${across}×${Math.round(h.main.ry * 2)} ${copy.mm}`
              : `${copy.tdRose} · ⌀ ${across} ${copy.mm}`;
          })(),
        },
        { at: "braces", text: copy.tdBraces },
      ],
    },
    {
      title: copy.tdBowl,
      lines: [copy.tdBowlLine, join(val("back"), val("faceDepth"))].filter(Boolean),
      labels: [
        { at: "ribs", text: tag(copy.tdRibs, val("back")) },
        { at: "block", text: copy.tdBlock },
      ],
    },
    {
      title: copy.tdNeck,
      lines: [copy.tdNeckLine, join(val("neckLength"), val("fingerboard"), val("pegs"))].filter(Boolean),
      labels: [
        { at: "board", text: tag(copy.tdBoard, val("fingerboard")) },
        { at: "head", text: tag(copy.tdHead, val("pegs")) },
      ],
    },
    {
      title: copy.tdBridge,
      lines: [copy.tdBridgeLine, join(val("bridge"), val("stringLength"))].filter(Boolean),
      labels: [{ at: "bridge", text: tag(copy.tdBridgeTag, val("bridge")) }],
    },
    {
      title: copy.tdWhole,
      lines: [copy.tdWholeLine, join(val("finish"))].filter(Boolean),
      labels: (
        [
          ["widest", copy.tdWidth, val("faceWidth")],
          ["tail", copy.tdLength, val("faceLength")],
          ["nut", copy.tdNeckLen, val("neckLength")],
          ["bridge", copy.tdString, val("stringLength")],
        ] as const
      )
        .filter(([, , v]) => v)
        .map(([at, name, v]) => ({ at, text: `${name} ${v}`, measure: true as const })),
    },
  ];
}

/** The piece's specification, read at a glance. */
export function PieceSpecs({ piece, copy }: { piece: Piece; copy: PieceCopy }) {
  if (piece.specs.length === 0) return null;
  const groups = (
    [
      ["measures", copy.measures],
      ["wood", copy.woods],
      ["details", copy.details],
    ] as const
  )
    .map(([g, title]) => ({ title, rows: piece.specs.filter((s) => s.group === g) }))
    .filter((g) => g.rows.length);
  return (
    <section className="ro-pc-specs ro-story-dark" aria-labelledby="piece-specs">
      <h2 id="piece-specs" className="ro-pc-h2 ro-pc-h2--sm">
        {copy.specsTitle}
      </h2>
      <div className="ro-pc-specs__grid">
        {groups.map((g) => (
          <div key={g.title} className="ro-pc-specs__group">
            <h3>{g.title}</h3>
            <dl>
              {g.rows.map((s) => (
                <div key={s.key}>
                  <dt>{s.label}</dt>
                  <dd>{s.value}</dd>
                </div>
              ))}
            </dl>
          </div>
        ))}
      </div>
      {piece.oud ? <p className="ro-pc-specs__note">{piece.oud.given.length === 5 ? copy.modelFull : copy.modelPart}</p> : null}
    </section>
  );
}
