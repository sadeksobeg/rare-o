"use client";

import { useMemo, useRef } from "react";
import { StringField } from "@/components/storefront/story/string-field";
import { useStoryGsap } from "@/components/storefront/story/use-story-gsap";

/** Maqam Rast on C3 by position along the string. */
const RAST = [130.81, 146.83, 160.1, 174.61, 196.0, 220.0, 239.9, 261.63];

/**
 * Motion + the signature string for the page opening (PageStage).
 * Lives inside the stage section; animates its siblings by data attributes.
 */
export function StageFx({ rtl }: { rtl: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const strings = useMemo(
    () => [{ y: 0.5, width: 1.2, hz: (x: number) => RAST[Math.min(RAST.length - 1, Math.floor(x * RAST.length))] }],
    []
  );
  const sectionRef = useRef<HTMLElement | null>(null);

  useStoryGsap(sectionRef, ({ gsap }, root) => {
    gsap.to(root.querySelector("[data-stage-media]"), {
      yPercent: 16,
      ease: "none",
      scrollTrigger: { trigger: root, start: "top top", end: "bottom top", scrub: true },
    });
    gsap.to(root.querySelector("[data-stage-copy]"), {
      yPercent: -14,
      opacity: 0.2,
      ease: "none",
      scrollTrigger: { trigger: root, start: "top top", end: "bottom top", scrub: true },
    });
  });

  return (
    <div
      ref={(el) => {
        ref.current = el;
        sectionRef.current = (el?.closest("section") as HTMLElement | null) ?? null;
      }}
      className="ro-stage__string"
    >
      <StringField strings={strings} rtl={rtl} maxAmp={20} className="ro-story-strings absolute inset-0 h-full w-full" />
    </div>
  );
}
