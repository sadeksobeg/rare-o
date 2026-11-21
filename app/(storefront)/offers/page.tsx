import type { Metadata } from "next";
import { OfferCard } from "@/components/storefront/offer-card";
import { PageBody, PageStage } from "@/components/storefront/page-stage";
import { EmptyState } from "@/components/ui/empty-state";
import { listPublishedPublicOffers } from "@/lib/offers/service";
import { getRequestDictionary } from "@/lib/i18n/server";
import { storefrontMetadata } from "@/lib/seo";
import { localizedName } from "@/lib/utils";
import { href } from "@/lib/href";

export async function generateMetadata(): Promise<Metadata> {
  const { locale, dict } = await getRequestDictionary();
  return storefrontMetadata({
    locale,
    title: `${dict.offers.title} — ${dict.brand}`,
    description: dict.offers.sub,
    path: "/offers",
  });
}

export default async function PublicOffersPage() {
  const offers = await listPublishedPublicOffers();
  const { locale, dict } = await getRequestDictionary();
  const [lead, ...rest] = offers;

  return (
    <div className="relative space-y-8 md:space-y-12">
      <PageStage
        locale={locale}
        mark="rose"
        eyebrow={dict.offers.title}
        title={
          locale === "ar" ? "ما ندر، يُعرض قليلاً." : "What is rare is shown sparingly."
        }
        body={dict.offers.sub}
      />

      {offers.length === 0 ? (
        <EmptyState
          title={dict.offers.empty}
          actionHref={href("/catalog", locale)}
          actionLabel={dict.nav.catalog}
        />
      ) : (
        <div className="space-y-8 md:space-y-10">
          {lead ? (
            <PageBody className="overflow-hidden !p-0 md:!p-0">
              <OfferCard
                featured
                tone="dark"
                href={href(`/offers/${lead.slug}`, locale)}
                title={localizedName(
                  locale,
                  lead.titleAr,
                  lead.titleEn,
                  lead.slug
                )}
                summary={localizedName(locale, lead.summaryAr, lead.summaryEn)}
                imagePath={lead.imagePath || lead.product?.images?.[0]?.path || null}
                eyebrow={dict.home.featuredOfferEyebrow}
                ctaLabel={dict.offers.viewOffer}
              />
            </PageBody>
          ) : null}
          {rest.length > 0 ? (
            <ul className="grid gap-5 sm:grid-cols-2 md:gap-7">
              {rest.map((o) => (
                <li key={o.id}>
                  <OfferCard
                    href={href(`/offers/${o.slug}`, locale)}
                    title={localizedName(
                      locale,
                      o.titleAr,
                      o.titleEn,
                      o.slug
                    )}
                    summary={localizedName(
                      locale,
                      o.summaryAr,
                      o.summaryEn
                    )}
                    imagePath={o.imagePath || o.product?.images?.[0]?.path || null}
                    eyebrow={dict.offers.eyebrow}
                    ctaLabel={dict.offers.viewOffer}
                  />
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      )}
    </div>
  );
}
