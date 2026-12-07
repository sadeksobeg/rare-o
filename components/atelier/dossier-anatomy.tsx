"use client";

import { useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { OudTeardown, type TeardownChapter } from "@/components/oud3d/oud-teardown";
import type { OudParams } from "@/lib/catalog/oud-geometry";
import type { PieceCopy } from "@/lib/storefront/piece-copy";

/**
 * PDP-grade anatomy — same ro-sc__anatomy / ro-td surfaces as the storefront piece showcase.
 */
export function DossierAnatomy({
  rtl,
  params,
  chapters,
  label,
  copy,
}: {
  rtl: boolean;
  params: OudParams;
  chapters: TeardownChapter[];
  label: string;
  copy: PieceCopy;
}) {
  const [step, setStep] = useState(-1);
  const swipe = useRef<{ x: number; y: number } | null>(null);

  const goStep = (s: number) =>
    setStep(Math.max(-1, Math.min(chapters.length - 1, s)));

  const swipeStart = (e: React.PointerEvent) => {
    if (e.pointerType === "mouse") return;
    swipe.current = { x: e.clientX, y: e.clientY };
  };
  const swipeEnd = (e: React.PointerEvent) => {
    const s = swipe.current;
    swipe.current = null;
    if (!s) return;
    const dx = e.clientX - s.x;
    if (Math.abs(dx) < 44 || Math.abs(dx) < Math.abs(e.clientY - s.y) * 1.4) return;
    goStep(step + ((rtl ? dx > 0 : dx < 0) ? 1 : -1));
  };

  const chapter = step >= 0 ? chapters[step] : null;
  const Prev = ChevronLeft;
  const Next = ChevronRight;

  if (chapters.length === 0) {
    return (
      <div className="ro-dossier__anatomy-skel" aria-busy="true" aria-label={label} />
    );
  }

  return (
    <div className="ro-dossier__anatomy-frame ro-sc">
      <div
        className="ro-sc__panel ro-sc__anatomy ro-dossier__anatomy-panel"
        role="region"
        aria-label={label}
      >
        <OudTeardown
          params={params}
          chapters={chapters}
          label={label}
          step={step}
        />
        <div
          className="ro-sc__sheet"
          onPointerDown={swipeStart}
          onPointerUp={swipeEnd}
          onPointerCancel={() => {
            swipe.current = null;
          }}
        >
          <div className="ro-sc__story" aria-live="polite">
            <p className="ro-sc__kicker">
              {chapter ? (
                <bdi dir="ltr">
                  {String(step + 1).padStart(2, "0")} /{" "}
                  {String(chapters.length).padStart(2, "0")}
                </bdi>
              ) : (
                copy.anatomyKicker
              )}
            </p>
            <h3 key={`t${step}`}>
              {chapter ? chapter.title : copy.anatomyWhole}
            </h3>
            <p key={`l${step}`}>
              {chapter ? chapter.lines.join(" · ") : copy.anatomyHow}
            </p>
          </div>
          <div className="ro-sc__steps">
            <button
              type="button"
              className="ro-sc__round"
              onClick={() => goStep(step - 1)}
              disabled={step < 0}
              aria-label={copy.prev}
            >
              <Prev className="size-5" strokeWidth={1.5} aria-hidden />
            </button>
            <div className="ro-sc__chips" role="group" aria-label={copy.anatomy}>
              <button
                type="button"
                aria-pressed={step === -1}
                onClick={() => goStep(-1)}
              >
                {copy.anatomyWholeShort}
              </button>
              {chapters.map((c, i) => (
                <button
                  key={c.title}
                  type="button"
                  aria-pressed={step === i}
                  onClick={() => goStep(i)}
                >
                  {c.title}
                </button>
              ))}
            </div>
            <div className="ro-sc__dots" role="group" aria-label={copy.anatomy}>
              {[-1, ...chapters.map((_, i) => i)].map((i) => (
                <button
                  key={i}
                  type="button"
                  aria-pressed={step === i}
                  aria-label={
                    i < 0 ? copy.anatomyWholeShort : chapters[i]!.title
                  }
                  onClick={() => goStep(i)}
                >
                  <span aria-hidden />
                </button>
              ))}
            </div>
            <button
              type="button"
              className="ro-sc__round"
              onClick={() => goStep(step + 1)}
              disabled={step >= chapters.length - 1}
              aria-label={copy.next}
            >
              <Next className="size-5" strokeWidth={1.5} aria-hidden />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}