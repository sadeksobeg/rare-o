import Link from "next/link";
import { Sparkles } from "lucide-react";
import { notFound } from "next/navigation";
import { OfferGallery } from "@/components/offers/offer-gallery";
import { Reveal } from "@/components/motion/reveal";
import { OfferTraderPrice } from "@/components/offers/offer-trader-price";
import { TraderPageHeader } from "@/components/trader/page-header";
import { requireTraderSession } from "@/lib/auth/trader-session";
import { offerFrames } from "@/lib/offers/gallery";
import { getPublishedTraderOfferBySlug } from "@/lib/offers/service";
import { getRequestDictionary } from "@/lib/i18n/server";

/**
 * Trader-facing offer detail — stays inside /trader so the portal shell
 * (deals, wholesale, nav) is never replaced by the public storefront.
 */
export default async function TraderOfferDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  await requireTraderSession();
  const { slug } = await params;
  const offer = await getPublishedTraderOfferBySlug(slug);
  if (!offer) notFound();

  const { locale, dict } = await getRequestDictionary();
  const t = dict.trader;
  const title =
    locale === "ar"
      ? offer.titleAr || offer.titleEn
      : offer.titleEn || offer.titleAr;
  const summary =
    locale === "ar"
      ? offer.summaryAr || offer.summaryEn
      : offer.summaryEn || offer.summaryAr;
  const productName = offer.product
    ? locale === "ar"
      ? offer.product.nameAr || offer.product.nameEn
      : offer.product.nameEn || offer.product.nameAr
    : null;
  const frames = offerFrames(offer);

  return (
    <section className="space-y-6 pb-[calc(68px+env(safe-area-inset-bottom,0px)+24px)] min-[901px]:pb-0">
      <TraderPageHeader
        title={title}
        description={summary || t.offersLead}
        icon={<Sparkles className="size-5" strokeWidth={1.5} />}
        backHref="/trader/offers"
        backLabel={t.offersBack}
      />

      {frames.length > 0 ? (
        <Reveal variant="scale" className="max-w-xl">
          <OfferGallery frames={frames} title={title || offer.slug} />
        </Reveal>
      ) : null}

      {offer.traderPrice != null ? (
        <Reveal delayMs={60}>
          <div className="rad-card max-w-2xl p-5">
            <OfferTraderPrice price={offer.traderPrice} currency={offer.traderCurrency} locale={locale} large />
          </div>
        </Reveal>
      ) : null}

      {summary ? (
        <Reveal delayMs={80}>
          <div className="rad-card max-w-2xl whitespace-pre-wrap p-5 text-base leading-relaxed text-[color:var(--rad-tx2)]">
            {summary}
          </div>
        </Reveal>
      ) : null}

      {offer.product && productName ? (
        <Reveal delayMs={140}>
          <div className="rad-card max-w-2xl p-5">
            <p className="text-xs font-semibold text-[color:var(--rad-ac)]">
              {t.offersRelatedProduct}
            </p>
            <p
              className="mt-2 text-xl font-semibold text-[color:var(--rad-tx)]"
              style={{ fontFamily: "var(--rad-font, inherit)" }}
            >
              {productName}
            </p>
          </div>
        </Reveal>
      ) : null}

      <Reveal delayMs={180}>
        <div className="flex flex-wrap gap-3">
          <Link
            href={`/trader/deals/new?title=${encodeURIComponent(title)}`}
            className="rad-btn rad-pri min-h-11 active:scale-[0.97] motion-reduce:active:scale-100"
          >
            {t.offersStartDeal}
          </Link>
          <Link href="/trader/offers" className="rad-btn rad-gh min-h-11">
            {t.offersBack}
          </Link>
        </div>
      </Reveal>
    </section>
  );
}
