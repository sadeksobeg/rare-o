"use client";

import { useRef, useState } from "react";
import { Box, Home, Hammer, Route } from "lucide-react";
import { useStoryGsap } from "@/components/storefront/story/use-story-gsap";

const ICONS = [Hammer, Box, Route, Home];

export type JourneyStop = { t: string; d: string };

/**
 * Shipping: workshop → case → road → door. The path draws with scroll and a
 * glowing point travels along it, lighting each station as it passes.
 */
export function ShippingJourney({ title, stops }: { title: string; stops: JourneyStop[] }) {
  const ref = useRef<HTMLElement>(null);
  const [reached, setReached] = useState(stops.length); // lite / no-JS: all lit

  useStoryGsap(ref, ({ gsap }, root) => {
    setReached(0);
    const mm = gsap.matchMedia();
    mm.add({ wide: "(min-width: 900px)", narrow: "(max-width: 899px)" }, (ctx: { conditions: { wide: boolean } }) => {
      const path = root.querySelector<SVGPathElement>(ctx.conditions.wide ? "[data-path-wide]" : "[data-path-narrow]");
      const dot = root.querySelector<HTMLElement>("[data-dot]");
      const svg = path?.ownerSVGElement;
      if (!path || !dot || !svg) return;
      const len = path.getTotalLength();
      path.style.strokeDasharray = `${len}`;
      const state = { p: 0 };
      gsap.to(state, {
        p: 1,
        ease: "none",
        scrollTrigger: {
          trigger: root,
          start: "top 65%",
          end: "bottom 70%",
          scrub: 0.6,
        },
        onUpdate: () => {
          path.style.strokeDashoffset = `${len * (1 - state.p)}`;
          const pt = path.getPointAtLength(len * state.p);
          const box = svg.getBoundingClientRect();
          const vb = svg.viewBox.baseVal;
          const host = root.querySelector<HTMLElement>("[data-route]")!.getBoundingClientRect();
          const mirrored = ctx.conditions.wide && document.documentElement.dir === "rtl";
          const fx = pt.x / vb.width;
          const x = box.left - host.left + (mirrored ? 1 - fx : fx) * box.width;
          const y = box.top - host.top + (pt.y / vb.height) * box.height;
          dot.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
          const r = Math.min(stops.length, Math.floor(state.p * stops.length + 0.15));
          setReached((cur) => (cur === r ? cur : r));
        },
      });
    });
    return () => {
      mm.revert();
      setReached(stops.length);
    };
  });

  return (
    <section ref={ref} aria-label={title} className="ro-bleed ro-story-dark ro-journey">
      <div className="mx-auto w-full max-w-[1440px] px-5 py-20 md:px-10 md:py-28">
        <p className="ro-story-kicker">{title}</p>
        <div data-route className="relative mt-12">
          {/* wide: a wave across; narrow: a line down the start edge */}
          <svg viewBox="0 0 1200 140" preserveAspectRatio="none" className="ro-journey__svg hidden min-[900px]:block rtl:-scale-x-100" aria-hidden>
            <path className="ro-journey__ghost" d="M40 70 C 220 -10, 380 150, 600 70 S 980 -10, 1160 70" />
            <path data-path-wide className="ro-journey__line" d="M40 70 C 220 -10, 380 150, 600 70 S 980 -10, 1160 70" />
          </svg>
          <svg viewBox="0 0 40 1000" preserveAspectRatio="none" className="ro-journey__svg ro-journey__svg--v min-[900px]:hidden" aria-hidden>
            <path className="ro-journey__ghost" d="M20 10 C 34 260, 6 520, 20 990" />
            <path data-path-narrow className="ro-journey__line" d="M20 10 C 34 260, 6 520, 20 990" />
          </svg>
          <span data-dot className="ro-journey__dot" aria-hidden />

          <ol className="ro-journey__stops">
            {stops.map((s, i) => {
              const Icon = ICONS[i % ICONS.length];
              return (
                <li key={s.t} className={`ro-journey__stop ${reached > i ? "is-lit" : ""}`}>
                  <span className="ro-journey__icon">
                    <Icon className="size-5" strokeWidth={1.5} aria-hidden />
                  </span>
                  <p className="ro-journey__n" aria-hidden>
                    <bdi dir="ltr">{String(i + 1).padStart(2, "0")}</bdi>
                  </p>
                  <h3 className="ro-journey__t">{s.t}</h3>
                  <p className="ro-journey__d">{s.d}</p>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </section>
  );
}
