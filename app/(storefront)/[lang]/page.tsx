import type { Metadata } from "next";
import {
  jsonLdString,
  organizationJsonLd,
  storefrontMetadata,
  websiteJsonLd,
  withDefaultOgImage,
} from "@/lib/seo";
import { HomepageShell } from "@/components/storefront/discovery/homepage-shell";
import { getHomepageDiscoveryData } from "@/lib/catalog/homepage";
import { getRequestDictionary } from "@/lib/i18n/server";
import { storyCopy } from "@/lib/storefront/story-copy";
import { StoryFrame } from "@/components/storefront/story/story-frame";
import { ChapterOverture } from "@/components/storefront/story/chapter-overture";
import { ChapterWood } from "@/components/storefront/story/chapter-wood";
import { ChapterBowl } from "@/components/storefront/story/chapter-bowl";
import { ChapterRose } from "@/components/storefront/story/chapter-rose";
import { ChapterStrings } from "@/components/storefront/story/chapter-strings";
import { ChapterCollection } from "@/components/storefront/story/chapter-collection";
import { ChapterOffers } from "@/components/storefront/story/chapter-offers";
import {
  ChapterFinale,
  ChapterRitual,
  ChapterTraders,
} from "@/components/storefront/story/chapter-closing";
import { StoryCursor } from "@/components/storefront/story/story-cursor";
import { PromoCarouselSection } from "@/components/promo/promo-carousel-section";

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
 * SF-01 Home — storytelling «من الخشب إلى الصوت» (docs/storefront/STORY-DIRECTION.md).
 * 00 Overture → 01 Wood → 02 Bowl → 03 Rose → 04 Strings → 05 Collection →
 * 06 Offers → 07 Ritual → 08 Traders → 09 Finale
 */
export default async function HomePage() {
  const { locale, dict } = await getRequestDictionary();
  const data = await getHomepageDiscoveryData();
  const copy = storyCopy(locale);

  const featured = data.featuredInstrument;
  const pieces = [
    ...(featured ? [featured] : []),
    ...data.latest.filter((p) => p.id !== featured?.id),
  ].slice(0, 8);

  return (
    <HomepageShell dict={dict} locale={locale} data={data}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLdString(organizationJsonLd()) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLdString(websiteJsonLd()) }}
      />
      <div data-page="home" data-skin="story" className="ro-story">
        {/* occasion slides set by the house (nothing when none is running) */}
        <PromoCarouselSection audience="public" locale={locale} />
        <StoryFrame>
        <ChapterOverture copy={copy} locale={locale} />
        <ChapterWood copy={copy} locale={locale} />
        <ChapterBowl copy={copy} />
        <ChapterRose copy={copy} />
        <ChapterStrings copy={copy} locale={locale} />
        <ChapterCollection copy={copy} locale={locale} products={pieces} />
        <ChapterOffers copy={copy} locale={locale} offers={data.offers.slice(0, 4)} />
        <ChapterRitual copy={copy} locale={locale} piece={pieces[0] ?? null} />
        <ChapterTraders copy={copy} locale={locale} />
        <ChapterFinale copy={copy} locale={locale} />
        </StoryFrame>
        <StoryCursor labels={copy.cursor} />
      </div>
    </HomepageShell>
  );
}
