"use client";

import {
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { StorefrontMotionProvider, type StorefrontMotionMode } from "@/components/storefront/motion/storefront-motion-context";

type NetworkInformationLike = { saveData?: boolean };

function detectLite(): boolean {
  if (typeof window === "undefined") return true;
  const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
  const nav = navigator as Navigator & {
    connection?: NetworkInformationLike;
  };
  return mq.matches || nav.connection?.saveData === true;
}

/**
 * Storefront-wide motion foundation: Lenis smooth scroll + GSAP ScrollTrigger bridge.
 * Lite mode skips Lenis entirely (reduced-motion / Save-Data).
 */
export function StorefrontMotionRoot({ children }: { children: ReactNode }) {
  const [mode, setMode] = useState<StorefrontMotionMode>("lite");

  useEffect(() => {
    const sync = () => setMode(detectLite() ? "lite" : "full");
    sync();
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    if (mode !== "full") {
      document.documentElement.dataset.motion = "lite";
      return;
    }

    document.documentElement.dataset.motion = "full";
    let cancelled = false;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let lenis: any = null;
    let removeTicker: (() => void) | undefined;

    (async () => {
      try {
        const [{ default: Lenis }, gsapMod, stMod] = await Promise.all([
          import("lenis"),
          import("gsap"),
          import("gsap/ScrollTrigger"),
        ]);
        if (cancelled) return;

        const gsap = gsapMod.default;
        const { ScrollTrigger } = stMod;
        gsap.registerPlugin(ScrollTrigger);

        const instance = new Lenis({
          duration: 1.1,
          smoothWheel: true,
          touchMultiplier: 1.1,
        });
        lenis = instance;

        instance.on("scroll", ScrollTrigger.update);

        const onTick = (time: number) => {
          instance.raf(time * 1000);
        };
        gsap.ticker.add(onTick);
        gsap.ticker.lagSmoothing(0);
        removeTicker = () => gsap.ticker.remove(onTick);

        ScrollTrigger.refresh();
      } catch {
        // Lenis/GSAP chunk failed to load — stay on native scroll (Lite).
        if (!cancelled) {
          document.documentElement.dataset.motion = "lite";
        }
      }
    })();

    return () => {
      cancelled = true;
      removeTicker?.();
      lenis?.destroy?.();
      delete document.documentElement.dataset.motion;
    };
  }, [mode]);

  return (
    <StorefrontMotionProvider mode={mode}>
      <div data-storefront-motion={mode} className="contents">
        {children}
      </div>
    </StorefrontMotionProvider>
  );
}
