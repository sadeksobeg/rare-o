import { PublicOfferForm } from "@/components/admin/public-offer-form";
import { adminOfferState } from "@/lib/offers/admin-state";
import { Card, DetailBack, DetailHeader } from "@/components/ui-kit";
import { uiVisibleDealWhere } from "@/lib/admin/ui-hidden";
import { prisma } from "@/lib/db/prisma";
import { getRequestDictionary } from "@/lib/i18n/server";
import { parseOfferGallery } from "@/lib/offers/gallery";
import { liveStateTone, offerAdminCopy } from "@/lib/offers/admin-copy";
import { notFound } from "next/navigation";

export default async function AdminOfferDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { locale, dict } = await getRequestDictionary();
  const a = dict.admin;
  const u = dict.adminUi;
  const offer = await prisma.publicCuratedOffer.findUnique({
    where: { id },
    include: {
      product: { select: { slug: true, stockQuantity: true, stockOffer: true, wholesaleFromOffer: true } },
    },
  });
  if (!offer) notFound();

  const [deals, products] = await Promise.all([
    prisma.dealProposal.findMany({
      where: uiVisibleDealWhere(),
      orderBy: { updatedAt: "desc" },
      take: 100,
      select: { id: true, reference: true, title: true },
    }),
    prisma.product.findMany({
      where: { status: "published" },
      orderBy: { nameEn: "asc" },
      select: {
        id: true,
        slug: true,
        nameEn: true,
        nameAr: true,
        stockQuantity: true,
        stockOffer: true,
        wholesaleFromOffer: true,
        images: { orderBy: { sortOrder: "asc" }, take: 1, select: { path: true } },
      },
    }),
  ]);
  const productOptions = products.map((p) => ({
    id: p.id,
    slug: p.slug,
    nameEn: p.nameEn,
    nameAr: p.nameAr,
    image: p.images[0]?.path ?? null,
    stockQuantity: p.stockQuantity,
    stockOffer: p.stockOffer,
    wholesaleFromOffer: p.wholesaleFromOffer,
  }));

  const title =
    (locale === "ar"
      ? offer.titleAr || offer.titleEn
      : offer.titleEn || offer.titleAr) || offer.slug;
  const live = adminOfferState(offer);

  return (
    <section data-admin-offer-detail="" className="space-y-5 pb-8">
      <DetailBack href="/admin/offers">{a.offers}</DetailBack>
      <DetailHeader
        reference={title}
        mono={false}
        status={offerAdminCopy(locale).states[live]}
        statusTone={liveStateTone(live)}
        meta={
          <bdi dir="ltr" className="rad-mono">
            {offer.slug}
          </bdi>
        }
      />
      <Card aria-label={`${u.detail.editOffer}: ${title}`}>
        <div className="px-4 py-5 sm:px-5 sm:py-6">
          <PublicOfferForm
            offer={{
              id: offer.id,
              slug: offer.slug,
              titleAr: offer.titleAr,
              titleEn: offer.titleEn,
              summaryAr: offer.summaryAr,
              summaryEn: offer.summaryEn,
              imagePath: offer.imagePath,
              imagePlate: offer.imagePlate,
              gallery: parseOfferGallery(offer.gallery),
              audience: offer.audience,
              dealProposalId: offer.dealProposalId,
              productId: offer.productId,
              sortOrder: offer.sortOrder,
              status: offer.status,
              template: offer.template,
              startsAt: offer.startsAt?.toISOString() ?? null,
              endsAt: offer.endsAt?.toISOString() ?? null,
              badgeAr: offer.badgeAr,
              badgeEn: offer.badgeEn,
              highlightsAr: offer.highlightsAr,
              highlightsEn: offer.highlightsEn,
              imageAltAr: offer.imageAltAr,
              imageAltEn: offer.imageAltEn,
              countdown: offer.countdown,
              endsWhenSoldOut: offer.endsWhenSoldOut,
              traderPrice: offer.traderPrice != null ? Number(offer.traderPrice) : null,
              traderCurrency: offer.traderCurrency,
            }}
            deals={deals}
            products={productOptions}
            labels={dict.adminUi}
            locale={locale}
          />
        </div>
      </Card>
    </section>
  );
}
