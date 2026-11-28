import { notFound } from "next/navigation";
import { OffersNav } from "@/components/admin/offers-nav";
import { PromoSlideEditor } from "@/components/admin/promo-slide-editor";
import { PROMO_LABELS } from "@/components/promo/promo-carousel-section";
import { getRequestDictionary } from "@/lib/i18n/server";
import { promoAdminCopy } from "@/lib/promos/admin-copy";
import { getPromoBandById } from "@/lib/promos/service";

export const dynamic = "force-dynamic";

export default async function AdminCarouselEditPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { locale } = await getRequestDictionary();
  const c = promoAdminCopy(locale);
  const b = await getPromoBandById(id);
  if (!b) notFound();
  const title = (locale === "ar" ? b.titleAr || b.titleEn : b.titleEn || b.titleAr) || b.slug;
  return (
    <section className="rad-root space-y-4 pb-8">
      <OffersNav current="carousel" ar={locale === "ar"} />
      <div className="rad-phead">
        <div>
          <h1>{title}</h1>
          <p>{c.lead}</p>
        </div>
      </div>
      <div className="rad-pse-wrap">
        <PromoSlideEditor
          c={c}
          labels={PROMO_LABELS}
          uiLocale={locale}
          slide={{
            ...b,
            startsAt: b.startsAt ? b.startsAt.toISOString() : null,
            endsAt: b.endsAt ? b.endsAt.toISOString() : null,
          }}
        />
      </div>
    </section>
  );
}
