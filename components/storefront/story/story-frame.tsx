"use client";

import { Fragment, useEffect, useState, type ReactNode } from "react";

/**
 * The chapters compose themselves for a phone or a wide screen when they mount.
 * Crossing that line (a resized window, a rotated tablet, browser zoom) mounts
 * them again, so a scene never stays in the other composition.
 */
export function StoryFrame({ children }: { children: ReactNode }) {
  const [take, setTake] = useState(0);
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 899px)");
    let shown = mq.matches;
    let timer = 0;
    const onChange = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        if (mq.matches === shown) return;
        shown = mq.matches;
        setTake((n) => n + 1);
      }, 180);
    };
    mq.addEventListener("change", onChange);
    return () => {
      window.clearTimeout(timer);
      mq.removeEventListener("change", onChange);
    };
  }, []);
  return <Fragment key={take}>{children}</Fragment>;
}
