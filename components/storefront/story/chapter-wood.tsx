"use client";

import { useRef, useState } from "react";
import type { StoryCopy } from "@/lib/storefront/story-copy";
import { stickyScene, useStoryGsap } from "@/components/storefront/story/use-story-gsap";
import { ChapterMark, Words } from "@/components/storefront/story/story-bits";
import { WoodGL, type WoodGLHandle, type WoodSpecies } from "@/components/storefront/story/wood-gl";

/** Poly Haven CC0 veneers (docs/storefront/STORY-CREDITS.md), graded to a lacquered finish. */
const SPECIES: WoodSpecies[] = [
  { key: "rosewood", tex: "/story/wood/rosewood.webp", normal: "/story/wood/rosewood-normal.webp", across: false, gamma: 0.95, tint: [1.2, 1.08, 1.0] },
  { key: "walnut", tex: "/story/wood/walnut.webp", normal: "/story/wood/walnut-normal.webp", across: true, gamma: 1.75, tint: [1.14, 0.71, 0.46] },
  { key: "mahogany", tex: "/story/wood/mahogany.webp", normal: "/story/wood/mahogany-normal.webp", across: true, gamma: 0.95, tint: [1.18, 1.05, 1.0] },
  { key: "ebony", tex: "/story/wood/ebony.webp", normal: "/story/wood/ebony-normal.webp", across: true, gamma: 1.35, tint: [0.5, 0.4, 0.36] },
];
const CHIP = ["#f4c4a8", "#c08a58", "#eaa080", "#6b5248"];

/** Scroll progress where each species stands in front. */
const STOPS = [0.28, 0.44, 0.6, 0.76];
const CUT = 0.8;

export function ChapterWood({ copy, locale }: { copy: StoryCopy; locale: string }) {
  const ref = useRef<HTMLElement>(null);
  const gl = useRef<WoodGLHandle>(null);
  const trigger = useRef<{ start: number; end: number } | null>(null);
  const [active, setActive] = useState(0);
  const c = copy.chapters.wood;

  const cinematic = useStoryGsap(ref, ({ gsap, ScrollTrigger }, root) => {
    const scene = stickyScene(ScrollTrigger, root, (vh) => vh * 4.4);
    const q = (s: string) => root.querySelector(s);
    const state = { open: 0, species: 0, cut: 0 };
    const push = () => {
      gl.current?.setOpen(state.open);
      gl.current?.setSpecies(state.species);
      gl.current?.setCut(state.cut);
      const idx = Math.round(state.species);
      setActive((cur) => (cur === idx ? cur : idx));
    };
    // The room is already there, unlit, while the chapter slides in.
    gsap.fromTo(
      q("[data-wood-room]"),
      { opacity: 0 },
      { opacity: 1, ease: "none", scrollTrigger: { trigger: root, start: "top 85%", end: "top 15%", scrub: true } }
    );
    const tl = gsap.timeline({
      onUpdate: push,
      scrollTrigger: {
        trigger: root,
        start: "top top",
        end: scene.end,
        scrub: 0.8,
        onRefresh: (self: { start: number; end: number }) => {
          trigger.current = { start: self.start, end: self.end };
        },
      },
    });
    tl.fromTo(
      root.querySelectorAll("[data-wood-line] [data-word]"),
      { opacity: 0.4 },
      { opacity: 1, stagger: 0.006, duration: 0.05 },
      0
    )
      .to(state, { open: 1, duration: 0.2, ease: "power2.inOut" }, 0.06)
      .to(q("[data-wood-line]"), { autoAlpha: 0, y: -40, duration: 0.06, ease: "power1.in" }, 0.17)
      .fromTo(q("[data-species-panel]"), { autoAlpha: 0, y: 50 }, { autoAlpha: 1, y: 0, duration: 0.07, ease: "power2.out" }, 0.22)
      .fromTo(q("[data-wood-picks]"), { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: 0.06, ease: "power2.out" }, 0.24)
      .fromTo(q("[data-wood-bar]"), { scaleX: 0 }, { scaleX: 1, duration: STOPS[3] - STOPS[0], ease: "none" }, STOPS[0]);
    STOPS.slice(1).forEach((stop, i) => {
      tl.to(state, { species: i + 1, duration: 0.11, ease: "power2.inOut" }, stop - 0.11);
    });
    tl.to([q("[data-species-panel]"), q("[data-wood-picks]"), q("[data-wood-mark]")], { autoAlpha: 0, y: -30, duration: 0.05 }, CUT)
      .to(
        q("[data-wood-room]"),
        {
          x: () => (window.innerWidth < 900 ? 0 : window.innerWidth * (locale === "ar" ? 0.17 : -0.17)),
          duration: 0.08,
          ease: "power1.inOut",
        },
        CUT
      )
      .to(state, { cut: 1, duration: 1 - CUT, ease: "none" }, CUT);
    push();
    return scene.release;
  });

  const jump = (i: number) => {
    const t = trigger.current;
    if (cinematic && t) {
      window.scrollTo({ top: t.start + (t.end - t.start) * (STOPS[i] + 0.015), behavior: "smooth" });
    } else {
      setActive(i);
      gl.current?.setSpecies(i);
    }
  };

  const sp = c.species[active];

  return (
    <section ref={ref} id="story" aria-labelledby="story-wood" className="ro-story-dark relative">
      <div data-pin className="ro-wood">
        <div data-wood-room className="ro-wood__room" aria-hidden />
        <div
          data-wood-gl
          className="absolute inset-0"
          style={{ ["--wood" as string]: `url(${SPECIES[active].tex.replace(".webp", "-1k.webp")})`, ["--wood-tint" as string]: CHIP[active] }}
        >
          <WoodGL ref={gl} species={SPECIES} rtl={locale === "ar"} className="ro-story-wood absolute inset-0" />
        </div>
        <div className="absolute inset-0" data-cursor="touch" aria-hidden />

        <div className="ro-wood__copy">
          <div data-wood-mark>
            <ChapterMark n={c.n} label={c.label} id="story-wood" />
          </div>
          <div className="ro-wood__swap">
            <p data-wood-line className="ro-story-statement">
              <Words text={c.line} />
            </p>
            <div data-species-panel className="ro-wood__panel">
              <p className="ro-wood__count" aria-hidden>
                <bdi dir="ltr">
                  <b>{active + 1}</b> / {c.species.length}
                </bdi>
              </p>
              <div aria-live="polite">
                <p key={sp.name} className="ro-wood__name">
                  <span>{sp.name}</span>
                </p>
                <p key={`${sp.name}-t`} className="ro-story-swap">
                  {sp.latin !== sp.name ? (
                    <span className="ro-wood__latin">
                      <bdi dir="ltr">{sp.latin}</bdi>
                    </span>
                  ) : null}
                  <span className="ro-wood__line">{sp.line}</span>
                </p>
              </div>
            </div>
          </div>
        </div>

        <div data-wood-picks className="ro-wood__picks" role="group" aria-label={c.pick}>
          {c.species.map((s, i) => (
            <button key={s.name} type="button" aria-pressed={active === i} onClick={() => jump(i)}>
              <span
                className="ro-wood__chip"
                style={{ backgroundColor: CHIP[i], backgroundImage: `url(${SPECIES[i].tex.replace(".webp", "-1k.webp")})` }}
                aria-hidden
              />
              <span>{s.name}</span>
            </button>
          ))}
          <span className="ro-wood__bar" aria-hidden>
            <span data-wood-bar />
          </span>
        </div>
      </div>
    </section>
  );
}
