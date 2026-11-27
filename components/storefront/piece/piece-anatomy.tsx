"use client";

import { useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { OudPart } from "@/components/oud3d/build-oud";
import { OudViewer, type OudDim, type OudPose, type OudViewerHandle } from "@/components/oud3d/oud-viewer";
import { OudTeardown, type TeardownChapter } from "@/components/oud3d/oud-teardown";
import { soundHoles } from "@/lib/catalog/oud-geometry";
import type { Piece } from "@/lib/catalog/piece";
import type { PieceCopy } from "@/lib/storefront/piece-copy";

const PART: Record<string, OudPart | null> = {
  face: "face",
  back: "back",
  pegs: "pegs",
  fingerboard: "fingerboard",
  bridge: "bridge",
  standardNeck: "neck",
  finish: "back",
};
const DIM: Record<string, OudDim["key"]> = {
  faceWidth: "W",
  faceDepth: "D",
  faceLength: "L",
  neckLength: "N",
  stringLength: "S",
};
/** The angle each thing is best seen from. */
const SEEN: Record<string, OudPose> = {
  face: "face",
  back: "back",
  pegs: "three",
  fingerboard: "face",
  bridge: "face",
  standardNeck: "three",
  finish: "back",
  faceWidth: "face",
  faceDepth: "side",
  faceLength: "face",
  neckLength: "face",
  stringLength: "face",
};

/** Anatomy: the oud built from the figures of this very piece; every figure answers on the model. */
export function PieceAnatomy({ piece, copy }: { piece: Piece; copy: PieceCopy }) {
  const viewer = useRef<OudViewerHandle>(null);
  const [on, setOn] = useState<string | null>(null);
  const [pose, setPose] = useState<OudPose | null>("three");
  const [compare, setCompare] = useState(false);
  const [dimsOn, setDimsOn] = useState(true);
  if (piece.specs.length === 0 || !piece.oud) return null;

  const dims: OudDim[] = piece.specs
    .filter((s) => DIM[s.key] && piece.oud!.given.includes(DIM[s.key]!))
    .map((s) => ({ key: DIM[s.key]!, text: s.value }));
  const go = (p: OudPose) => {
    setPose(p);
    viewer.current?.pose(p);
  };
  const choose = (key: string) => {
    if (on === key) {
      setOn(null);
      return;
    }
    setOn(key);
    const p = SEEN[key];
    if (p) go(p);
  };
  const poses: [OudPose, string][] = [
    ["three", copy.poseThree],
    ["face", copy.poseFace],
    ["side", copy.poseSide],
    ["back", copy.poseBack],
    ["apart", copy.poseApart],
  ];
  const val = (k: string) => piece.specs.find((s) => s.key === k)?.value;
  const join = (...xs: (string | undefined | false)[]) => xs.filter(Boolean).join(" · ");
  const tag = (name: string, wood?: string) => (wood ? `${name} · ${wood}` : name);
  const chapters: TeardownChapter[] = [
    {
      title: copy.tdFace,
      lines: [copy.tdFaceLine, join(val("face"), val("faceWidth") && val("faceLength") && `${val("faceWidth")} × ${val("faceLength")}`)].filter(Boolean),
      labels: [
        { at: "face", text: tag(copy.tdFace, val("face")) },
        { at: "rose", text: `${copy.tdRose} · ⌀ ${Math.round(soundHoles(piece.oud).main.r * 2)} ${copy.mm}` },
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
        .map(([at, name, v]) => ({ at, text: `${name} ${v}` })),
    },
  ];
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
    <div className="ro-pc-anatomy ro-story-dark">
    <OudTeardown
      params={piece.oud}
      chapters={chapters}
      label={`${copy.anatomy}: ${piece.name}`}
      heading={
        <header className="ro-td__head">
          <h2 id="piece-anatomy" className="ro-pc-h2">
            {copy.anatomy}
          </h2>
          <p className="ro-story-lede">{copy.tdLead}</p>
        </header>
      }
    />
    <section className="ro-pc-anat" aria-labelledby="piece-explore">
      <header className="ro-pc-anat__head">
        <h3 id="piece-explore" className="ro-pc-h2 ro-pc-h2--sm">
          {copy.tdExplore}
        </h3>
        <p className="ro-story-lede">{copy.anatomyLead}</p>
      </header>

      <div className="ro-pc-anat__stage">
        <OudViewer
          ref={viewer}
          params={piece.oud}
          dims={dims}
          showDims={dimsOn}
          focus={on ? (PART[on] ?? null) : null}
          focusDim={on ? (DIM[on] ?? null) : null}
          compare={compare}
          label={`${copy.anatomy}: ${piece.name}`}
          onPose={(p) => {
            setPose(p);
            setOn(null);
          }}
        />
        <div className="ro-pc-anat__poses" role="group" aria-label={copy.poses}>
          <button type="button" className="turn" aria-label={copy.turnLeft} onClick={() => viewer.current?.nudge(-0.6)}>
            <ChevronLeft className="size-4" strokeWidth={1.75} aria-hidden />
          </button>
          {poses.map(([p, label]) => (
            <button
              key={p}
              type="button"
              aria-pressed={pose === p}
              onClick={() => {
                setOn(null);
                go(p);
              }}
            >
              {label}
            </button>
          ))}
          <button type="button" className="turn" aria-label={copy.turnRight} onClick={() => viewer.current?.nudge(0.6)}>
            <ChevronRight className="size-4" strokeWidth={1.75} aria-hidden />
          </button>
        </div>
      </div>

      <div className="ro-pc-anat__copy">
        <div className="ro-pc-anat__list">
        {groups.map((g) => (
          <div key={g.title} className="ro-pc-anat__group">
            <h3>{g.title}</h3>
            <ul>
              {g.rows.map((s) => (
                <li key={s.key}>
                  <button type="button" aria-pressed={on === s.key} onClick={() => choose(s.key)}>
                    <span>{s.label}</span>
                    <b>{s.value}</b>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ))}
        </div>
        <div className="ro-pc-anat__opts">
          {dims.length ? (
            <label>
              <input type="checkbox" checked={dimsOn} onChange={(e) => setDimsOn(e.target.checked)} /> {copy.showDims}
            </label>
          ) : null}
          <label>
            <input
              type="checkbox"
              checked={compare}
              onChange={(e) => {
                setCompare(e.target.checked);
                if (e.target.checked) go("face");
              }}
            />{" "}
            {copy.compare}
          </label>
        </div>
        <p className="ro-pc-anat__note">{piece.oud.given.length === 5 ? copy.modelFull : copy.modelPart}</p>
      </div>
    </section>
    </div>
  );
}
