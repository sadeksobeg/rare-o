"use client";

import { useEffect, useReducer } from "react";

const EVERY_MS = 90;
const FOR_MS = 5000;

/**
 * After a tap, a soft navigation whose data arrives quickly can stay suspended
 * until some unrelated update happens (a lost wake-up in the router's
 * transition; reproduced on the catalogue filters with Next 15.5). A few empty
 * updates after each interaction make the result appear as soon as it is here.
 */
export function NavPing() {
  const [, ping] = useReducer((n: number) => n + 1, 0);
  useEffect(() => {
    let timer = 0;
    let until = 0;
    const tick = () => {
      ping();
      timer = performance.now() < until ? window.setTimeout(tick, EVERY_MS) : 0;
    };
    const wake = () => {
      until = performance.now() + FOR_MS;
      if (!timer) timer = window.setTimeout(tick, EVERY_MS);
    };
    const events = ["click", "change", "submit", "popstate"] as const;
    for (const e of events) window.addEventListener(e, wake, { capture: true, passive: true });
    return () => {
      window.clearTimeout(timer);
      for (const e of events) window.removeEventListener(e, wake, { capture: true });
    };
  }, []);
  return null;
}
