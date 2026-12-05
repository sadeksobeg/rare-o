"use client";

import { useEffect, useReducer } from "react";
import { usePathname, useSearchParams } from "next/navigation";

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
  const pathname = usePathname();
  const search = useSearchParams().toString();

  // Thin bar while the next page is on its way (pages arrive whole, no loading screen).
  useEffect(() => {
    delete document.documentElement.dataset.navPending;
  }, [pathname, search]);
  useEffect(() => {
    let timer = 0;
    const onClick = (e: MouseEvent) => {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a");
      if (!a || a.target === "_blank" || a.hasAttribute("download")) return;
      const url = new URL(a.href, window.location.href);
      if (url.origin !== window.location.origin) return;
      if (url.pathname === window.location.pathname && url.search === window.location.search) return;
      document.documentElement.dataset.navPending = "1";
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        delete document.documentElement.dataset.navPending;
      }, 8000);
    };
    window.addEventListener("click", onClick, { capture: true, passive: true });
    return () => {
      delete document.documentElement.dataset.navPending;
      window.clearTimeout(timer);
      window.removeEventListener("click", onClick, { capture: true });
    };
  }, []);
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
