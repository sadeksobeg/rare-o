import Link from "next/link";
import { ArrowUpLeft, ArrowUpRight } from "lucide-react";
import type { Locale } from "@/lib/i18n/config";
import { RoImage } from "@/components/ui/ro-image";
import { cn } from "@/lib/utils";
import { offerTemplateIsWide, type OfferTemplate } from "@/lib/offers/templates";

export type OfferCardData = {
  id: string;
  template: OfferTemplate;
  title: string;
  summary: string;
  badge: string;
  highlights: string[];
  imagePath: string | null;
  plate: boolean;
  imageAlt: string;
  /** e.g. "حتى 31 ديسمبر" — already in the reader's language. */
  untilLabel?: string | null;
};

const PLATES = [
  "/story/photos/ney-oud-still.webp",
  "/story/photos/luthier-window.webp",
  "/story/photos/craftsman-dark.webp",
  "/story/photos/ouds-hanging.webp",
];

function Media({
  offer,
  index,
  sizes,
  className,
}: {
  offer: OfferCardData;
  index: number;
  sizes: string;
  className?: string;
}) {
  return (
    <RoImage
      src={offer.imagePath || PLATES[index % PLATES.length]!}
      alt={offer.imagePath ? offer.imageAlt : ""}
      fill
      sizes={sizes}
      className={cn("ro-otc__img", offer.plate ? "object-contain" : "object-cover", className)}
    />
  );
}

function Highlights({ items, numbered = false }: { items: string[]; numbered?: boolean }) {
  if (items.length === 0) return null;
  return (
    <ul className={cn("ro-otc__points", numbered && "is-numbered")}>
      {items.map((item, i) => (
        <li key={`${i}-${item}`}>
          {numbered ? (
            <span className="ro-otc__pn" aria-hidden>
              <bdi dir="ltr">{String(i + 1).padStart(2, "0")}</bdi>
            </span>
          ) : null}
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}

function Seal({ id, text }: { id: string; text: string }) {
  return (
    <svg viewBox="0 0 120 120" className="ro-edition__seal" aria-hidden>
      <defs>
        <path id={`seal-${id}`} d="M60,60 m-44,0 a44,44 0 1,1 88,0 a44,44 0 1,1 -88,0" />
      </defs>
      <circle cx="60" cy="60" r="56" className="ro-story-seal__ring" />
      <text className="ro-story-seal__text" direction="ltr">
        <textPath href={`#seal-${id}`}>{text.repeat(2)}</textPath>
      </text>
      <circle cx="60" cy="60" r="3" className="ro-story-seal__dot" />
    </svg>
  );
}

/**
 * One offer in the look its admin chose. Used by the storefront gallery and,
 * without a link, by the admin live preview, so both show the same thing.
 */
export function OfferTemplateCard({
  offer,
  index,
  locale,
  seal,
  cta,
  href,
  headingLevel = 2,
}: {
  offer: OfferCardData;
  index: number;
  locale: Locale;
  seal: string;
  cta: string;
  /** Without a link the card is a still preview. */
  href?: string;
  headingLevel?: 2 | 3;
}) {
  const Arrow = locale === "ar" ? ArrowUpLeft : ArrowUpRight;
  const Heading = headingLevel === 3 ? "h3" : "h2";
  const t = offer.template;
  const wide = offerTemplateIsWide(t);
  const isEd = t === "edition";
  const n = `N°${String(index + 1).padStart(2, "0")}`;

  const badge = offer.badge ? <span className="ro-otc__badge">{offer.badge}</span> : null;
  const until = offer.untilLabel ? <span className="ro-otc__until">{offer.untilLabel}</span> : null;
  const ctaLine = (
    <span className={cn("ro-otc__cta", isEd && "ro-edition__cta")}>
      {cta}
      <Arrow className="size-4" strokeWidth={1.5} aria-hidden />
    </span>
  );
  const title = <Heading className={cn("ro-otc__title", isEd && "ro-edition__title")}>{offer.title}</Heading>;
  const summary = offer.summary ? <p className={cn("ro-otc__sum", isEd && "ro-edition__sum")}>{offer.summary}</p> : null;

  let body: React.ReactNode;
  switch (t) {
    case "nocturne":
      body = (
        <>
          <div className="ro-otc__media">
            <Media offer={offer} index={index} sizes="(min-width: 900px) 46vw, 92vw" />
          </div>
          <div className="ro-otc__words">
            {badge}
            {title}
            {summary}
            <Highlights items={offer.highlights} />
            <div className="ro-otc__foot">
              {ctaLine}
              {until}
            </div>
          </div>
        </>
      );
      break;
    case "maqam":
      body = (
        <>
          <span className="ro-otc__star is-a" aria-hidden />
          <span className="ro-otc__star is-b" aria-hidden />
          {badge}
          <div className="ro-otc__medallion">
            <Media offer={offer} index={index} sizes="(min-width: 900px) 22vw, 60vw" />
          </div>
          {title}
          {summary}
          {until}
          {ctaLine}
        </>
      );
      break;
    case "occasion":
      body = (
        <>
          <span className="ro-otc__sparks" aria-hidden />
          <div className="ro-otc__words">
            {badge}
            {title}
            {summary}
            <Highlights items={offer.highlights} />
            <div className="ro-otc__foot">
              {ctaLine}
              {until}
            </div>
          </div>
          <div className="ro-otc__media">
            <Media offer={offer} index={index} sizes="(min-width: 900px) 36vw, 92vw" />
          </div>
        </>
      );
      break;
    case "atelier":
      body = (
        <>
          <div className="ro-otc__media">
            <Media offer={offer} index={index} sizes="(min-width: 900px) 40vw, 92vw" />
          </div>
          <div className="ro-otc__words">
            {badge}
            {title}
            {summary}
            <Highlights items={offer.highlights} numbered />
            <div className="ro-otc__foot">
              {ctaLine}
              {until}
            </div>
          </div>
        </>
      );
      break;
    case "solo":
      body = (
        <>
          <div className="ro-otc__media">
            <Media offer={offer} index={index} sizes="(min-width: 900px) 34vw, 90vw" />
            <span className="ro-otc__stamp" aria-hidden>
              <svg viewBox="0 0 120 120">
                <defs>
                  <path id={`stamp-${offer.id}`} d="M60,60 m-46,0 a46,46 0 1,1 92,0 a46,46 0 1,1 -92,0" />
                </defs>
                <circle cx="60" cy="60" r="57" />
                <circle cx="60" cy="60" r="35" />
                <text direction="ltr">
                  <textPath href={`#stamp-${offer.id}`}>ONE PIECE · قطعة واحدة · ONE PIECE · قطعة واحدة ·</textPath>
                </text>
                <text x="60" y="67" textAnchor="middle" className="is-one">1</text>
              </svg>
            </span>
          </div>
          <div className="ro-otc__words">
            {badge}
            {title}
            {summary}
            {until}
            {ctaLine}
          </div>
        </>
      );
      break;
    default:
      body = (
        <>
          <div className={`ro-edition__arch${offer.plate ? " is-plate" : ""}`}>
            <Media offer={offer} index={index} sizes="(min-width: 900px) 34vw, 90vw" className="ro-edition__img" />
            <span className="ro-edition__veil" aria-hidden />
            {badge}
            <span className="ro-edition__n" aria-hidden>
              <bdi dir="ltr">{n}</bdi>
            </span>
            <Seal id={offer.id} text={seal} />
          </div>
          <div className="ro-edition__body">
            {title}
            {summary}
            {until}
            {ctaLine}
          </div>
        </>
      );
  }

  const inner = href ? (
    <Link href={href} className="ro-otc__link ro-edition__link group">
      {body}
    </Link>
  ) : (
    <div className="ro-otc__link ro-edition__link">{body}</div>
  );

  return (
    <article
      className={cn("ro-otc", `ro-otc--${t}`, t === "edition" && "ro-edition", wide && "is-wide")}
      style={{ ["--i" as string]: String(index) }}
      data-template={t}
    >
      {inner}
    </article>
  );
}
