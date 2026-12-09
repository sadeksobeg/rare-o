import Link from "next/link";
import { ArrowUpLeft, ArrowUpRight } from "lucide-react";
import type { Locale } from "@/lib/i18n/config";
import { RoImage } from "@/components/ui/ro-image";
import { href } from "@/lib/href";
import { localizedName } from "@/lib/utils";

const PLATES = [
  "/story/photos/ney-oud-still.webp",
  "/story/photos/luthier-window.webp",
  "/story/photos/craftsman-dark.webp",
  "/story/photos/ouds-hanging.webp",
];

export type ShowcaseOffer = {
  id: string;
  slug: string;
  titleAr: string;
  titleEn: string;
  summaryAr: string;
  summaryEn: string;
  imagePath: string | null;
  plate?: boolean;
};

/** Offers as collectible editions: arched cards in a contained, staggered gallery. */
export function OffersShowcase({
  offers,
  locale,
  seal,
  cta,
  aside,
}: {
  offers: ShowcaseOffer[];
  locale: Locale;
  seal: string;
  cta: string;
  /** Shown beside a single offer so one card never sits alone. */
  aside: { title: string; body: string };
}) {
  const Arrow = locale === "ar" ? ArrowUpLeft : ArrowUpRight;
  const single = offers.length === 1;

  return (
    <div className={`ro-showcase ${single ? "is-single" : ""}`}>
      {single ? (
        <div className="ro-showcase__aside">
          <p className="ro-showcase__kicker">{aside.title}</p>
          <p className="ro-showcase__lead">{aside.body}</p>
        </div>
      ) : null}
      <ol className="ro-showcase__grid">
        {offers.map((o, i) => {
          const title = localizedName(locale, o.titleAr, o.titleEn, o.slug);
          return (
            <li key={o.id} className="ro-edition" style={{ ["--i" as string]: String(i) }}>
              <Link href={href(`/offers/${o.slug}`, locale)} className="ro-edition__link group">
                <div className={`ro-edition__arch${o.plate ? " is-plate" : ""}`}>
                  <RoImage
                    src={o.imagePath || PLATES[i % PLATES.length]}
                    alt=""
                    fill
                    sizes="(min-width: 900px) 34vw, 90vw"
                    className="ro-edition__img object-cover"
                  />
                  <span className="ro-edition__veil" aria-hidden />
                  <span className="ro-edition__n" aria-hidden>
                    <bdi dir="ltr">{`N°${String(i + 1).padStart(2, "0")}`}</bdi>
                  </span>
                  <svg viewBox="0 0 120 120" className="ro-edition__seal" aria-hidden>
                    <defs>
                      <path id={`seal-${o.id}`} d="M60,60 m-44,0 a44,44 0 1,1 88,0 a44,44 0 1,1 -88,0" />
                    </defs>
                    <circle cx="60" cy="60" r="56" className="ro-story-seal__ring" />
                    <text className="ro-story-seal__text" direction="ltr">
                      <textPath href={`#seal-${o.id}`}>{seal.repeat(2)}</textPath>
                    </text>
                    <circle cx="60" cy="60" r="3" className="ro-story-seal__dot" />
                  </svg>
                </div>
                <div className="ro-edition__body">
                  <h2 className="ro-edition__title">{title}</h2>
                  <p className="ro-edition__sum">{localizedName(locale, o.summaryAr, o.summaryEn)}</p>
                  <span className="ro-edition__cta">
                    {cta}
                    <Arrow className="size-4" strokeWidth={1.5} aria-hidden />
                  </span>
                </div>
              </Link>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
