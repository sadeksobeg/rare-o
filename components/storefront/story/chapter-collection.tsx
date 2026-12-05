"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowUpLeft, ArrowUpRight } from "lucide-react";
import type { Locale } from "@/lib/i18n/config";
import type { HomepageProduct } from "@/lib/catalog/homepage-types";
import type { StoryCopy } from "@/lib/storefront/story-copy";
import { RoImage } from "@/components/ui/ro-image";
import { formatCurrency } from "@/lib/i18n/format";
import { href } from "@/lib/href";
import { localizedName } from "@/lib/utils";
import { stickyScene, useStoryGsap } from "@/components/storefront/story/use-story-gsap";
import { ChapterMark, RosetteMark } from "@/components/storefront/story/story-bits";

/** Seed stock mislabelled as oud (docs/storefront/FLAGSHIP-ASSET-MANIFEST.md) — never shown as a product photo. */
function isUnverifiedStock(path: string) {
  return path.startsWith("/brand/instruments/");
}

/**
 * 05 — a dark gallery. The piece nearest the centre is in focus (full size,
 * lit); the others recede. Desktop: pinned horizontal walk + 3D tilt on hover.
 * Phones: native swipe with the same focus effect.
 */
export function ChapterCollection({
  copy,
  locale,
  products,
}: {
  copy: StoryCopy;
  locale: Locale;
  products: HomepageProduct[];
}) {
  const ref = useRef<HTMLElement>(null);
  const railRef = useRef<HTMLDivElement>(null);
  const [current, setCurrent] = useState(1);
  const c = copy.collection;
  const rtl = locale === "ar";
  const Arrow = rtl ? ArrowUpLeft : ArrowUpRight;

  /**
   * Focus effect: scale/dim each card by its distance from the viewport centre.
   * Positions come from cached offsets + the track's own translation, so a
   * scroll frame does no layout reads; transforms are written directly.
   */
  const geo = useRef<{ centers: number[]; width: number } | null>(null);
  const measure = () => {
    const root = ref.current;
    if (!root) return;
    const track = root.querySelector<HTMLElement>("[data-track]");
    const cards = Array.from(root.querySelectorAll<HTMLElement>("[data-card]"));
    if (!track) return;
    const prev = track.style.transform;
    track.style.transform = "none";
    const rail = railRef.current;
    const scrollX = rail ? rail.scrollLeft : 0;
    geo.current = {
      centers: cards.map((c) => {
        const r = c.getBoundingClientRect();
        return r.left + r.width / 2 + scrollX;
      }),
      width: window.innerWidth,
    };
    track.style.transform = prev;
  };
  const focusRef = useRef<(shift: number) => void>(() => {});
  focusRef.current = (shift: number) => {
    const root = ref.current;
    const g = geo.current;
    if (!root || !g) return;
    const cards = root.querySelectorAll<HTMLElement>("[data-card]");
    const mid = g.width / 2;
    let best = 0;
    let bestD = Infinity;
    cards.forEach((card, i) => {
      const d = (g.centers[i] + shift - mid) / g.width;
      const a = Math.min(1, Math.abs(d) * 1.6);
      const f = 1 - a;
      card.style.transform = `translate3d(0, ${((1 - f) * 18).toFixed(1)}px, 0) scale(${(0.86 + f * 0.14).toFixed(3)})`;
      card.style.opacity = (0.45 + f * 0.55).toFixed(3);
      if (Math.abs(d) < bestD) {
        bestD = Math.abs(d);
        best = i;
      }
    });
    setCurrent((cur) => (cur === best + 1 ? cur : best + 1));
  };
  const setProgress = (p: number) => {
    const bar = ref.current?.querySelector<HTMLElement>("[data-progress]");
    if (bar) bar.style.transform = `scaleX(${p.toFixed(4)})`;
  };

  useStoryGsap(
    ref,
    ({ gsap, ScrollTrigger }, root) => {
      const mm = gsap.matchMedia();
      mm.add("(min-width: 900px)", () => {
        const track = root.querySelector<HTMLElement>("[data-track]");
        const viewport = root.querySelector<HTMLElement>("[data-viewport]");
        if (!track || !viewport) return;
        const distance = () => Math.max(0, track.scrollWidth - viewport.clientWidth);
        measure();
        const scene = stickyScene(ScrollTrigger, root, (vh) => distance() + vh * 0.5);
        let tween: { progress: () => number; scrollTrigger?: { kill: () => void } } | null = null;
        tween = gsap.to(track, {
          x: () => (rtl ? distance() : -distance()),
          ease: "none",
          scrollTrigger: {
            trigger: root,
            start: "top top",
            end: scene.end,
            scrub: 0.7,
            invalidateOnRefresh: true,
            onRefresh: () => measure(),
          },
          // Runs on every frame of the scrubbed glide (not only on scroll events).
          onUpdate: () => {
            if (!tween) return;
            setProgress(tween.progress());
            focusRef.current(Number(gsap.getProperty(track, "x")) || 0);
          },
        });
        focusRef.current(0);
        return () => {
          tween?.scrollTrigger?.kill();
          scene.release();
        };
        gsap.fromTo(
          root.querySelector("[data-ghost-word]"),
          { xPercent: rtl ? -10 : 10 },
          {
            xPercent: rtl ? 10 : -10,
            ease: "none",
            scrollTrigger: { trigger: root, start: "top bottom", end: "bottom top", scrub: true },
          }
        );
      });
      return () => mm.revert();
    },
    [products.length, rtl]
  );

  // Phones / lite: the rail scrolls natively; run the same focus effect on scroll.
  useEffect(() => {
    const rail = railRef.current;
    if (!rail) return;
    let queued = false;
    const onScroll = () => {
      if (queued) return;
      queued = true;
      requestAnimationFrame(() => {
        queued = false;
        focusRef.current(-rail.scrollLeft);
        const max = rail.scrollWidth - rail.clientWidth;
        setProgress(max > 0 ? Math.abs(rail.scrollLeft) / max : 0);
      });
    };
    const onResize = () => {
      measure();
      onScroll();
    };
    measure();
    focusRef.current(-rail.scrollLeft);
    rail.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize);
    return () => {
      rail.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
    };
  }, [products.length]);

  // Desktop tilt + sheen that follows the pointer (CSS variables only).
  const onTilt = (e: React.PointerEvent<HTMLElement>) => {
    if (e.pointerType !== "mouse") return;
    const el = e.currentTarget;
    const r = el.getBoundingClientRect();
    el.style.setProperty("--mx", ((e.clientX - r.left) / r.width).toFixed(3));
    el.style.setProperty("--my", ((e.clientY - r.top) / r.height).toFixed(3));
  };
  const offTilt = (e: React.PointerEvent<HTMLElement>) => {
    e.currentTarget.style.setProperty("--mx", "0.5");
    e.currentTarget.style.setProperty("--my", "0.5");
  };

  return (
    <section ref={ref} aria-labelledby="story-collection" className="ro-story-dark ro-story-gallery relative">
      <div data-pin className="relative flex min-h-[100svh] flex-col justify-center overflow-hidden pb-10 pt-24">
        <div className="ro-story-gallery__light pointer-events-none absolute inset-0" aria-hidden />
        <p data-ghost-word className="ro-story-ghost pointer-events-none absolute inset-x-0 top-[12%] select-none text-center" aria-hidden>
          {c.label}
        </p>

        <div className="relative mx-auto flex w-full max-w-[1440px] flex-wrap items-end justify-between gap-6 px-5 md:px-10">
          <div>
            <ChapterMark n={c.n} label={c.label} id="story-collection" />
            <p className="ro-story-statement ro-story-statement--md mt-6 max-w-[18ch]">{c.title}</p>
          </div>
          <Link href={href("/catalog", locale)} className="ro-story-link" data-cursor="view">
            {c.cta}
            <Arrow className="size-4" strokeWidth={1.5} aria-hidden />
          </Link>
        </div>

        {products.length === 0 ? (
          <p className="mx-auto mt-12 w-full max-w-[1440px] px-5 md:px-10">{c.empty}</p>
        ) : (
          <>
            <div
              ref={railRef}
              data-viewport
              className="ro-story-rail relative mt-6 overflow-x-auto overscroll-x-contain [scrollbar-width:none] min-[900px]:overflow-visible"
            >
              <ol data-track className="flex w-max items-center gap-5 px-[14vw] pb-2 pt-12 md:gap-8 min-[900px]:px-[40vw]">
                {products.map((p, i) => {
                  const name = localizedName(locale, p.nameAr, p.nameEn);
                  const img = p.images.find(
                    (m) => (m.kind ?? "image") === "image" && !isUnverifiedStock(m.path)
                  );
                  const price = formatCurrency(
                    p.retailPrice ? Number(p.retailPrice) : null,
                    p.currency,
                    locale,
                    c.onRequest
                  );
                  return (
                    <li
                      key={p.id}
                      data-card
                      className="ro-story-piece shrink-0 snap-center"
                    >
                      <span className="ro-story-piece__n" aria-hidden>
                        <bdi dir="ltr">{String(i + 1).padStart(2, "0")}</bdi>
                      </span>
                      <Link
                        href={href(`/product/${p.slug}`, locale)}
                        className="group block"
                        data-cursor="view"
                        onPointerMove={onTilt}
                        onPointerLeave={offTilt}
                      >
                        <div className="ro-story-piece__frame relative aspect-[4/5] overflow-hidden">
                          {img ? (
                            <RoImage
                              src={img.path}
                              alt={locale === "ar" ? img.altAr || name : img.altEn || name}
                              fill
                              sizes="(min-width: 900px) 20vw, 72vw"
                              className="ro-story-piece__img object-cover"
                            />
                          ) : (
                            <div className="ro-story-card__blank absolute inset-0 grid place-items-center" aria-hidden>
                              <RosetteMark className="w-1/2 opacity-70" />
                            </div>
                          )}
                          <span className="ro-story-piece__sheen" aria-hidden />
                        </div>
                        <div className="ro-story-piece__meta mt-5">
                          <p className="ro-story-card__cat">
                            {localizedName(locale, p.category.nameAr, p.category.nameEn)}
                          </p>
                          <h3 className="ro-story-card__name">{name}</h3>
                          <div className="mt-2 flex items-center justify-between gap-4">
                            <p className="ro-story-piece__price">{price}</p>
                            <span className="ro-story-piece__more">
                              {c.view}
                              <Arrow className="size-3.5" strokeWidth={1.5} aria-hidden />
                            </span>
                          </div>
                        </div>
                      </Link>
                    </li>
                  );
                })}
              </ol>
            </div>

            <div className="mx-auto mt-6 flex w-full max-w-[1440px] items-center gap-5 px-5 md:px-10" aria-hidden>
              <span className="ro-story-count">
                <bdi dir="ltr">{String(current).padStart(2, "0")}</bdi>
                <span className="opacity-50">
                  {" "}
                  {c.of} <bdi dir="ltr">{String(products.length).padStart(2, "0")}</bdi>
                </span>
              </span>
              <span className="ro-story-progress flex-1">
                <i data-progress />
              </span>
              <span className="ro-story-hint hidden md:inline">{c.drag}</span>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
