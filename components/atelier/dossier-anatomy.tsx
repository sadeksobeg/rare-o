"use client";

import { useMemo, useState } from "react";
import { OudTeardown, type TeardownChapter } from "@/components/oud3d/oud-teardown";
import type { OudParams } from "@/lib/catalog/oud-geometry";
import type { AtelierPartNote } from "@/lib/atelier/types";
import type { Locale } from "@/lib/i18n/config";

const PARTS = [
  { id: "face", ar: "صدر ووردة", en: "Face & rose", chapter: 0 },
  { id: "bowl", ar: "مقعر", en: "Bowl", chapter: 1 },
  { id: "neck", ar: "زند", en: "Neck", chapter: 2 },
  { id: "head", ar: "بيت مفاتيح", en: "Pegbox", chapter: 2 },
  { id: "strings", ar: "أوتار", en: "Strings", chapter: 3 },
  { id: "bridge", ar: "فرس", en: "Bridge", chapter: 3 },
] as const;

export function DossierAnatomy({
  locale,
  params,
  chapters,
  label,
  partNotes,
  facePending,
  pendingLabel,
}: {
  locale: Locale;
  params: OudParams;
  chapters: TeardownChapter[];
  label: string;
  partNotes: Record<string, AtelierPartNote>;
  facePending: boolean;
  pendingLabel: string;
}) {
  const ar = locale === "ar";
  const [mode, setMode] = useState<"whole" | "apart">("whole");
  const [amount, setAmount] = useState(0);
  const [active, setActive] = useState<string>("face");
  const calm =
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const embedProgress = mode === "whole" ? 0 : Math.max(0.15, amount);
  const step = mode === "whole" ? -1 : Math.max(0, PARTS.find((p) => p.id === active)?.chapter ?? 0);

  const activePart = PARTS.find((p) => p.id === active) ?? PARTS[0]!;
  const note = partNotes[activePart.id];
  const chapter = chapters[activePart.chapter];

  const woodLine = useMemo(() => {
    if (!chapter) return "";
    return chapter.lines.filter(Boolean).join(" · ");
  }, [chapter]);

  return (
    <div className="ro-dossier__anatomy">
      <div>
        <div className="ro-dossier__controls">
          <div className="ro-dossier__seg" role="group" aria-label={ar ? "حالة العرض" : "View mode"}>
            <button
              type="button"
              aria-pressed={mode === "whole"}
              onClick={() => {
                setMode("whole");
                setAmount(0);
              }}
            >
              {ar ? "مكتمل" : "Complete"}
            </button>
            <button
              type="button"
              aria-pressed={mode === "apart"}
              onClick={() => {
                setMode("apart");
                setAmount((a) => (a < 0.2 ? 0.55 : a));
              }}
            >
              {ar ? "مفكَّك" : "Apart"}
            </button>
          </div>
          <label className="flex min-w-[10rem] flex-1 items-center gap-2 text-sm">
            <span className="sr-only">{ar ? "درجة التفكيك" : "Disassembly"}</span>
            <input
              className="ro-dossier__slider"
              type="range"
              min={0}
              max={100}
              value={Math.round(embedProgress * 100)}
              onChange={(e) => {
                const v = Number(e.target.value) / 100;
                setAmount(v);
                setMode(v <= 0.02 ? "whole" : "apart");
              }}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(embedProgress * 100)}
            />
          </label>
        </div>
        <div className="ro-dossier__stage">
          {chapters.length === 0 ? (
            <div className="ro-dossier__skel" aria-hidden />
          ) : (
            <OudTeardown
              params={params}
              chapters={chapters}
              label={label}
              step={step}
              embedProgress={embedProgress}
              idleSpin={!calm && mode === "whole"}
            />
          )}
        </div>
      </div>
      <div>
        <ul className="ro-dossier__parts">
          {PARTS.map((p) => (
            <li key={p.id}>
              <button
                type="button"
                aria-current={active === p.id ? "true" : undefined}
                onClick={() => {
                  setActive(p.id);
                  setMode("apart");
                  setAmount((a) => Math.max(a, 0.35));
                }}
                onFocus={() => setActive(p.id)}
              >
                {ar ? p.ar : p.en}
                {p.id === "face" && facePending ? (
                  <span className="ro-dossier__chip ms-2">{pendingLabel}</span>
                ) : null}
              </button>
            </li>
          ))}
        </ul>
        <div className="ro-dossier__part-card" role="region" aria-live="polite">
          <h3>{ar ? activePart.ar : activePart.en}</h3>
          {woodLine ? <p>{woodLine}</p> : null}
          {note?.soundAr || note?.soundEn ? (
            <p>{ar ? note.soundAr || note.soundEn : note.soundEn || note.soundAr}</p>
          ) : (
            <p>
              {ar
                ? "سطر عن أثر هذا الجزء في الصوت يُضاف من الإدارة."
                : "A short note on this part’s voice can be added in admin."}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
