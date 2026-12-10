import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { PageStage } from "@/components/storefront/page-stage";
import { Reveal } from "@/components/storefront/motion/reveal";
import { ButtonLink } from "@/components/ui/button";
import { OfferGallery } from "@/components/offers/offer-gallery";
import { OfferCountdown } from "@/components/offers/offer-countdown";
import { offerFrames } from "@/lib/offers/gallery";
import { offerCardData } from "@/lib/offers/present";
import { getPublishedPublicOfferBySlug } from "@/lib/offers/service";
import { getRequestDictionary } from "@/lib/i18n/server";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { storefrontMetadata } from "@/lib/seo";
import { href } from "@/lib/href";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const { locale, dict } = await getRequestDictionary();
  const offer = await getPublishedPublicOfferBySlug(slug);
  if (!offer) {
    return storefrontMetadata({
      locale,
      title: `${dict.common.errorNotFound} — ${dict.brand}`,
      description: dict.offers.sub,
      path: `/offers/${slug}`,
      noIndex: true,
    });
  }
  const title =
    (locale === "ar"
      ? offer.titleAr || offer.titleEn
      : offer.titleEn || offer.titleAr) || dict.offers.title;
  const summary =
    (locale === "ar"
      ? offer.summaryAr || offer.summaryEn
      : offer.summaryEn || offer.summaryAr
    )?.trim() || dict.offers.sub;
  return storefrontMetadata({
    locale,
    title: `${title} — ${dict.brand}`,
    description: summary.slice(0, 160),
    path: `/offers/${offer.slug}`,
  });
}

export default async function PublicOfferDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const offer = await getPublishedPublicOfferBySlug(slug);
  if (!offer) notFound();

  const { locale, dict } = await getRequestDictionary();
  const title =
    locale === "ar"
      ? offer.titleAr || offer.titleEn
      : offer.titleEn || offer.titleAr;
  const summary =
    locale === "ar"
      ? offer.summaryAr || offer.summaryEn
      : offer.summaryEn || offer.summaryAr;
  const frames = offerFrames(offer);
  const card = offerCardData(offer, locale);
  const dark = card.template === "nocturne" || card.template === "solo" || card.template === "occasion";
  const coverAlt = card.imageAlt || title || offer.slug;
  const lede =
    card.badge ||
    (locale === "ar"
      ? "عرض من البيت. اسأل عنه على واتساب، والرد من فريقنا مباشرة."
      : "An offer from the house. Ask about it on WhatsApp; our team replies directly.");

  return (
    <article className="space-y-8 md:space-y-10" data-offer-template={card.template}>
      <PageStage locale={locale} mark="offer" title={title || dict.offers.title} body={lede}>
        <Link
          href={href("/offers", locale)}
          className="inline-flex items-center gap-2 text-sm text-[var(--ro-sand-100)]"
        >
          <ArrowRight className="size-3.5 rotate-180 rtl:rotate-0" aria-hidden />
          {dict.offers.back}
        </Link>
      </PageStage>

      <Reveal>
        <div className="px-4 pb-12 md:px-6">
          <section
            className={`ro-offer-page ro-offer-page--${card.template}`}
            aria-label={title || dict.offers.title}
          >
            <div>
              {frames.length > 0 ? (
                <OfferGallery
                  frames={frames}
                  title={coverAlt}
                  locale={locale}
                  frameClassName="max-h-[42rem]"
                />
              ) : null}
            </div>
            <div className="ro-offer-page__words">
              {card.badge ? <p className="ro-otc__badge">{card.badge}</p> : null}
              {offer.countdown && offer.endsAt && card.untilLabel ? (
                <OfferCountdown
                  endsAt={offer.endsAt.toISOString()}
                  locale={locale}
                  untilLabel={card.untilLabel}
                />
              ) : card.untilLabel ? (
                <p className="ro-offer-clock">
                  <small>{card.untilLabel}</small>
                </p>
              ) : null}
              {summary ? <div className="ro-offer-page__summary">{summary}</div> : null}
              {card.highlights.length > 0 ? (
                <ul
                  className={`ro-otc__points${card.template === "atelier" ? " is-numbered" : ""}`}
                >
                  {card.highlights.map((item, i) => (
                    <li key={`${i}-${item}`}>
                      {card.template === "atelier" ? (
                        <span className="ro-otc__pn" aria-hidden>
                          <bdi dir="ltr">{String(i + 1).padStart(2, "0")}</bdi>
                        </span>
                      ) : null}
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              ) : null}
              <div className="ro-offer-page__actions">
                <ButtonLink
                  href={href(`/request?offer=${encodeURIComponent(offer.slug)}`, locale)}
                  variant={dark ? "inverse-primary" : "primary"}
                >
                  {dict.offers.askAbout}
                </ButtonLink>
                {offer.product ? (
                  <ButtonLink
                    href={href(`/product/${offer.product.slug}`, locale)}
                    variant={dark ? "inverse-secondary" : "secondary"}
                  >
                    {dict.home.viewProduct}
                  </ButtonLink>
                ) : (
                  <ButtonLink
                    href={href("/catalog", locale)}
                    variant={dark ? "inverse-secondary" : "secondary"}
                  >
                    {dict.nav.catalog}
                  </ButtonLink>
                )}
              </div>
              {offer.product ? (
                <div className="ro-offer-page__product">
                  <p>{dict.offers.relatedProduct}</p>
                  <p>
                    {locale === "ar"
                      ? offer.product.nameAr || offer.product.nameEn
                      : offer.product.nameEn || offer.product.nameAr}
                  </p>
                </div>
              ) : null}
            </div>
          </section>
        </div>
      </Reveal>
    </article>
  );
}
