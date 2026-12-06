"use client";

import { useRef } from "react";
import type { StoryCopy } from "@/lib/storefront/story-copy";
import { stickyScene, useStoryGsap } from "@/components/storefront/story/use-story-gsap";
import { ChapterMark, Words } from "@/components/storefront/story/story-bits";
import { BowlGL, type BowlGLHandle } from "@/components/storefront/story/bowl-gl";

/** Horizontal distance from the bowl's column to the middle of the screen. */
function centreShift(root: HTMLElement) {
  const stage = root.querySelector<HTMLElement>("[data-bowl-stage]");
  if (!stage) return 0;
  const r = stage.getBoundingClientRect();
  return window.innerWidth / 2 - (r.left + r.width / 2);
}

const RIBS = 19;

export function ChapterBowl({ copy }: { copy: StoryCopy }) {
  const ref = useRef<HTMLElement>(null);
  const bowl = useRef<BowlGLHandle>(null);
  const c = copy.chapters.bowl;

  useStoryGsap(ref, ({ gsap, ScrollTrigger }, root) => {
    const scene = stickyScene(ScrollTrigger, root, (vh) => vh * 3);
    const counter = root.querySelector<HTMLElement>("[data-rib-count]");
    const state = { p: 0.09 };
    const turn = { t: 0 };
    const frame = { f: 0 };
    const phone = window.matchMedia("(max-width: 899px)").matches;
    const tl = gsap.timeline({
      scrollTrigger: {
        trigger: root,
        start: "top top",
        end: scene.end,
        invalidateOnRefresh: true,
        scrub: 0.8,
      },
    });
    tl.fromTo(
      state,
      { p: 0.09 },
      {
        p: 1,
        duration: 1,
        ease: "none",
        onUpdate: () => {
          bowl.current?.setProgress(state.p);
          if (counter) {
            const seated = Math.round(Math.min(1, state.p / 0.92) * RIBS);
            counter.textContent = String(seated).padStart(2, "0");
          }
        },
      },
      0
    )
      .fromTo(
        root.querySelectorAll("[data-bowl-copy] [data-word]"),
        { opacity: 0.4 },
        { opacity: 1, stagger: 0.03, duration: 0.2 },
        0.1
      )
      // Ending: the text steps back, the finished bowl takes centre stage and turns.
      .to(root.querySelector("[data-bowl-copy]"), { opacity: 0, y: -30, duration: 0.25 }, 1.02)
      .to(
        root.querySelector("[data-bowl-stage]"),
        // Phones: the stage already fills the screen and the camera does the
        // move (scaling a canvas would blur it).
        phone
          ? { x: 0, duration: 0.45 }
          : { x: () => centreShift(root), scale: 1.08, duration: 0.45, ease: "power2.inOut" },
        1.05
      )
      .to(
        frame,
        { f: 1, duration: 0.5, ease: "power2.inOut", onUpdate: () => bowl.current?.setFrame(frame.f) },
        1.02
      )
      .to(turn, { t: 1, duration: 0.9, ease: "power1.inOut", onUpdate: () => bowl.current?.setTurn(turn.t) }, 1.1)
      .fromTo(root.querySelector("[data-bowl-halo]"), { opacity: 0 }, { opacity: 1, duration: 0.5 }, 1.45)
      .fromTo(
        root.querySelectorAll("[data-bowl-line] [data-word]"),
        { opacity: 0, y: 26, filter: "blur(10px)" },
        { opacity: 1, y: 0, filter: "blur(0px)", stagger: 0.05, duration: 0.3 },
        1.3
      );
    return scene.release;
  });

  return (
    <section ref={ref} aria-labelledby="story-bowl" className="ro-story-dark relative">
      <div data-pin className="ro-scene relative flex min-h-[100svh] items-center overflow-hidden">
        <div className="ro-story-bowl-glow pointer-events-none absolute inset-0" aria-hidden />
        <div className="ro-scene__grid mx-auto grid w-full max-w-[1440px] items-center gap-10 px-5 py-24 md:grid-cols-12 md:px-10">
          <div data-bowl-copy className="ro-scene__copy relative z-10 md:col-span-5">
            <ChapterMark n={c.n} label={c.label} id="story-bowl" />
            <p className="ro-story-statement ro-story-statement--md mt-8">
              <Words text={c.line} />
            </p>
            <p className="ro-story-counter mt-10" aria-hidden>
              <span data-rib-count>{String(RIBS).padStart(2, "0")}</span>
              <span className="ro-story-counter__unit">{c.counter}</span>
            </p>
          </div>

          <div data-bowl-stage className="ro-scene__stage relative h-[62vh] md:col-span-7 md:h-[78vh]">
            <div data-bowl-halo className="ro-story-bowl-halo" aria-hidden />
            <div data-bowl-gl className="absolute inset-0">
              <BowlGL ref={bowl} className="ro-story-bowl absolute inset-0" />
            </div>
          </div>
        </div>
        <p data-bowl-line className="ro-story-bowl-line">
          <Words text={c.closing} />
        </p>
      </div>
    </section>
  );
}
