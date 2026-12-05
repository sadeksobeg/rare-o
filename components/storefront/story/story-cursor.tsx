"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Desktop-only cursor ring that follows the pointer and names what an element
 * does (`data-cursor="play|touch|view|drag"`). The native cursor stays visible.
 * Off for touch, coarse pointers and reduced motion.
 */
export function StoryCursor({ labels }: { labels: Record<string, string> }) {
  const ring = useRef<HTMLDivElement>(null);
  const [label, setLabel] = useState("");
  const [on, setOn] = useState(false);

  useEffect(() => {
    const fine = window.matchMedia("(pointer: fine)").matches;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!fine || reduce) return;
    const el = ring.current;
    if (!el) return;
    setOn(true);
    let x = -100;
    let y = -100;
    let tx = -100;
    let ty = -100;
    let raf = 0;
    let running = false;
    const step = () => {
      x += (tx - x) * 0.22;
      y += (ty - y) * 0.22;
      el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
      if (Math.abs(tx - x) + Math.abs(ty - y) > 0.3) raf = requestAnimationFrame(step);
      else running = false;
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      tx = e.clientX;
      ty = e.clientY;
      const t = (e.target as Element | null)?.closest?.("[data-cursor]");
      const key = t?.getAttribute("data-cursor") ?? "";
      setLabel((cur) => (cur === key ? cur : key));
      if (!running) {
        running = true;
        raf = requestAnimationFrame(step);
      }
    };
    const onLeave = () => setLabel("");
    window.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("pointerleave", onLeave);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  return (
    <div ref={ring} hidden={!on} className={`ro-story-cursor ${label ? "is-active" : ""}`} aria-hidden>
      <span>{label ? labels[label] ?? "" : ""}</span>
    </div>
  );
}
