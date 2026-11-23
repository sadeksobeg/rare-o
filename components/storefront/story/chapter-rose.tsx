"use client";

import { useMemo, useRef } from "react";
import type { StoryCopy } from "@/lib/storefront/story-copy";
import { stickyScene, useStoryGsap } from "@/components/storefront/story/use-story-gsap";
import { ChapterMark, Words } from "@/components/storefront/story/story-bits";

type Hole = { d: string; ring: number };

const P = (x: number, y: number) => `${x.toFixed(2)},${y.toFixed(2)}`;
const polar = (r: number, a: number) => [r * Math.cos(a - Math.PI / 2), r * Math.sin(a - Math.PI / 2)] as const;

/** Lens/teardrop between radii r1→r2 at angle a, with half-width bulge. */
function lens(a: number, r1: number, r2: number, bulge: number) {
  const [x1, y1] = polar(r1, a);
  const [x2, y2] = polar(r2, a);
  const mid = (r1 + r2) / 2;
  const da = bulge / mid;
  const [lx, ly] = polar(mid, a - da);
  const [rx, ry] = polar(mid, a + da);
  return `M${P(x1, y1)}Q${P(lx * 1.04, ly * 1.04)} ${P(x2, y2)}Q${P(rx * 1.04, ry * 1.04)} ${P(x1, y1)}Z`;
}

/** Arc band slot between radii at angles a0→a1. */
function slot(r1: number, r2: number, a0: number, a1: number) {
  const [ax, ay] = polar(r2, a0);
  const [bx, by] = polar(r2, a1);
  const [cx, cy] = polar(r1, a1);
  const [dx, dy] = polar(r1, a0);
  return `M${P(ax, ay)}A${r2},${r2} 0 0 1 ${P(bx, by)}L${P(cx, cy)}A${r1},${r1} 0 0 0 ${P(dx, dy)}Z`;
}

function kite(a: number, r1: number, r2: number, w: number) {
  const [x1, y1] = polar(r1, a);
  const [x2, y2] = polar(r2, a);
  const rm = r1 + (r2 - r1) * 0.62;
  const [lx, ly] = polar(rm, a - w / rm);
  const [rx, ry] = polar(rm, a + w / rm);
  return `M${P(x1, y1)}L${P(lx, ly)}L${P(x2, y2)}L${P(rx, ry)}Z`;
}

function circle(cx: number, cy: number, r: number) {
  return `M${P(cx - r, cy)}a${r},${r} 0 1 0 ${r * 2},0a${r},${r} 0 1 0 ${-r * 2},0Z`;
}

function buildHoles(): Hole[] {
  const h: Hole[] = [];
  const TAU = Math.PI * 2;
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * TAU;
    h.push({ d: slot(84.5, 90, a + 0.035, a + TAU / 36 - 0.035), ring: 0 });
  }
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU;
    h.push({ d: lens(a, 57, 81, 7.5), ring: 1 });
    const [ex, ey] = polar(78, a + TAU / 24);
    h.push({ d: circle(ex, ey, 2.6), ring: 1 });
    h.push({ d: kite(a + TAU / 24, 59, 71, 3.2), ring: 1 });
  }
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU + TAU / 24;
    h.push({ d: kite(a, 35, 52, 6), ring: 2 });
    h.push({ d: lens(a + TAU / 24, 40, 50, 2.6), ring: 2 });
  }
  for (let i = 0; i < 8; i++) {
    h.push({ d: lens((i / 8) * TAU, 9, 29, 6.2), ring: 3 });
  }
  h.push({ d: circle(0, 0, 5.5), ring: 3 });
  return h;
}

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
    const geo = { cx: 0, cy: 0, shift: 0, d: 1 };
    const place = () => {
      const pin = root.querySelector<HTMLElement>("[data-pin]");
      const svg = root.querySelector<SVGSVGElement>("[data-rose-svg]");
      const copy = root.querySelector<HTMLElement>("[data-rose-copy]");
      if (!pin || !svg || !copy) return;
      const a = pin.getBoundingClientRect();
      const b = svg.getBoundingClientRect();
      const t = copy.getBoundingClientRect();
      geo.cx = b.left + b.width / 2 - a.left;
      geo.cy = b.top + b.height / 2 - a.top;
      geo.d = b.width;
      geo.shift = t.left + t.width / 2 - (b.left + b.width / 2);
      root.style.setProperty("--rose-x", `${(geo.cx + geo.shift).toFixed(0)}px`);
      root.style.setProperty("--rose-y", `${geo.cy.toFixed(0)}px`);
    };
    place();
    const iris = (r: number) => `circle(${r}% at ${(geo.cx + geo.shift).toFixed(0)}px ${geo.cy.toFixed(0)}px)`;
    const tl = gsap.timeline({
      scrollTrigger: {
        trigger: root,
        start: "top top",
        end: scene.end,
        scrub: 0.8,
        onRefreshInit: place,
        invalidateOnRefresh: true,
      },
    });
    tl.fromTo(root.querySelector("[data-rose-svg]"), { rotate: -18, scale: 0.9 }, { rotate: 0, scale: 1, duration: 1.7, ease: "none" }, 0)
      .fromTo(
        root.querySelectorAll("[data-engrave]"),
        { strokeDashoffset: 1 },
        { strokeDashoffset: 0, stagger: 0.06, duration: 0.35, ease: "none" },
        0
      )
      .fromTo(root.querySelectorAll("[data-rose-copy] [data-word]"), { opacity: 0.4 }, { opacity: 1, stagger: 0.03, duration: 0.2 }, 0.1)
      .fromTo(root.querySelector("[data-glow]"), { opacity: 0.15 }, { opacity: 1, duration: 1.2, ease: "none" }, 0.3);

    // Carve ring by ring, outer → inner, the ember riding each ring.
    const radii = [87, 70, 44, 18];
    [0, 1, 2, 3].forEach((ring, k) => {
      const at = 0.3 + k * 0.32;
      const els = root.querySelectorAll(`[data-hole="${ring}"]`);
      tl.fromTo(
        els,
        { scale: 0 },
        { scale: 1, stagger: { each: 0.3 / els.length, from: "start" }, duration: 0.12, ease: "back.out(2)" },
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
            const [x, y] = polar(radii[ring], orbit.a);
            ember?.setAttribute("transform", `translate(${x.toFixed(2)} ${y.toFixed(2)})`);
          },
        },
        at
      );
    });
    tl.fromTo(ember, { opacity: 0 }, { opacity: 1, duration: 0.05 }, 0.3)
      .to(ember, { opacity: 0, duration: 0.05 }, 1.6)
      // Ending 1: the words step back; the finished rose rolls into their place.
      .to(root.querySelector("[data-rose-copy]"), { opacity: 0, y: -30, duration: 0.25 }, 1.68)
      .to(
        root.querySelector("[data-rose-roll]"),
        {
          x: () => geo.shift,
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
      .to(root.querySelector("[data-glow]"), { opacity: 1.4, duration: 0.4 }, 2.2)
      // Ending 3: light pours out of the rose, then night closes into the strings.
      .fromTo(light, { clipPath: () => iris(0) }, { clipPath: () => iris(160), duration: 0.55, ease: "power2.in" }, 2.6)
      .fromTo(rays, { rotate: -20, opacity: 0 }, { rotate: 25, opacity: 1, duration: 0.9, ease: "none" }, 2.6)
      .fromTo(night, { clipPath: () => iris(0) }, { clipPath: () => iris(160), duration: 0.38, ease: "power2.inOut" }, 3.12);
    return scene.release;
  });

  return (
    <section ref={ref} aria-labelledby="story-rose" className="ro-story-dark relative">
      <div data-pin className="relative flex min-h-[100svh] items-center overflow-hidden">
        <div className="mx-auto grid w-full max-w-[1440px] items-center gap-8 px-5 py-24 md:grid-cols-12 md:px-10">
          <div data-rose-copy className="relative z-10 md:col-span-5">
            <ChapterMark n={c.n} label={c.label} id="story-rose" />
            <p className="ro-story-statement ro-story-statement--md mt-8">
              <Words text={c.line} />
            </p>
          </div>
          <div className="relative flex flex-col items-center justify-center md:col-span-7">
            <p data-rose-line className="ro-story-rose-line">
              <Words text={c.closing} />
            </p>
            <div data-rose-roll className="relative">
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
              <circle r="94.1" className="ro-story-rose__inlay" />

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
        <div data-bloom-light className="ro-story-bloom pointer-events-none absolute inset-0 z-20" aria-hidden>
          <div data-bloom-rays className="ro-story-bloom__rays absolute inset-0" />
        </div>
        <div data-bloom-night className="ro-story-bloom-night pointer-events-none absolute inset-0 z-30" aria-hidden />
      </div>
    </section>
  );
}
