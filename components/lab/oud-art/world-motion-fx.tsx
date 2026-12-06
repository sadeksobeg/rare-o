"use client";

import { useEffect } from "react";
import styles from "@/components/lab/oud-art/world-motion.module.css";

/**
 * Kinetic lab motion — GSAP loaded only in the browser effect.
 * Locked hero: cinematic photo + kinetic mark.
 */
export function useWorldMotionFx(
  rootRef: React.RefObject<HTMLElement | null>,
  reducedMotion: boolean
) {
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const floatEl = root.querySelector("[data-lab-logo-float]");
    const logoEl = root.querySelector("[data-lab-logo]");
    const ringsEl = root.querySelector("[data-lab-logo-rings]");
    const stageEl = root.querySelector("[data-lab-logo-stage]");

    if (reducedMotion) {
      root
        .querySelectorAll(
          `.${styles.headlineLineInner}, .${styles.axisLine}, .${styles.identityAxis}, .${styles.pullQuote}, .${styles.heroPhotoImg}, .${styles.identityVisualImg}`
        )
        .forEach((el) => {
          const node = el as HTMLElement;
          node.style.transform = "none";
          node.style.opacity = "1";
        });
      [floatEl, logoEl, ringsEl].forEach((el) => {
        if (el instanceof HTMLElement) {
          el.style.transform = "none";
          el.style.opacity = "1";
        }
      });
      return;
    }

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
        const lines = root.querySelectorAll(`.${styles.headlineLineInner}`);
        if (lines.length) {
          gsap.fromTo(
            lines,
            { yPercent: 110 },
            {
              yPercent: 0,
              duration: 1.05,
              stagger: 0.1,
              ease: "power3.out",
              delay: 0.1,
            }
          );
        }

        const heroAxis = root.querySelector(
          `.${styles.hero} .${styles.axisLine}`
        );
        if (heroAxis) {
          gsap.fromTo(
            heroAxis,
            { scaleY: 0 },
            { scaleY: 1, duration: 0.9, ease: "power2.out", delay: 0.4 }
          );
        }

        const heroPhoto = root.querySelector(`.${styles.heroPhotoImg}`);
        if (heroPhoto) {
          gsap.fromTo(
            heroPhoto,
            { scale: 1.14 },
            { scale: 1.05, duration: 1.7, ease: "power2.out" }
          );
          gsap.to(heroPhoto, {
            yPercent: -7,
            ease: "none",
            scrollTrigger: {
              trigger: root.querySelector(`.${styles.hero}`),
              start: "top top",
              end: "bottom top",
              scrub: 0.55,
            },
          });
        }

        if (logoEl) {
          gsap.fromTo(
            logoEl,
            { opacity: 0, scale: 0.68, rotate: -10 },
            {
              opacity: 1,
              scale: 1,
              rotate: 0,
              duration: 1.4,
              ease: "power3.out",
              delay: 0.18,
            }
          );
        }

        if (floatEl) {
          gsap.to(floatEl, {
            y: -12,
            duration: 3.4,
            ease: "sine.inOut",
            yoyo: true,
            repeat: -1,
          });
        }

        if (ringsEl) {
          gsap.fromTo(
            ringsEl,
            { opacity: 0, scale: 0.8 },
            {
              opacity: 0.62,
              scale: 1,
              duration: 1.45,
              ease: "power2.out",
              delay: 0.28,
            }
          );
          gsap.to(ringsEl, {
            scale: 1.05,
            opacity: 0.78,
            duration: 3.1,
            ease: "sine.inOut",
            yoyo: true,
            repeat: -1,
          });
        }

        if (stageEl instanceof HTMLElement && logoEl) {
          const onMove = (e: Event) => {
            const pe = e as PointerEvent;
            const rect = stageEl.getBoundingClientRect();
            const nx = ((pe.clientX - rect.left) / rect.width) * 2 - 1;
            const ny = ((pe.clientY - rect.top) / rect.height) * 2 - 1;
            gsap.to(logoEl, {
              x: nx * 16,
              rotateY: nx * 10,
              rotateX: -ny * 7,
              duration: 0.5,
              ease: "power2.out",
              overwrite: "auto",
            });
            if (ringsEl) {
              gsap.to(ringsEl, {
                x: nx * 7,
                y: ny * 7,
                duration: 0.65,
                ease: "power2.out",
                overwrite: "auto",
              });
            }
          };
          const onLeave = () => {
            gsap.to(logoEl, {
              x: 0,
              rotateY: 0,
              rotateX: 0,
              duration: 0.85,
              ease: "power2.out",
            });
            if (ringsEl) {
              gsap.to(ringsEl, {
                x: 0,
                y: 0,
                duration: 0.85,
                ease: "power2.out",
              });
            }
          };
          stageEl.addEventListener("pointermove", onMove);
          stageEl.addEventListener("pointerleave", onLeave);
          ctx.add(() => {
            stageEl.removeEventListener("pointermove", onMove);
            stageEl.removeEventListener("pointerleave", onLeave);
          });
        }

        if (floatEl) {
          gsap.to(floatEl, {
            scale: 0.9,
            opacity: 0.4,
            ease: "none",
            scrollTrigger: {
              trigger: root.querySelector(`.${styles.hero}`),
              start: "center top",
              end: "bottom top",
              scrub: 0.45,
            },
          });
        }

        const idAxis = root.querySelector(`.${styles.identityAxis}`);
        if (idAxis) {
          gsap.fromTo(
            idAxis,
            { scaleY: 0 },
            {
              scaleY: 1,
              duration: 0.8,
              ease: "power2.out",
              scrollTrigger: {
                trigger: idAxis,
                start: "top 85%",
                toggleActions: "play none none none",
              },
            }
          );
        }

        const quote = root.querySelector(`.${styles.pullQuote}`);
        if (quote) {
          gsap.fromTo(
            quote,
            { opacity: 0, y: 16 },
            {
              opacity: 1,
              y: 0,
              duration: 0.9,
              ease: "power2.out",
              scrollTrigger: {
                trigger: quote,
                start: "top 88%",
                toggleActions: "play none none none",
              },
            }
          );
        }

        const idImg = root.querySelector(`.${styles.identityVisualImg}`);
        if (idImg) {
          gsap.fromTo(
            idImg,
            { scale: 1.06 },
            {
              scale: 1.01,
              duration: 1.2,
              ease: "power2.out",
              scrollTrigger: {
                trigger: idImg,
                start: "top 85%",
                toggleActions: "play none none none",
              },
            }
          );
          gsap.to(idImg, {
            yPercent: -5,
            ease: "none",
            scrollTrigger: {
              trigger: root.querySelector(`.${styles.identity}`),
              start: "top bottom",
              end: "bottom top",
              scrub: 0.55,
            },
          });
        }
      }, root);

      cleanup = () => ctx.revert();
    })().catch((err) => {
      console.error("[lab motion]", err);
    });

    return () => {
      cancelled = true;
      cleanup?.();
    };
  }, [rootRef, reducedMotion]);
}
