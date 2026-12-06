"use client";

import Link from "next/link";
import { useRef } from "react";
import { ArrowUpLeft, ArrowUpRight } from "lucide-react";
import type { Locale } from "@/lib/i18n/config";
import type { HomepageOffer } from "@/lib/catalog/homepage-types";
import type { StoryCopy } from "@/lib/storefront/story-copy";
import { href } from "@/lib/href";
import { RoImage } from "@/components/ui/ro-image";
import { localizedName } from "@/lib/utils";
import { useStoryGsap } from "@/components/storefront/story/use-story-gsap";
import { ChapterMark } from "@/components/storefront/story/story-bits";

const PLATES = [
  "/story/photos/ney-oud-still.webp",
  "/story/photos/luthier-window.webp",
  "/story/photos/craftsman-dark.webp",
  "/story/photos/ouds-hanging.webp",
];

/** Circular seal text that turns with scroll. */
function Seal({ text, id }: { text: string; id: string }) {
  return (
    <svg viewBox="0 0 120 120" className="ro-story-seal" aria-hidden>
      <defs>
        <path id={id} d="M60,60 m-46,0 a46,46 0 1,1 92,0 a46,46 0 1,1 -92,0" />
      </defs>
      <circle cx="60" cy="60" r="56" className="ro-story-seal__ring" />
      <g data-seal>
        <text className="ro-story-seal__text" direction="ltr">
          <textPath href={`#${id}`}>{text.repeat(2)}</textPath>
        </text>
      </g>
      <circle cx="60" cy="60" r="3" className="ro-story-seal__dot" />
    </svg>
  );
}

export type EditionOffer = HomepageOffer & { imagePath?: string | null };

export function ChapterOffers({
  copy,
  locale,
  offers,
  showHeader = true,
  limit = 4,
  labelledBy = "story-offers",
}: {
  copy: StoryCopy;
  locale: Locale;
  offers: EditionOffer[];
  /** Off on the offers page, whose opening already titles the list. */
  showHeader?: boolean;
  limit?: number;
  labelledBy?: string;
}) {
  const ref = useRef<HTMLElement>(null);
  const c = copy.offers;
  const Arrow = locale === "ar" ? ArrowUpLeft : ArrowUpRight;

  useStoryGsap(
    ref,
    ({ gsap }, root) => {
      const cards = Array.from(root.querySelectorAll<HTMLElement>("[data-offer]"));
      cards.forEach((card, i) => {
        const inner = card.firstElementChild;
        gsap.fromTo(
          card.querySelector("[data-offer-img]"),
          { clipPath: "inset(12% 8% 12% 8% round 1.2rem)" },
          {
            clipPath: "inset(0% 0% 0% 0% round 1.2rem)",
            ease: "none",
            scrollTrigger: { trigger: card, start: "top 95%", end: "top 35%", scrub: true },
          }
        );
        gsap.to(card.querySelectorAll("[data-seal]"), {
          rotate: 360,
          svgOrigin: "60 60",
          ease: "none",
          scrollTrigger: { trigger: card, start: "top bottom", end: "bottom top", scrub: true },
        });
        const next = cards[i + 1];
        if (next && inner) {
          gsap.to(inner, {
            scale: 0.9,
            opacity: 0.35,
            ease: "none",
            scrollTrigger: { trigger: next, start: "top 85%", end: "top 20%", scrub: true },
          });
        }
      });
    },
    [offers.length]
  );

  if (offers.length === 0) return null;

  return (
    <section
      ref={ref}
      aria-labelledby={showHeader ? labelledBy : undefined}
      aria-label={showHeader ? undefined : c.label}
      className={`ro-story-dark relative px-5 md:px-10 ${showHeader ? "py-28" : "ro-bleed py-16 md:py-24"}`}
    >
      <div className="mx-auto w-full max-w-[1440px]">
        {showHeader ? (
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <ChapterMark n={c.n} label={c.label} id={labelledBy} />
            <p className="ro-story-statement ro-story-statement--md mt-6 max-w-[18ch]">{c.title}</p>
          </div>
          <Link href={href("/offers", locale)} className="ro-story-link" data-cursor="view">
            {c.cta}
            <Arrow className="size-4" strokeWidth={1.5} aria-hidden />
          </Link>
        </div>
        ) : null}

        <ol className={showHeader ? "mt-16" : ""}>
          {offers.slice(0, limit).map((o, i) => (
            <li
              key={o.id}
              data-offer
              className="sticky mb-[14vh] last:mb-0"
              style={{ top: `calc(12vh + ${i * 1.4}rem)` }}
            >
              <Link
                href={href(`/offers/${o.slug}`, locale)}
                data-cursor="view"
                className="ro-story-edition group relative block origin-top overflow-hidden"
              >
                <div data-offer-img className="absolute inset-0 overflow-hidden">
                  <RoImage
                    src={o.imagePath || PLATES[i % PLATES.length]}
                    alt=""
                    fill
                    sizes="(min-width: 1440px) 1360px, 94vw"
                    className="ro-story-edition__img object-cover"
                  />
                  <span className="ro-story-edition__veil absolute inset-0" aria-hidden />
                </div>
                <span className="ro-story-edition__frame" aria-hidden />

                <div className="relative grid min-h-[68svh] grid-rows-[auto_1fr_auto] gap-8 p-7 md:min-h-[72vh] md:p-14">
                  <div className="flex items-start justify-between gap-6">
                    <span className="ro-story-edition__n" aria-hidden>
                      <bdi dir="ltr">{`N°${String(i + 1).padStart(2, "0")}`}</bdi>
                    </span>
                    <Seal text={c.seal} id={`ro-seal-${o.id}`} />
                  </div>
                  <span />
                  <div className="max-w-2xl">
                    <h3 className="ro-story-offer__title">{localizedName(locale, o.titleAr, o.titleEn)}</h3>
                    <p className="ro-story-offer__sum mt-4">{localizedName(locale, o.summaryAr, o.summaryEn)}</p>
                    <span className="ro-story-link mt-8 w-fit">
                      {c.view}
                      <Arrow className="size-4 transition-transform group-hover:-translate-y-0.5" strokeWidth={1.5} aria-hidden />
                    </span>
                  </div>
                </div>
              </Link>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
