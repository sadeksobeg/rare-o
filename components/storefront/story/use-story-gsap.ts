"use client";

import { useEffect, type RefObject } from "react";
import { useStorefrontMotion } from "@/components/storefront/motion/storefront-motion-context";

/* eslint-disable @typescript-eslint/no-explicit-any */
export type StoryGsap = { gsap: any; ScrollTrigger: any };

/**
 * Runs a GSAP setup scoped to `ref` only in cinematic mode (no reduced motion,
 * no Save-Data). Everything created inside is reverted on unmount.
 */
export function useStoryGsap(
  ref: RefObject<HTMLElement | null>,
  setup: (api: StoryGsap, root: HTMLElement) => void | (() => void),
  deps: unknown[] = []
) {
  const { cinematic } = useStorefrontMotion();

  useEffect(() => {
    const root = ref.current;
    if (!cinematic || !root) return;
    let cancelled = false;
    let ctx: any = null;
    let extraCleanup: void | (() => void);

    (async () => {
      const [gsapMod, stMod] = await Promise.all([
        import("gsap"),
        import("gsap/ScrollTrigger"),
      ]);
      if (cancelled) return;
      const gsap = gsapMod.default;
      const { ScrollTrigger } = stMod;
      gsap.registerPlugin(ScrollTrigger);
      root.dataset.storyLive = "1";
      ctx = gsap.context(() => {
        extraCleanup = setup({ gsap, ScrollTrigger }, root);
      }, root);
      ScrollTrigger.refresh();
    })();

    return () => {
      cancelled = true;
      if (typeof extraCleanup === "function") extraCleanup();
      ctx?.revert();
      delete root.dataset.storyLive;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cinematic, ...deps]);

  return cinematic;
}
