import type { Locale } from "@/lib/i18n/config";
import { href } from "@/lib/href";
import { OfferTemplateCard, type OfferCardData } from "@/components/offers/offer-template-card";
import { offerTemplateIsWide } from "@/lib/offers/templates";

export type ShowcaseOffer = OfferCardData & { slug: string };

/** Offers in the look each admin chose, in a contained, staggered gallery. */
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
  /** Shown beside a single narrow offer so one card never sits alone. */
  aside: { title: string; body: string };
}) {
  const single = offers.length === 1 && !offerTemplateIsWide(offers[0]!.template);

  return (
    <div className={`ro-showcase ${single ? "is-single" : ""}`}>
      {single ? (
        <div className="ro-showcase__aside">
          <p className="ro-showcase__kicker">{aside.title}</p>
          <p className="ro-showcase__lead">{aside.body}</p>
        </div>
      ) : null}
      <ol className="ro-showcase__grid">
        {offers.map((o, i) => (
          <li key={o.id} className={offerTemplateIsWide(o.template) ? "is-wide" : undefined}>
            <OfferTemplateCard
              offer={o}
              index={i}
              locale={locale}
              seal={seal}
              cta={cta}
              href={href(`/offers/${o.slug}`, locale)}
            />
          </li>
        ))}
      </ol>
    </div>
  );
}
