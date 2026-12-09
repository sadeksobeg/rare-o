import type { Metadata } from "next";
import { PageStage } from "@/components/storefront/page-stage";
import { OffersShowcase } from "@/components/storefront/pages/offers-showcase";
import { storyCopy } from "@/lib/storefront/story-copy";
import { EmptyState } from "@/components/ui/empty-state";
import { listPublishedPublicOffers } from "@/lib/offers/service";
import { offerFrames } from "@/lib/offers/gallery";
import { getRequestDictionary } from "@/lib/i18n/server";
import { storefrontMetadata } from "@/lib/seo";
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
        <OffersShowcase
          locale={locale}
          seal={storyCopy(locale).offers.seal}
          cta={dict.offers.viewOffer}
          aside={{
            title: locale === "ar" ? "اختيار البيت" : "The house selection",
            body:
              locale === "ar"
                ? "قطع منتقاة بعناية، يُستكمل طلب كل منها معك مباشرة على واتساب."
                : "Carefully selected pieces; each request is completed with you directly on WhatsApp.",
          }}
          offers={offers.map((o) => {
            const frame = offerFrames(o)[0];
            return {
              id: o.id,
              slug: o.slug,
              titleAr: o.titleAr,
              titleEn: o.titleEn,
              summaryAr: o.summaryAr,
              summaryEn: o.summaryEn,
              imagePath: frame?.path ?? null,
              plate: frame?.plate === true,
            };
          })}
        />
      )}
    </div>
  );
}
