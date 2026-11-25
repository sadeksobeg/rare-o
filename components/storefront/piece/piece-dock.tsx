"use client";

import { useEffect, useState, type ReactNode } from "react";

/** The purchase bar: steps in once the main button has scrolled away, steps out at the footer. */
export function PieceDock({ image, name, children }: { image: string | null; name: string; children: ReactNode }) {
  const [on, setOn] = useState(false);
  useEffect(() => {
    const cta = document.getElementById("pdp-cta");
    const end = document.querySelector("[data-piece-end]");
    let past = false;
    let ended = false;
    const ios: IntersectionObserver[] = [];
    if (cta) {
      const io = new IntersectionObserver(([e]) => {
        past = !e!.isIntersecting && e!.boundingClientRect.top < 0;
        setOn(past && !ended);
      });
      io.observe(cta);
      ios.push(io);
    }
    if (end) {
      const io = new IntersectionObserver(([e]) => {
        ended = e!.isIntersecting || e!.boundingClientRect.top < 0;
        setOn(past && !ended);
      });
      io.observe(end);
      ios.push(io);
    }
    return () => ios.forEach((i) => i.disconnect());
  }, []);
  return (
    <div className="ro-pc-dock" data-on={on || undefined} inert={!on || undefined}>
      {image ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={image} alt="" loading="lazy" decoding="async" />
      ) : null}
      <p className="ro-pc-dock__name">{name}</p>
      {children}
    </div>
  );
}
