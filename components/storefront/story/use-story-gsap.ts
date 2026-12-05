"use client";

import { useEffect, type RefObject } from "react";
import { useStorefrontMotion } from "@/components/storefront/motion/storefront-motion-context";

/**
 * Resolves when heavy scene set-up may run without disturbing the opening:
 * after `delay` ms and an idle moment, or at once when `host` is about to be seen.
 */
export function whenCalm(host: HTMLElement, delay: number, isCancelled: () => boolean) {
  return new Promise<void>((resolve) => {
    let done = false;
    const go = () => {
      if (done) return;
      done = true;
      io.disconnect();
      window.clearTimeout(timer);
      resolve();
    };
    const io = new IntersectionObserver(([e]) => e.isIntersecting && go(), { rootMargin: "60% 0px" });
    const timer = window.setTimeout(() => {
      if (isCancelled() || !("requestIdleCallback" in window)) return go();
      window.requestIdleCallback(go, { timeout: 2500 });
    }, delay);
    // The first scene is within that margin from the start: look only once the
    // opening has played.
    window.setTimeout(() => {
      if (!done) io.observe(host);
    }, 1800);
  });
}

/* eslint-disable @typescript-eslint/no-explicit-any */
export type StoryGsap = { gsap: any; ScrollTrigger: any };

/**
 * Pins the chapter's [data-pin] scene with native `position: sticky` instead of
 * ScrollTrigger's fixed-position swap: no layout shift at either edge and no
 * jump on touch, where scrolling runs ahead of the main thread.
 * Returns the matching ScrollTrigger `end` and a cleanup.
 */
export function stickyScene(ScrollTrigger: any, root: HTMLElement, length: (viewport: number) => number) {
  const scene = root.querySelector<HTMLElement>("[data-pin]");
  // clientHeight of the document, not innerHeight: steady while a phone's
  // address bar slides in and out.
  const run = () => Math.round(length(document.documentElement.clientHeight));
  const apply = () => {
    if (scene) root.style.height = `${scene.offsetHeight + run()}px`;
  };
  if (scene) {
    scene.style.position = "sticky";
    scene.style.top = "0px";
  }
  apply();
  ScrollTrigger.addEventListener("refreshInit", apply);
  return {
    end: () => `+=${run()}`,
    release: () => {
      ScrollTrigger.removeEventListener("refreshInit", apply);
      root.style.height = "";
      if (scene) {
        scene.style.position = "";
        scene.style.top = "";
      }
    },
  };
}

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
