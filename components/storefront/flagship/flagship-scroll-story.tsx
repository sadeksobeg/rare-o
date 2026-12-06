"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { useStoryContext } from "@/components/storefront/motion/storefront-motion-context";
import { scrubScene } from "@/components/storefront/motion/scrub-scene";

/** Flagship homepage scroll director — scene-aware, Lenis-compatible. */
export function FlagshipScrollStory({ children }: { children: ReactNode }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const { cinematic } = useStoryContext();

  useEffect(() => {
    const root = rootRef.current;
    if (!root || !cinematic) return;

    let cancelled = false;
    let cleanup: (() => void) | undefined;

    (async () => {
      const gsapMod = await import("gsap");
      const stMod = await import("gsap/ScrollTrigger");
      if (cancelled) return;
      const gsap = gsapMod.default;
      const { ScrollTrigger } = stMod;
      gsap.registerPlugin(ScrollTrigger);

      const ctx = gsap.context(() => {
        const presence = root.querySelector('[data-story="presence"]');
        const photo = root.querySelector("[data-story-presence-photo]");
        const logo = root.querySelector("[data-story-presence-logo]");
        const copy = root.querySelector("[data-story-presence-copy]");

        if (presence && photo) {
          gsap.fromTo(
            photo,
            { scale: 1.08 },
            {
              scale: 1,
              ease: "none",
              scrollTrigger: {
                trigger: presence,
                start: "top top",
                end: "bottom top",
                scrub: 0.7,
              },
            }
          );
        }
        if (presence && logo) {
          gsap.fromTo(
            logo,
            { y: 0, opacity: 1 },
            {
              y: 48,
              opacity: 0.25,
              ease: "none",
              scrollTrigger: {
                trigger: presence,
                start: "top top",
                end: "+=90%",
                scrub: 0.8,
              },
            }
          );
        }
        if (presence && copy) {
          gsap.fromTo(
            copy,
            { y: 0, opacity: 1 },
            {
              y: -60,
              opacity: 0.15,
              ease: "none",
              scrollTrigger: {
                trigger: presence,
                start: "top top",
                end: "+=90%",
                scrub: 0.8,
              },
            }
          );
        }

        const scenes = [
          "anatomy",
          "material",
          "making",
          "resonance",
          "collection",
          "accessories",
          "house",
          "finale",
        ];
        scenes.forEach((name) => {
          const section = root.querySelector(`[data-story="${name}"]`);
          if (!section) return;
          const targets = section.querySelectorAll(
            `[data-story-${name}-head], [data-story-${name}-copy], [data-story-${name}-grid], [data-story-${name}-media], [data-story-${name}-stage], [data-story-${name}-lines], [data-story-${name}-logo]`
          );
          if (targets.length) {
            scrubScene(
              gsap,
              targets,
              { y: 48, opacity: 0 },
              section,
              { start: "top 82%", end: "top 42%", scrub: 0.55, stagger: 0.06 }
            );
          }
        });

        ScrollTrigger.refresh();
      }, root);

      cleanup = () => ctx.revert();
    })();

    return () => {
      cancelled = true;
      cleanup?.();
    };
  }, [cinematic]);

  return (
    <div ref={rootRef} data-home-story="flagship">
      {children}
    </div>
  );
}
