import { OffersNav } from "@/components/admin/offers-nav";
import { PromoSlideEditor } from "@/components/admin/promo-slide-editor";
import { PROMO_LABELS } from "@/components/promo/promo-carousel-section";
import { getRequestDictionary } from "@/lib/i18n/server";
import { promoAdminCopy } from "@/lib/promos/admin-copy";

export default async function AdminCarouselNewPage() {
  const { locale } = await getRequestDictionary();
  const c = promoAdminCopy(locale);
  return (
    <section className="rad-root space-y-4 pb-8">
      <OffersNav current="carousel" ar={locale === "ar"} />
      <div className="rad-phead">
        <div>
          <h1>{c.newSlide}</h1>
          <p>{c.lead}</p>
        </div>
      </div>
      <div className="rad-pse-wrap">
        <PromoSlideEditor c={c} labels={PROMO_LABELS} uiLocale={locale} />
      </div>
    </section>
  );
}
