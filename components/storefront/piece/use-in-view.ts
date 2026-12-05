"use client";

import { useEffect, useRef, useState } from "react";

/** True once the element has been seen (or while it is, with `live`). */
export function useInView<T extends Element>(opts: { live?: boolean; margin?: string; threshold?: number } = {}) {
  const ref = useRef<T>(null);
  const [seen, setSeen] = useState(false);
  const { live = false, margin = "0px 0px -18% 0px", threshold = 0 } = opts;
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e!.isIntersecting) {
          setSeen(true);
          if (!live) io.disconnect();
        } else if (live) setSeen(false);
      },
      { rootMargin: margin, threshold }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [live, margin, threshold]);
  return [ref, seen] as const;
}
