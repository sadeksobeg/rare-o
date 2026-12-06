"use client";

import {
  useEffect,
  useRef,
  type ReactNode,
} from "react";
import { useStoryContext } from "@/components/storefront/motion/storefront-motion-context";
import { scrubScene } from "@/components/storefront/motion/scrub-scene";

/**
 * Full homepage cinematic scroll story (H1→H9) — pin + scrub chapters.
 * Requires StorefrontMotionRoot (Lenis) in full mode.
 */
export function HomeScrollStory({ children }: { children: ReactNode }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const { cinematic } = useStoryContext();

  useEffect(() => {
    const root = rootRef.current;
    if (!root || !cinematic) return;

    let cancelled = false;
    let cleanup: (() => void) | undefined;

    (async () => {
      const gsapMod = await import("gsap");
      const stMod = await import("gsap/ScrollTrigger");
      if (cancelled) return;

      const gsap = gsapMod.default;
      const { ScrollTrigger } = stMod;
      gsap.registerPlugin(ScrollTrigger);

      const ctx = gsap.context(() => {
        const hero = root.querySelector<HTMLElement>('[data-story="hero"]');
        const logo = root.querySelector<HTMLElement>("[data-story-logo]");
        const copy = root.querySelector<HTMLElement>("[data-story-copy]");
        const bridge = root.querySelector<HTMLElement>("[data-story-bridge]");
        const trust = root.querySelector<HTMLElement>('[data-story="trust"]');
        const trustHead = root.querySelector<HTMLElement>(
          "[data-story-trust-head]"
        );
        const trustItems = root.querySelectorAll<HTMLElement>(
          "[data-story-trust-item]"
        );
        const featured = root.querySelector<HTMLElement>(
          '[data-story="featured"]'
        );
        const featuredTitle = root.querySelector<HTMLElement>(
          "[data-story-featured-title]"
        );
        const featuredMedia = root.querySelector<HTMLElement>(
          "[data-story-featured-media]"
        );
        const featuredBody = root.querySelector<HTMLElement>(
          "[data-story-featured-body]"
        );
        const collections = root.querySelector<HTMLElement>(
          '[data-story="collections"]'
        );
        const collectionsHead = root.querySelector<HTMLElement>(
          "[data-story-collections-head]"
        );
        const collectionsItems = root.querySelectorAll<HTMLElement>(
          "[data-story-collections-item]"
        );
        const offers = root.querySelector<HTMLElement>('[data-story="offers"]');
        const offersHead = root.querySelector<HTMLElement>(
          "[data-story-offers-head]"
        );
        const offerLead = root.querySelector<HTMLElement>(
          "[data-story-offer-lead]"
        );
        const offerSides = root.querySelectorAll<HTMLElement>(
          "[data-story-offer-side]"
        );
        const latest = root.querySelector<HTMLElement>('[data-story="latest"]');
        const latestHead = root.querySelector<HTMLElement>(
          "[data-story-latest-head]"
        );
        const latestItems = root.querySelectorAll<HTMLElement>(
          "[data-story-latest-item]"
        );
        const editorial = root.querySelector<HTMLElement>(
          '[data-story="editorial"]'
        );
        const editorialMedia = root.querySelector<HTMLElement>(
          "[data-story-editorial-media]"
        );
        const editorialCopy = root.querySelector<HTMLElement>(
          "[data-story-editorial-copy]"
        );
        const handoff = root.querySelector<HTMLElement>(
          '[data-story="handoff"]'
        );
        const handoffHead = root.querySelector<HTMLElement>(
          "[data-story-handoff-head]"
        );
        const handoffSteps = root.querySelectorAll<HTMLElement>(
          "[data-story-handoff-step]"
        );
        const trader = root.querySelector<HTMLElement>('[data-story="trader"]');
        const traderCopy = root.querySelector<HTMLElement>(
          "[data-story-trader-copy]"
        );
        const traderCta = root.querySelector<HTMLElement>(
          "[data-story-trader-cta]"
        );

        /* H1 — cinematic pin exit */
        if (hero) {
          const heroTl = gsap.timeline({
            scrollTrigger: {
              trigger: hero,
              start: "top top",
              end: "+=145%",
              pin: true,
              scrub: 0.85,
              anticipatePin: 1,
            },
          });
          if (logo) {
            heroTl.fromTo(
              logo,
              { scale: 1, opacity: 1, y: 0, filter: "blur(0px)" },
              {
                scale: 1.35,
                opacity: 0.12,
                y: -72,
                filter: "blur(8px)",
                ease: "none",
              },
              0
            );
          }
          if (copy) {
            heroTl.fromTo(
              copy,
              { y: 0, opacity: 1 },
              { y: -120, opacity: 0, ease: "none" },
              0
            );
          }
          if (bridge) {
            heroTl.fromTo(
              bridge,
              { opacity: 0 },
              { opacity: 1, ease: "none" },
              0.28
            );
          }
        }

        /* H2 */
        if (trust) {
          if (trustHead) {
            scrubScene(gsap, trustHead, { y: 64, opacity: 0 }, trust, {
              start: "top 80%",
              end: "top 40%",
            });
          }
          if (trustItems.length) {
            scrubScene(gsap, trustItems, { y: 80, opacity: 0 }, trust, {
              start: "top 65%",
              end: "top 15%",
              scrub: 0.7,
              stagger: 0.12,
            });
          }
        }

        /* H3 — deeper media scrub */
        if (featured) {
          if (featuredTitle) {
            scrubScene(gsap, featuredTitle, { y: 48, opacity: 0 }, featured);
          }
          if (featuredMedia) {
            gsap.fromTo(
              featuredMedia,
              { yPercent: 18, scale: 1.12 },
              {
                yPercent: -4,
                scale: 1,
                ease: "none",
                scrollTrigger: {
                  trigger: featured,
                  start: "top 85%",
                  end: "bottom 25%",
                  scrub: 0.85,
                },
              }
            );
          }
          if (featuredBody) {
            scrubScene(gsap, featuredBody, { y: 56, opacity: 0 }, featured, {
              start: "top 70%",
              end: "top 32%",
            });
          }
        }

        /* H4 */
        if (collections) {
          if (collectionsHead) {
            scrubScene(
              gsap,
              collectionsHead,
              { y: 44, opacity: 0 },
              collections
            );
          }
          if (collectionsItems.length) {
            scrubScene(
              gsap,
              collectionsItems,
              { y: 72, opacity: 0, x: 24 },
              collections,
              {
                start: "top 72%",
                end: "top 24%",
                stagger: 0.09,
                scrub: 0.7,
              }
            );
          }
        }

        /* H5 */
        if (offers) {
          if (offersHead) {
            scrubScene(gsap, offersHead, { y: 40, opacity: 0 }, offers, {
              start: "top 82%",
              end: "top 48%",
            });
          }
          if (offerLead) {
            gsap.fromTo(
              offerLead,
              { y: 64, opacity: 0, scale: 0.94 },
              {
                y: 0,
                opacity: 1,
                scale: 1,
                ease: "none",
                scrollTrigger: {
                  trigger: offers,
                  start: "top 74%",
                  end: "top 30%",
                  scrub: 0.7,
                },
              }
            );
          }
          if (offerSides.length) {
            scrubScene(gsap, offerSides, { x: 48, opacity: 0 }, offers, {
              start: "top 70%",
              end: "top 28%",
              stagger: 0.14,
            });
          }
        }

        /* H6 */
        if (latest) {
          if (latestHead) {
            scrubScene(gsap, latestHead, { y: 40, opacity: 0 }, latest);
          }
          if (latestItems.length) {
            scrubScene(
              gsap,
              latestItems,
              { y: 56, opacity: 0, scale: 0.94 },
              latest,
              {
                start: "top 74%",
                end: "top 18%",
                stagger: 0.07,
                scrub: 0.75,
              }
            );
          }
        }

        /* H7 */
        if (editorial) {
          if (editorialMedia) {
            gsap.fromTo(
              editorialMedia,
              { yPercent: 12, scale: 1.14 },
              {
                yPercent: -6,
                scale: 1,
                ease: "none",
                scrollTrigger: {
                  trigger: editorial,
                  start: "top 90%",
                  end: "bottom 20%",
                  scrub: 0.9,
                },
              }
            );
          }
          if (editorialCopy) {
            scrubScene(gsap, editorialCopy, { y: 64, opacity: 0 }, editorial, {
              start: "top 72%",
              end: "top 32%",
            });
          }
        }

        /* H8 — short step drama */
        if (handoff) {
          if (handoffHead) {
            scrubScene(gsap, handoffHead, { y: 44, opacity: 0 }, handoff);
          }
          if (handoffSteps.length) {
            handoffSteps.forEach((step, i) => {
              scrubScene(gsap, step, { y: 70, opacity: 0, scale: 0.96 }, handoff, {
                start: `top ${68 - i * 6}%`,
                end: `top ${34 - i * 4}%`,
                scrub: 0.65,
              });
            });
          }
        }

        /* H9 finale */
        if (trader) {
          if (traderCopy) {
            scrubScene(gsap, traderCopy, { y: 48, opacity: 0 }, trader, {
              start: "top 85%",
              end: "top 45%",
            });
          }
          if (traderCta) {
            scrubScene(gsap, traderCta, { y: 32, opacity: 0, scale: 0.96 }, trader, {
              start: "top 78%",
              end: "top 42%",
            });
          }
        }

        ScrollTrigger.refresh();
      }, root);

      cleanup = () => ctx.revert();
    })();

    return () => {
      cancelled = true;
      cleanup?.();
    };
  }, [cinematic]);

  return (
    <div ref={rootRef} data-home-story="h1-h9">
      {children}
    </div>
  );
}
