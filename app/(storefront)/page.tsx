import type { Metadata } from "next";
import { HeroLcpPreload } from "@/components/brand/hero-lcp-preload";
import {
  jsonLdString,
  organizationJsonLd,
  storefrontMetadata,
  websiteJsonLd,
  withDefaultOgImage,
} from "@/lib/seo";
import { HomepageShell } from "@/components/storefront/discovery/homepage-shell";
import { CategoryExplorer } from "@/components/storefront/discovery/category-explorer";
import { FeaturedInstrument } from "@/components/storefront/discovery/featured-instrument";
import { HeroResonance } from "@/components/storefront/home/hero-resonance";
import { OudFolio } from "@/components/storefront/oud-folio";
import { SectionHeading } from "@/components/storefront/section-heading";
import { OfferCard } from "@/components/storefront/offer-card";
import { HandoffExplainer } from "@/components/storefront/handoff-explainer";
import { TraderBand } from "@/components/storefront/trader-band";
import { ProductGrid } from "@/components/storefront/catalog/product-grid";
import { Reveal } from "@/components/storefront/motion/reveal";
import { ButtonLink } from "@/components/ui/button";
import { getHomepageDiscoveryData } from "@/lib/catalog/homepage";
import { getRequestDictionary } from "@/lib/i18n/server";
import { href } from "@/lib/href";
import { HOME_OFFER_PLATE } from "@/lib/storefront/editorial-image";
import { localizedName } from "@/lib/utils";

export async function generateMetadata(): Promise<Metadata> {
  const { locale, dict } = await getRequestDictionary();
  return withDefaultOgImage(
    storefrontMetadata({
      locale,
      title: `${dict.brand} — ${dict.home.headline}`,
      description: dict.home.sub,
      path: "/",
    })
  );
}

/**
 * SF-01 Home — locked H1–H9 stack (D41b).
 * H1 Hero → H2 TrustStrip → H3 Featured → H4 Collections → H5 Offers →
 * H6 Latest → H7 EditorialSplit → H8 HandoffExplainer → H9 TraderBand
 */
export default async function HomePage() {
  const { locale, dict } = await getRequestDictionary();
  const data = await getHomepageDiscoveryData();

  const featuredId = data.featuredInstrument?.id;
  const latest = data.latest
    .filter((p) => p.id !== featuredId)
    .slice(0, 8);
  const latestFallback = latest.length > 0 ? latest : data.latest.slice(0, 8);
  const offers = data.offers.slice(0, 3);
  const featuredOffer = offers[0] ?? null;
  const sideOffers = offers.slice(1, 3);

  return (
    <HomepageShell dict={dict} locale={locale} data={data}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: jsonLdString(organizationJsonLd()),
        }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: jsonLdString(websiteJsonLd()),
        }}
      />
      <HeroLcpPreload />
      <div data-page="home" data-skin="h1-h9">
        {/* H1 */}
        <div data-home-block="H1">
          <HeroResonance dict={dict} locale={locale} />
        </div>

        <OudFolio locale={locale} />
        <div data-home-light className="h-px" aria-hidden />

        {/* H3 Featured */}
        {data.featuredInstrument ? (
          <section
            data-home-block="H3"
            className="relative overflow-hidden border-b border-ro-border bg-[linear-gradient(180deg,var(--ro-sand-100),color-mix(in_srgb,var(--ro-sand-100)_70%,#ddd5c8))]"
          >
            <div
              className="pointer-events-none absolute inset-0 opacity-50"
              aria-hidden
              style={{
                background:
                  "radial-gradient(ellipse 50% 60% at 85% 20%, color-mix(in srgb, var(--ro-plum-300) 16%, transparent), transparent 70%)",
              }}
            />
            <div className="relative mx-auto max-w-[1440px] px-5 py-16 md:px-8 md:py-28">
              <Reveal>
                <SectionHeading
                  eyebrow={dict.home.featuredEyebrow}
                  title={dict.home.featuredTitle}
                  className="mb-10"
                />
              </Reveal>
              <Reveal delayMs={120}>
                <div className="overflow-hidden rounded-[1.5rem] border border-ro-border bg-ro-paper/80 shadow-[0_30px_80px_-48px_rgba(11,8,13,0.55)]">
                  <FeaturedInstrument
                    dict={dict}
                    locale={locale}
                    product={data.featuredInstrument}
                  />
                </div>
              </Reveal>
            </div>
          </section>
        ) : null}

        {/* H4 Collections */}
        {data.categories.length > 0 ? (
          <section
            data-home-block="H4"
            className="relative overflow-hidden border-b border-ro-border bg-[linear-gradient(165deg,#efe8dc_0%,var(--ro-sand-100)_45%,#f7f3ea_100%)]"
          >
            <div
              className="pointer-events-none absolute inset-y-0 end-0 w-1/2 opacity-40"
              aria-hidden
              style={{
                background:
                  "radial-gradient(ellipse at 80% 30%, color-mix(in srgb, var(--ro-plum-300) 18%, transparent), transparent 55%)",
              }}
            />
            <div className="relative mx-auto max-w-[1440px] px-5 py-16 md:px-8 md:py-24">
              <Reveal>
                <CategoryExplorer
                  dict={dict}
                  locale={locale}
                  categories={data.categories}
                />
              </Reveal>
            </div>
          </section>
        ) : null}

        {/* H5 Offers */}
        {featuredOffer ? (
          <section
            data-home-block="H5"
            className="ro-inverse relative overflow-hidden border-b border-ro-line-on-dark bg-[var(--ro-ink-950)]"
          >
            <div
              className="pointer-events-none absolute -start-24 top-0 size-[28rem] rounded-full opacity-30 blur-3xl"
              style={{ background: "var(--ro-plum-300)" }}
              aria-hidden
            />
            <div className="relative mx-auto max-w-[1440px] px-5 py-16 md:px-8 md:py-24">
              <SectionHeading
                eyebrow={dict.home.featuredOfferEyebrow}
                title={dict.nav.offers}
                tone="dark"
                className="mb-10"
              />
              <div className="grid gap-5 lg:grid-cols-12">
                <div className={sideOffers.length ? "lg:col-span-7" : "lg:col-span-12"}>
                  <OfferCard
                    href={href(`/offers/${featuredOffer.slug}`, locale)}
                    title={localizedName(
                      locale,
                      featuredOffer.titleAr,
                      featuredOffer.titleEn,
                      featuredOffer.slug
                    )}
                    summary={localizedName(
                      locale,
                      featuredOffer.summaryAr,
                      featuredOffer.summaryEn
                    )}
                    imagePath={HOME_OFFER_PLATE}
                    eyebrow={dict.home.featuredOfferEyebrow}
                    ctaLabel={dict.home.featuredOfferCta}
                    tone="dark"
                    featured
                  />
                </div>
                {sideOffers.length > 0 ? (
                  <div className="flex flex-col gap-5 lg:col-span-5">
                    {sideOffers.map((offer) => (
                      <OfferCard
                        key={offer.id}
                        href={href(`/offers/${offer.slug}`, locale)}
                        title={localizedName(
                          locale,
                          offer.titleAr,
                          offer.titleEn,
                          offer.slug
                        )}
                        summary={localizedName(
                          locale,
                          offer.summaryAr,
                          offer.summaryEn
                        )}
                        ctaLabel={dict.home.featuredOfferCta}
                        tone="dark"
                        headingLevel={3}
                      />
                    ))}
                  </div>
                ) : null}
              </div>
            </div>
          </section>
        ) : null}

        {/* H6 Latest */}
        {latestFallback.length > 0 ? (
          <section
            id="latest"
            data-home-block="H6"
            className="border-b border-ro-border bg-[linear-gradient(180deg,#f7f3ea,var(--ro-sand-100))]"
          >
            <div className="mx-auto max-w-[1440px] px-5 py-16 md:px-8 md:py-24">
              <Reveal>
                <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
                  <SectionHeading title={dict.home.latestPieces} />
                  <ButtonLink
                    href={href("/catalog", locale)}
                    variant="text"
                    size="sm"
                  >
                    {dict.home.viewCollection}
                  </ButtonLink>
                </div>
              </Reveal>
              <Reveal delayMs={100}>
                <ProductGrid
                  products={latestFallback}
                  locale={locale}
                  dict={dict}
                />
              </Reveal>
            </div>
          </section>
        ) : null}

        {/* H8 Handoff */}
        <section
          data-home-block="H8"
          className="border-b border-ro-border bg-ro-canvas"
        >
          <HandoffExplainer dict={dict} />
        </section>

        {/* H9 Trader */}
        <div
          data-home-block="H9"
          className="relative overflow-hidden bg-[#0B080D] px-5 py-16 md:px-8 md:py-24"
        >
          <div
            className="pointer-events-none absolute inset-0 opacity-40"
            aria-hidden
            style={{
              background:
                "radial-gradient(ellipse 60% 50% at 50% 100%, color-mix(in srgb, var(--ro-plum-300) 30%, transparent), transparent 70%)",
            }}
          />
          <div className="relative mx-auto max-w-[1440px]">
            <TraderBand dict={dict} />
          </div>
        </div>
      </div>
    </HomepageShell>
  );
}
