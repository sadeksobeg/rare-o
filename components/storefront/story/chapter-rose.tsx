"use client";

import { useMemo, useRef } from "react";
import type { StoryCopy } from "@/lib/storefront/story-copy";
import { stickyScene, useStoryGsap } from "@/components/storefront/story/use-story-gsap";
import { buildHoles, polar } from "@/components/storefront/story/rose-geometry";
import { createRose, lightPalette, paintLight } from "@/components/storefront/story/rose-canvas";
import { ChapterMark, Words } from "@/components/storefront/story/story-bits";

export function ChapterRose({ copy }: { copy: StoryCopy }) {
  const ref = useRef<HTMLElement>(null);
  const c = copy.chapters.rose;
  const holes = useMemo(buildHoles, []);

  useStoryGsap(ref, ({ gsap, ScrollTrigger }, root) => {
    const scene = stickyScene(ScrollTrigger, root, (vh) => vh * 3.6);
    const ember = root.querySelector<SVGGElement>("[data-ember]");
    const light = root.querySelector<HTMLElement>("[data-bloom-light]");
    const rays = root.querySelector<HTMLElement>("[data-bloom-rays]");
    const night = root.querySelector<HTMLElement>("[data-bloom-night]");
    // Geometry (recomputed on refresh): where the rose starts, how far it rolls,
    // and where it ends — the light opens from that final centre.
    const geo = { cx: 0, cy: 0, shift: 0, lift: 0, d: 1 };
    const place = () => {
      const pin = root.querySelector<HTMLElement>("[data-pin]");
      const svg = root.querySelector<SVGSVGElement>("[data-rose-svg]");
      const copy = root.querySelector<HTMLElement>("[data-rose-copy]");
      if (!pin || !svg || !copy) return;
      // measure the resting place, not a mid-scroll one
      const roll = root.querySelector<HTMLElement>("[data-rose-roll]");
      const keep = roll?.style.transform ?? "";
      if (roll) roll.style.transform = "none";
      const a = pin.getBoundingClientRect();
      const b = svg.getBoundingClientRect();
      const t = copy.getBoundingClientRect();
      if (roll) roll.style.transform = keep;
      geo.cx = b.left + b.width / 2 - a.left;
      geo.cy = b.top + b.height / 2 - a.top;
      geo.d = b.width;
      // Phones: the rose stays on the axis and rises to the middle of the screen.
      // Wider screens: it rolls into the place of the words.
      const narrow = window.matchMedia("(max-width: 899px)").matches;
      geo.shift = narrow ? 0 : t.left + t.width / 2 - (b.left + b.width / 2);
      geo.lift = narrow && a.height > 500 ? a.height * 0.46 - geo.cy : 0;
      root.style.setProperty("--rose-x", `${(geo.cx + geo.shift).toFixed(0)}px`);
      root.style.setProperty("--rose-y", `${(geo.cy + geo.lift).toFixed(0)}px`);
    };
    place();
    const phone = window.matchMedia("(max-width: 899px)").matches;
    // Phones: one canvas for the rose, and lights painted once.
    const q = (sel: string) => root.querySelector<HTMLCanvasElement>(sel);
    const face = q("[data-ph-rose]");
    const rose = phone && face ? createRose(face, () => {}) : null;
    if (rose) {
      const p = lightPalette();
      const aura = q("[data-ph-aura]");
      const gold = q("[data-ph-gold]");
      const bloom = q("[data-ph-bloom]");
      const beams = q("[data-ph-beams]");
      if (aura) paintLight(aura, [[0, p.violet, 0.95], [0.45, p.plum, 0.75], [1, p.plum, 0]]);
      if (gold) paintLight(gold, [[0, p.white, 0.9], [0.5, p.gold, 0.85], [1, p.violet, 0]]);
      if (bloom) paintLight(bloom, [[0, p.white, 1], [0.12, p.white, 1], [0.45, p.cream, 1], [0.75, p.gold, 0.9], [1, p.violet, 0.5]]);
      if (beams) paintLight(beams, [[0, p.white, 0], [0.25, p.white, 0.4], [1, p.white, 0]], 14);
    }
    // The scene opens on bare wood: nothing is cut or engraved until the scroll
    // gets there. (Staggered fromTo tweens later in a timeline do not paint
    // their "from" state by themselves.)
    gsap.set(root.querySelectorAll("[data-hole]"), { scale: 0 });
    gsap.set(root.querySelectorAll("[data-engrave]"), { strokeDashoffset: 1 });
    gsap.set(root.querySelector("[data-inlay]"), { opacity: 0 });
    gsap.set(root.querySelector("[data-glow]"), { opacity: 0.15 });
    const iris = (r: number) => `circle(${r}% at ${(geo.cx + geo.shift).toFixed(0)}px ${(geo.cy + geo.lift).toFixed(0)}px)`;
    const tl = gsap.timeline({
      scrollTrigger: {
        trigger: root,
        start: "top top",
        end: scene.end,
        scrub: 0.8,
        onRefreshInit: place,
        invalidateOnRefresh: true,
      },
      onUpdate: () => rose?.draw(),
    });
    tl.fromTo(rose ? face : root.querySelector("[data-rose-svg]"), { rotate: -18, scale: 0.9 }, { rotate: 0, scale: 1, duration: 1.7, ease: "none" }, 0)
      .fromTo(
        rose ? rose.state : root.querySelectorAll("[data-engrave]"),
        rose ? { engrave: 0 } : { strokeDashoffset: 1 },
        rose
          ? { engrave: 1, duration: 0.6, ease: "none" }
          : { strokeDashoffset: 0, stagger: 0.06, duration: 0.35, ease: "none" },
        0
      )
      .fromTo(root.querySelectorAll("[data-rose-copy] [data-word]"), { opacity: 0.4 }, { opacity: 1, stagger: 0.03, duration: 0.2 }, 0.1)
      .fromTo(
        rose ? rose.state : root.querySelector("[data-glow]"),
        rose ? { glow: 0.15 } : { opacity: 0.15 },
        rose ? { glow: 1, duration: 1.2, ease: "none" } : { opacity: 1, duration: 1.2, ease: "none" },
        0.3
      )
      .to(
        rose ? rose.state : root.querySelector("[data-inlay]"),
        rose ? { inlay: 1, duration: 0.3 } : { opacity: 1, duration: 0.3 },
        0.18
      );
    if (rose) {
      // the light behind warms from plum to gold as the wood opens
      tl.fromTo(q("[data-ph-aura]"), { opacity: 0.55, scale: 0.9 }, { opacity: 1, scale: 1.08, duration: 2.1, ease: "none" }, 0)
        .fromTo(q("[data-ph-gold]"), { opacity: 0, scale: 0.82 }, { opacity: 0.85, scale: 1.1, duration: 1.5, ease: "none" }, 0.6);
    }

    // Carve ring by ring, outer → inner, the ember riding each ring.
    const radii = [87, 70, 44, 18];
    [0, 1, 2, 3].forEach((ring, k) => {
      const at = 0.3 + k * 0.32;
      const els = rose
        ? rose.state.holes.filter((h) => h.ring === ring)
        : Array.from(root.querySelectorAll(`[data-hole="${ring}"]`));
      tl.fromTo(
        els,
        rose ? { s: 0 } : { scale: 0 },
        {
          ...(rose ? { s: 1 } : { scale: 1 }),
          stagger: { each: 0.3 / els.length, from: "start" },
          duration: 0.12,
          ease: "back.out(2)",
        },
        at
      );
      const orbit = { a: 0 };
      tl.fromTo(
        orbit,
        { a: 0 },
        {
          a: Math.PI * 2,
          duration: 0.42,
          ease: "none",
          onUpdate: () => {
            if (rose) {
              rose.setEmber(radii[ring], orbit.a);
              return;
            }
            const [x, y] = polar(radii[ring], orbit.a);
            ember?.setAttribute("transform", `translate(${x.toFixed(2)} ${y.toFixed(2)})`);
          },
        },
        at
      );
    });
    const spark = rose ? rose.state.ember : ember;
    tl.fromTo(spark, rose ? { o: 0 } : { opacity: 0 }, rose ? { o: 1, duration: 0.05 } : { opacity: 1, duration: 0.05 }, 0.3)
      .to(spark, rose ? { o: 0, duration: 0.05 } : { opacity: 0, duration: 0.05 }, 1.6)
      // Ending 1: the words step back; the finished rose rolls into their place.
      .to(root.querySelector("[data-rose-copy]"), { opacity: 0, y: -30, duration: 0.25 }, 1.68)
      .to(
        root.querySelector("[data-rose-roll]"),
        {
          x: () => geo.shift,
          y: () => geo.lift,
          scale: phone ? 1.06 : 1,
          // a true roll: rotation equals distance over circumference
          rotate: () => (geo.shift / (Math.PI * geo.d)) * 360,
          duration: 0.7,
          ease: "power2.inOut",
        },
        1.72
      )
      // Ending 2: the line appears where the rose was.
      .fromTo(
        root.querySelectorAll("[data-rose-line] [data-word]"),
        { opacity: 0, y: 26, filter: "blur(10px)" },
        { opacity: 1, y: 0, filter: "blur(0px)", stagger: 0.05, duration: 0.3 },
        2.05
      )
      .to(rose ? q("[data-ph-gold]") : root.querySelector("[data-glow]"), rose ? { opacity: 1, duration: 0.4 } : { opacity: 1.4, duration: 0.4 }, 2.2);
    // Ending 3: light pours out of the rose, then night closes into the strings.
    if (rose) {
      // scaled and faded bitmaps only: nothing is repainted while it moves
      tl.fromTo(
        q("[data-ph-bloom]"),
        { xPercent: -50, yPercent: -50, scale: 0.05, opacity: 0 },
        { scale: 1.5, duration: 0.6, ease: "power2.in" },
        2.6
      )
        .to(q("[data-ph-bloom]"), { opacity: 1, duration: 0.14, ease: "none" }, 2.6)
        .fromTo(
          q("[data-ph-beams]"),
          { xPercent: -50, yPercent: -50, scale: 0.5, rotate: -14, opacity: 0 },
          { scale: 1.5, rotate: 16, duration: 0.9, ease: "none" },
          2.6
        )
        .to(q("[data-ph-beams]"), { opacity: 0.6, duration: 0.35, ease: "none" }, 2.72)
        .fromTo(root.querySelector("[data-ph-night]"), { opacity: 0 }, { opacity: 1, duration: 0.36, ease: "power1.inOut" }, 3.14);
      return () => {
        rose.dispose();
        scene.release();
      };
    }
    tl.fromTo(light, { clipPath: () => iris(0) }, { clipPath: () => iris(160), duration: 0.55, ease: "power2.in" }, 2.6)
      .fromTo(rays, { rotate: -20, opacity: 0 }, { rotate: 25, opacity: 1, duration: 0.9, ease: "none" }, 2.6)
      .fromTo(night, { clipPath: () => iris(0) }, { clipPath: () => iris(160), duration: 0.38, ease: "power2.inOut" }, 3.12);
    return scene.release;
  });

  return (
    <section ref={ref} aria-labelledby="story-rose" className="ro-story-dark relative">
      <div data-pin className="ro-scene relative flex min-h-[100svh] items-center overflow-hidden">
        <div className="ro-scene__grid mx-auto grid w-full max-w-[1440px] items-center gap-8 px-5 py-24 md:grid-cols-12 md:px-10">
          <div data-rose-copy className="ro-scene__copy relative z-10 md:col-span-5">
            <ChapterMark n={c.n} label={c.label} id="story-rose" />
            <p className="ro-story-statement ro-story-statement--md mt-8">
              <Words text={c.line} />
            </p>
          </div>
          <div className="ro-scene__rose relative flex flex-col items-center justify-center md:col-span-7">
            <p data-rose-line className="ro-story-rose-line">
              <Words text={c.closing} />
            </p>
            <div data-rose-roll className="relative">
            <canvas data-ph-aura className="ro-ph-light" aria-hidden />
            <canvas data-ph-gold className="ro-ph-light" aria-hidden />
            <canvas data-ph-rose className="ro-ph-rose" aria-hidden />
            <svg
              data-rose-svg
              viewBox="-100 -100 200 200"
              className="ro-story-rose aspect-square w-[min(84vw,74vh)]"
              aria-hidden
            >
              <defs>
                <radialGradient id="ro-rose-glow" r="0.5">
                  <stop offset="0" stopColor="var(--sand-200)" stopOpacity="0.95" />
                  <stop offset="0.35" stopColor="var(--sand-400)" stopOpacity="0.75" />
                  <stop offset="0.75" stopColor="var(--plum-500)" stopOpacity="0.55" />
                  <stop offset="1" stopColor="var(--plum-900)" stopOpacity="0.2" />
                </radialGradient>
                <pattern id="ro-rose-wood" patternUnits="userSpaceOnUse" x="-100" y="-100" width="200" height="200">
                  <image href="/story/wood/maple-1k.webp" x="0" y="0" width="200" height="200" preserveAspectRatio="xMidYMid slice" />
                </pattern>
                <mask id="ro-rose-cut" maskUnits="userSpaceOnUse" x="-100" y="-100" width="200" height="200">
                  <circle r="97" fill="white" />
                  {holes.map((h, i) => (
                    <path
                      key={i}
                      data-hole={h.ring}
                      d={h.d}
                      fill="black"
                      style={{ transformBox: "fill-box", transformOrigin: "center" }}
                    />
                  ))}
                </mask>
              </defs>

              {/* light from inside the bowl */}
              <circle data-glow r="96" fill="url(#ro-rose-glow)" />

              {/* carved soundboard */}
              {/* bevel without filters: shadow + rim copies under the board */}
              <circle r="97" className="ro-story-rose__shadow" mask="url(#ro-rose-cut)" transform="translate(0.9 1.4)" />
              <circle r="97" className="ro-story-rose__rim" mask="url(#ro-rose-cut)" transform="translate(-0.55 -0.55)" />
              <circle r="97" fill="url(#ro-rose-wood)" mask="url(#ro-rose-cut)" />
              <circle r="97" className="ro-story-rose__tone" mask="url(#ro-rose-cut)" />

              {/* engraved rings + inlaid border */}
              {[95, 93.2, 83.2, 55.5, 33.5].map((r) => (
                <circle key={r} data-engrave r={r} pathLength={1} className="ro-story-rose__engrave" />
              ))}
              <circle r="94.1" data-inlay className="ro-story-rose__inlay" />

              {/* ember */}
              <g data-ember opacity="0">
                <circle r="5" className="ro-story-rose__ember-glow" />
                <circle r="1.3" className="ro-story-rose__ember" />
              </g>
            </svg>
            </div>
          </div>
        </div>

        {/* ending layers (cinematic mode only; hidden until the timeline opens them) */}
        <div className="ro-ph-ending" aria-hidden>
          <canvas data-ph-bloom className="ro-ph-burst" />
          <canvas data-ph-beams className="ro-ph-burst" />
          <div data-ph-night className="ro-ph-night" />
        </div>
        <div data-bloom-light className="ro-story-bloom pointer-events-none absolute inset-0 z-20" aria-hidden>
          <div data-bloom-rays className="ro-story-bloom__rays absolute inset-0" />
        </div>
        <div data-bloom-night className="ro-story-bloom-night pointer-events-none absolute inset-0 z-30" aria-hidden />
      </div>
    </section>
  );
}
