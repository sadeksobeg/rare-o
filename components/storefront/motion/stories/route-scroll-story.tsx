"use client";

import {
  useEffect,
  useRef,
  type ReactNode,
} from "react";
import { useStoryContext } from "@/components/storefront/motion/storefront-motion-context";
import { scrubScene } from "@/components/storefront/motion/scrub-scene";

/**
 * Generic per-route scroll story driven by data-story hooks inside children.
 * story="catalog" | "product" | "offers" | "cart" | "shipping" | "contact"
 */
export function RouteScrollStory({
  story,
  children,
}: {
  story: string;
  children: ReactNode;
}) {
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
        const section = root.querySelector<HTMLElement>(
          `[data-story="${story}"]`
        );
        const head = root.querySelector<HTMLElement>("[data-story-route-head]");
        const media = root.querySelectorAll<HTMLElement>(
          "[data-story-route-media]"
        );
        const items = root.querySelectorAll<HTMLElement>(
          "[data-story-route-item], [data-story-latest-item], [data-story-collections-item]"
        );
        const panel = root.querySelector<HTMLElement>(
          "[data-story-route-panel]"
        );
        const trigger = section ?? root;

        if (head) {
          scrubScene(gsap, head, { y: 40, opacity: 0 }, trigger, {
            start: "top 85%",
            end: "top 48%",
          });
        }
        if (media.length) {
          media.forEach((el) => {
            gsap.fromTo(
              el,
              { yPercent: 10, scale: 1.06 },
              {
                yPercent: 0,
                scale: 1,
                ease: "none",
                scrollTrigger: {
                  trigger: el,
                  start: "top 90%",
                  end: "top 35%",
                  scrub: 0.75,
                },
              }
            );
          });
        }
        if (items.length) {
          scrubScene(gsap, items, { y: 48, opacity: 0 }, trigger, {
            start: "top 78%",
            end: "top 28%",
            stagger: 0.08,
            scrub: 0.7,
          });
        }
        if (panel) {
          scrubScene(gsap, panel, { y: 36, opacity: 0 }, trigger, {
            start: "top 70%",
            end: "top 40%",
          });
        }

        ScrollTrigger.refresh();
      }, root);

      cleanup = () => ctx.revert();
    })();

    return () => {
      cancelled = true;
      cleanup?.();
    };
  }, [cinematic, story]);

  return (
    <div ref={rootRef} data-route-story={story}>
      {children}
    </div>
  );
}
