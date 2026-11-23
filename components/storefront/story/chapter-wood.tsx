"use client";

import { useRef, useState } from "react";
import type { StoryCopy } from "@/lib/storefront/story-copy";
import { stickyScene, useStoryGsap } from "@/components/storefront/story/use-story-gsap";
import { ChapterMark, Words } from "@/components/storefront/story/story-bits";
import { WoodGL, type WoodGLHandle, type WoodSpecies } from "@/components/storefront/story/wood-gl";

/** Poly Haven CC0 veneers (docs/storefront/STORY-CREDITS.md), graded to a lacquered finish. */
const SPECIES: WoodSpecies[] = [
  { key: "rosewood", tex: "/story/wood/rosewood.webp", normal: "/story/wood/rosewood-normal.webp", gamma: 0.95, tint: [1.2, 1.08, 1.0] },
  { key: "walnut", tex: "/story/wood/walnut.webp", normal: "/story/wood/walnut-normal.webp", gamma: 1.45, tint: [0.98, 0.7, 0.5] },
  { key: "mahogany", tex: "/story/wood/mahogany.webp", normal: "/story/wood/mahogany-normal.webp", gamma: 0.95, tint: [1.18, 1.05, 1.0] },
  { key: "ebony", tex: "/story/wood/ebony.webp", normal: "/story/wood/ebony-normal.webp", gamma: 1.7, tint: [0.72, 0.6, 0.56] },
]

/** Scroll progress where each species is fully in view (after the opening reveal). */
const STOPS = [0.3, 0.5, 0.7, 0.9];

export function ChapterWood({ copy }: { copy: StoryCopy }) {
  const ref = useRef<HTMLElement>(null);
  const gl = useRef<WoodGLHandle>(null);
  const trigger = useRef<{ start: number; end: number } | null>(null);
  const [active, setActive] = useState(0);
  const c = copy.chapters.wood;

  const cinematic = useStoryGsap(ref, ({ gsap, ScrollTrigger }, root) => {
    const scene = stickyScene(ScrollTrigger, root, (vh) => vh * 3.8);
    // Phones open straight onto the full board; a slit reads as a stray box there.
    const from = window.matchMedia("(max-width: 899px)").matches ? 1 : 0;
    const state = { reveal: from, zoom: 1, species: 0 };
    const push = () => {
      gl.current?.setReveal(state.reveal);
      gl.current?.setZoom(state.zoom);
      gl.current?.setSpecies(state.species);
      const idx = Math.round(state.species);
      setActive((cur) => (cur === idx ? cur : idx));
    };
    const tl = gsap.timeline({
      onUpdate: push,
      scrollTrigger: {
        trigger: root,
        start: "top top",
        end: scene.end,
        scrub: 0.9,
        onRefresh: (self: { start: number; end: number }) => {
          trigger.current = { start: self.start, end: self.end };
        },
      },
    });
    tl.to(state, { reveal: 1, duration: 0.22, ease: "power2.inOut" }, 0)
      .to(state, { zoom: 1.9, duration: 1, ease: "none" }, 0)
      .fromTo(
        root.querySelectorAll("[data-word]"),
        { opacity: 0.4 },
        { opacity: 1, stagger: 0.012, duration: 0.08 },
        0.12
      )
      .fromTo(root.querySelector("[data-species-panel]"), { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.08 }, 0.22);
    // species tour
    STOPS.slice(1).forEach((stop, i) => {
      tl.to(state, { species: i + 1, duration: 0.1, ease: "power1.inOut" }, stop - 0.1);
    });
    push();
    return scene.release;
  });

  const jump = (i: number) => {
    const t = trigger.current;
    if (cinematic && t) {
      window.scrollTo({ top: t.start + (t.end - t.start) * STOPS[i], behavior: "smooth" });
    } else {
      setActive(i);
      gl.current?.setSpecies(i);
    }
  };

  const sp = c.species[active];

  return (
    <section ref={ref} id="story" aria-labelledby="story-wood" className="ro-story-dark relative">
      <div data-pin className="relative flex min-h-[100svh] items-center overflow-hidden">
        <WoodGL ref={gl} species={SPECIES} className="ro-story-wood absolute inset-0" />
        <div className="absolute inset-0" data-cursor="touch" aria-hidden />
        <div className="ro-story-wood-shade pointer-events-none absolute inset-0" aria-hidden />

        <div className="pointer-events-none relative mx-auto grid w-full max-w-[1440px] gap-12 px-5 py-24 md:grid-cols-12 md:px-10">
          <div className="md:col-span-7">
            <ChapterMark n={c.n} label={c.label} id="story-wood" />
            <p className="ro-story-statement mt-8 max-w-[20ch]">
              <Words text={c.line} />
            </p>
          </div>

          <div data-species-panel className="pointer-events-auto self-end md:col-span-4 md:col-start-9">
            <p className="ro-story-hint">{c.pick}</p>
            <div aria-live="polite" className="mt-5 min-h-40">
              <p key={sp.name} className="ro-story-species ro-story-swap">
                {sp.name}
                <span className="ro-story-species__latin">
                  <bdi dir="ltr">{sp.latin}</bdi>
                </span>
              </p>
              <p key={`${sp.name}-l`} className="ro-story-lede ro-story-swap mt-3">
                {sp.line}
              </p>
            </div>
            <div role="group" aria-label={c.pick} className="mt-6 grid grid-cols-4 gap-2">
              {c.species.map((s, i) => (
                <button
                  key={s.name}
                  type="button"
                  aria-pressed={active === i}
                  onClick={() => jump(i)}
                  className={`ro-story-swatch ${active === i ? "is-on" : ""}`}
                >
                  <span
                    className="ro-story-swatch__chip"
                    style={{
                      backgroundImage: `url(${SPECIES[i].tex.replace(".webp", "-1k.webp")})`,
                      filter: `brightness(${((1 / SPECIES[i].gamma) * 1.25).toFixed(2)}) sepia(.25)`,
                    }}
                    aria-hidden
                  />
                  <span className="ro-story-swatch__name">{s.name}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
