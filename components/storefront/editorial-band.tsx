"use client";

import Image from "next/image";
import { useEffect, useRef, type ReactNode, type RefObject } from "react";
import { useStoryContext } from "@/components/storefront/motion/storefront-motion-context";
import { cn } from "@/lib/utils";

/**
 * Plates rise once as they enter, and the photograph drifts inside its frame.
 * Reduced-motion and Save-Data leave the plates still and fully visible.
 */
export function usePlateMotion(rootRef: RefObject<HTMLElement | null>) {
  const { cinematic } = useStoryContext();

  useEffect(() => {
    const root = rootRef.current;
    if (!root || !cinematic) return;
    let cancelled = false;
    let cleanup: (() => void) | undefined;

    (async () => {
      try {
        const gsapMod = await import("gsap");
        const stMod = await import("gsap/ScrollTrigger");
        if (cancelled) return;
        const gsap = gsapMod.default;
        const { ScrollTrigger } = stMod;
        gsap.registerPlugin(ScrollTrigger);

        const ctx = gsap.context(() => {
          if (root.hasAttribute("data-plate")) {
            gsap.from(root, {
              y: 36,
              opacity: 0,
              duration: 0.95,
              ease: "power2.out",
              immediateRender: false,
              scrollTrigger: { trigger: root, start: "top 88%", once: true },
            });
            const photo = root.querySelector<HTMLElement>("[data-plate-photo]");
            if (photo) {
              gsap.fromTo(
                photo,
                { scale: 1.14 },
                {
                  scale: 1,
                  ease: "none",
                  scrollTrigger: {
                    trigger: root,
                    start: "top 92%",
                    end: "bottom 18%",
                    scrub: 0.7,
                  },
                }
              );
            }
          }

          root.querySelectorAll<HTMLElement>("[data-plate-copy]").forEach((copy) => {
            gsap.from(copy, {
              y: 22,
              opacity: 0,
              duration: 0.85,
              delay: 0.06,
              ease: "power2.out",
              immediateRender: false,
              scrollTrigger: { trigger: copy, start: "top 86%", once: true },
            });
          });
        }, root);
        cleanup = () => ctx.revert();
      } catch {
        /* Motion is decorative. The plates stay readable if it fails. */
      }
    })();

    return () => {
      cancelled = true;
      cleanup?.();
    };
  }, [cinematic, rootRef]);
}

export function PlateFrame({
  src,
  alt,
  aspect = "aspect-[3/4]",
  width = "w-[min(70vw,16.5rem)]",
  index,
  caption,
}: {
  src: string;
  alt: string;
  aspect?: string;
  width?: string;
  index?: string;
  caption?: string;
}) {
  const frameRef = useRef<HTMLElement>(null);
  usePlateMotion(frameRef);

  return (
    <figure ref={frameRef} data-plate className={cn("mx-auto shrink-0", width)}>
      <div className="bg-[#100c10] p-3 ring-1 ring-[color-mix(in_srgb,var(--ro-sand-100)_32%,transparent)]">
        <div className={cn("relative overflow-hidden", aspect)}>
          <div data-plate-photo className="absolute inset-0">
            <Image
              src={src}
              alt={alt}
              fill
              sizes="(max-width: 768px) 70vw, 320px"
              className="object-cover"
            />
          </div>
        </div>
      </div>
      {index || caption ? (
        <figcaption className="mt-3 flex items-baseline justify-between text-xs text-[color-mix(in_srgb,var(--ro-sand-100)_62%,transparent)]">
          <span className="font-display text-sm">{index}</span>
          <span>{caption}</span>
        </figcaption>
      ) : null}
    </figure>
  );
}

export function EditorialBand({
  eyebrow,
  title,
  body,
  image,
  alt,
  aspect = "aspect-[3/4]",
  index,
  caption,
  level = 1,
  children,
}: {
  eyebrow: string;
  title: string;
  body: string;
  image: string;
  alt: string;
  aspect?: string;
  index?: string;
  caption?: string;
  level?: 1 | 2;
  children?: ReactNode;
}) {
  const rootRef = useRef<HTMLElement>(null);
  usePlateMotion(rootRef);

  return (
    <section
      ref={rootRef}
      className="-mx-4 -mt-10 mb-10 bg-[#0B080D] px-5 py-14 text-[var(--ro-sand-100)] md:mb-14 md:px-10 md:py-16"
    >
      <div className="mx-auto grid max-w-5xl items-center gap-8 md:grid-cols-2 md:gap-14">
        <PlateFrame
          src={image}
          alt={alt}
          aspect={aspect}
          index={index}
          caption={caption}
        />
        <div data-plate-copy className="max-w-[34rem]">
          <p className="ro-type-overline text-[var(--ro-plum-300)]">{eyebrow}</p>
          {level === 2 ? (
            <h2 className="mt-3 font-display text-4xl leading-tight md:text-5xl">{title}</h2>
          ) : (
            <h1 className="mt-3 font-display text-4xl leading-tight md:text-5xl">{title}</h1>
          )}
          <p className="mt-4 text-base leading-relaxed text-[color-mix(in_srgb,var(--ro-sand-100)_78%,transparent)] md:text-lg">
            {body}
          </p>
          {children ? <div className="mt-6">{children}</div> : null}
        </div>
      </div>
    </section>
  );
}
