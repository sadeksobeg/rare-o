"use client";

import { useState } from "react";
import { useMotion } from "@/components/motion";
import { cn } from "@/lib/utils";
import type { OfferFrame } from "@/lib/offers/gallery";
import type { Locale } from "@/lib/i18n/config";

/**
 * One offer, several frames. A cut-out sits on the house plate.
 * The change is opacity only, and it stops when motion is reduced.
 */
export function OfferGallery({
  frames,
  title,
  locale = "ar",
  frameClassName,
}: {
  frames: OfferFrame[];
  /** Describes the cover for screen readers; other frames add their number. */
  title: string;
  locale?: Locale;
  frameClassName?: string;
}) {
  const { lite } = useMotion();
  const [index, setIndex] = useState(0);
  const [shown, setShown] = useState(0);
  const [visible, setVisible] = useState(true);
  if (frames.length === 0) return null;
  const safe = Math.min(shown, frames.length - 1);
  const current = frames[safe] ?? frames[0]!;

  function choose(next: number) {
    if (next === index) return;
    setIndex(next);
    if (lite) {
      setShown(next);
      setVisible(true);
      return;
    }
    setVisible(false);
    window.setTimeout(() => {
      setShown(next);
      setVisible(true);
    }, 160);
  }

  return (
    <div className="space-y-3">
      <div
        className={cn(
          "relative overflow-hidden rounded-[18px]",
          current.plate ? "ro-brand-stage aspect-[4/5]" : "aspect-[16/10] bg-[color:var(--rad-surface3,var(--ink-950))]",
          frameClassName
        )}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={current.path}
          alt={
            safe === 0
              ? title
              : locale === "ar"
                ? `${title} — صورة ${safe + 1} من ${frames.length}`
                : `${title} — picture ${safe + 1} of ${frames.length}`
          }
          className={cn(
            "absolute inset-0 size-full transition-opacity duration-200 ease-out motion-reduce:transition-none",
            visible ? "opacity-100" : "opacity-0",
            current.plate ? "object-contain p-6" : "object-cover"
          )}
        />
      </div>
      {frames.length > 1 ? (
        <ul
          className="flex flex-wrap gap-2"
          aria-label={locale === "ar" ? "صور العرض" : "Offer pictures"}
        >
          {frames.map((frame, i) => {
            const selected = i === index;
            return (
              <li key={frame.path}>
              <button
                type="button"
                aria-pressed={selected}
                aria-label={
                  locale === "ar"
                    ? `اعرض الصورة ${i + 1} من ${frames.length}`
                    : `Show picture ${i + 1} of ${frames.length}`
                }
                onClick={() => choose(i)}
                className={cn(
                  "relative size-11 overflow-hidden rounded-[10px] border transition-[border-color,transform,opacity] duration-200 ease-out motion-reduce:transition-none motion-reduce:active:scale-100",
                  frame.plate && "ro-brand-stage",
                  selected
                    ? "border-[color:var(--rad-ac,var(--plum-300))]"
                    : "border-[color:var(--rad-bd,var(--ro-line))] opacity-80",
                  "active:scale-[0.97] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--rad-ac,var(--plum-300))]"
                )}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={frame.path}
                  alt=""
                  className={cn(
                    "size-full",
                    frame.plate ? "object-contain p-1" : "object-cover"
                  )}
                />
              </button>
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}
