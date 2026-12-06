import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import {
  getPublishedProductBySlug,
  listRelatedPublishedProducts,
} from "@/lib/catalog/service";
import { buildPiece } from "@/lib/catalog/piece";
import { getRequestDictionary } from "@/lib/i18n/server";
import { HandoffExplainer } from "@/components/storefront/handoff-explainer";
import { ShippingEstimator } from "@/components/storefront/shipping/shipping-estimator";
import { PriceBlock } from "@/components/storefront/catalog/price-block";
import { ProductBadges } from "@/components/storefront/catalog/product-badges";
import { PieceBuy, PieceShare } from "@/components/storefront/piece/piece-buy";
import { PieceRelated } from "@/components/storefront/piece/piece-related";
import { PieceStage } from "@/components/storefront/piece/piece-stage";
import { ReturnPolicyPanel } from "@/components/storefront/returns/return-policy-panel";
import { pieceCopy, pieceLeft, pieceQuestion } from "@/lib/storefront/piece-copy";
import { resolveBusinessE164OrNull } from "@/lib/whatsapp/business-number";
import { href } from "@/lib/href";
import { localizedName } from "@/lib/utils";
import { meaningful } from "@/lib/catalog/meaningful";
import { loadReturnPolicyBundle } from "@/lib/returns/ensure";
import { resolveReturnPolicy } from "@/lib/returns/policy";
import {
  absoluteUrl,
  breadcrumbJsonLd,
  jsonLdString,
  productJsonLd,
  storefrontMetadata,
} from "@/lib/seo";

function pickDescription(
  locale: "ar" | "en",
  product: { descriptionAr: string | null; descriptionEn: string | null }
) {
  // "Null", "فارغ" and the like are not descriptions: never shown, never sent to search engines
  const a = meaningful(product.descriptionAr);
  const e = meaningful(product.descriptionEn);
  return locale === "ar" ? a || e : e || a;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const { locale, dict } = await getRequestDictionary();
  const product = await getPublishedProductBySlug(slug);
  if (!product) {
    return storefrontMetadata({
      locale,
      title: `${dict.common.errorNotFound} — ${dict.brand}`,
      description: dict.seo.productFallbackDescription,
      path: `/product/${slug}`,
      noIndex: true,
    });
  }
  const name =
    (locale === "ar"
      ? product.nameAr || product.nameEn
      : product.nameEn || product.nameAr) || product.slug;
  const description =
    pickDescription(locale, product)?.trim() ||
    dict.seo.productFallbackDescription;
  const base = storefrontMetadata({
    locale,
    title: `${name} — ${dict.brand}`,
    description: description.slice(0, 160),
    path: `/product/${product.slug}`,
  });
  const image = product.images[0];
  return {
    ...base,
    openGraph: {
      ...base.openGraph,
      ...(image ? { images: [{ url: absoluteUrl(image.path) }] } : {}),
    },
  };
}

export default async function ProductPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const product = await getPublishedProductBySlug(slug);
  if (!product) notFound();

  const { locale, dict } = await getRequestDictionary();
  const name =
    locale === "ar"
      ? product.nameAr || product.nameEn
      : product.nameEn || product.nameAr;
  const description = pickDescription(locale, product);
  const available = product.availability === "available";

  const priceNumber = Number(product.retailPrice);
  const compareAtPriceNumber =
    product.compareAtPrice != null ? Number(product.compareAtPrice) : null;
  const jsonLd = productJsonLd({
    name: name || product.slug,
    description: description || undefined,
    images: product.images
      .filter((img) => img.kind !== "audio")
      .map((img) => absoluteUrl(img.path)),
    price: Number.isFinite(priceNumber) ? priceNumber : null,
    currency:
      product.currency && /^[A-Z]{3}$/.test(product.currency)
        ? product.currency
        : null,
    url: absoluteUrl(href(`/product/${product.slug}`, locale)),
    available,
  });

  const displayName = name || product.slug;
  const categoryName = product.category
    ? localizedName(locale, product.category.nameAr, product.category.nameEn)
    : "";
  const copy = pieceCopy(locale);
  const [piece, related, wa, returnBundle] = await Promise.all([
    buildPiece(product, locale, dict),
    listRelatedPublishedProducts(product.categoryId, product.id),
    resolveBusinessE164OrNull(),
    loadReturnPolicyBundle(),
  ]);
  const returnPolicy = resolveReturnPolicy({
    priceUsd: Number.isFinite(priceNumber) ? priceNumber : null,
    enabled: returnBundle.enabled,
    productExcluded: Boolean(product.returnsExcluded),
    copy: returnBundle.copy,
    tiers: returnBundle.tiers,
  });
  const path = href(`/product/${product.slug}`, locale);
  const askHref = wa
    ? `https://wa.me/${wa}?text=${encodeURIComponent(pieceQuestion(locale, displayName, absoluteUrl(path)))}`
    : null;
  const stock = product.stockQuantity ?? null;
  const low = stock != null && stock > 0 && stock <= product.lowStockThreshold;
  const item = {
    productId: product.id,
    slug: product.slug,
    name: displayName,
    price: priceNumber,
    currency: product.currency ?? "",
    imagePath: piece.views[0]?.path ?? null,
  };
  const labels = {
    add: dict.product.addToCart,
    short: locale === "ar" ? "أضف إلى الطلب" : "Add to list",
    added: dict.product.added,
    cart: dict.product.viewCart,
    cartHref: href("/cart", locale),
    limit:
      stock == null
        ? undefined
        : locale === "ar"
          ? `الحد الأقصى المتاح ${stock} قطعة`
          : `Maximum available is ${stock}`,
  };
  const price = (
    <PriceBlock
      size="pdp"
      className="ro-pc-price"
      price={priceNumber}
      compareAtPrice={compareAtPriceNumber}
      currency={product.currency}
      locale={locale}
      onRequestLabel={dict.product.priceOnRequest}
      wasLabel={dict.product.priceWas}
      nowLabel={dict.product.priceNow}
      onSaleLabel={dict.product.onSale}
    />
  );
  const trail = [
    { name: dict.nav.home, path: href("/", locale) },
    { name: dict.nav.catalog, path: href("/catalog", locale) },
    ...(categoryName && product.category?.slug
      ? [{ name: categoryName, path: href(`/catalog?category=${product.category.slug}`, locale) }]
      : []),
  ];

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(jsonLd) }} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLdString(breadcrumbJsonLd([...trail, { name: displayName, path }])) }}
      />
      <PieceStage
        piece={piece}
        locale={locale}
        crumbs={
          <nav aria-label={dict.product.breadcrumb} className="ro-pc-crumbs">
            <ol>
              {trail.map((c) => (
                <li key={c.path}>
                  <Link href={c.path}>{c.name}</Link>
                  <ChevronRight className="size-3.5 rtl:rotate-180" aria-hidden />
                </li>
              ))}
              <li aria-current="page">{displayName}</li>
            </ol>
          </nav>
        }
        badges={
          <ProductBadges
            product={{
              badgeNew: product.badgeNew,
              badgeFeatured: product.badgeFeatured,
              badgeSale: product.badgeSale,
              retailPrice: priceNumber,
              compareAtPrice: compareAtPriceNumber,
            }}
            locale={locale}
            className="ro-pc-badges"
          />
        }
        buy={
          <>
            <div className="ro-pc-priceline">
              {price}
              {!available ? <p className="ro-pc-state">{dict.product.unavailable}</p> : low ? <p className="ro-pc-state">{pieceLeft(locale, stock)}</p> : null}
            </div>
            <div id="pdp-cta">
              {available ? (
                <PieceBuy item={item} stock={stock} labels={labels} copy={copy} />
              ) : (
                <p className="ro-pc-unavailable">{dict.product.unavailableReason}</p>
              )}
            </div>
            <PieceShare name={displayName} askHref={askHref} copy={copy} />
          </>
        }
        dock={
          available ? (
            <>
              {price}
              <PieceBuy compact item={item} stock={stock} labels={labels} copy={copy} />
            </>
          ) : undefined
        }
      >
        <section className="ro-pc-order ro-story-light" aria-labelledby="piece-order">
          <div className="ro-pc-order__in">
            <div>
              <h2 id="piece-order" className="ro-pc-h2">
                {copy.order}
              </h2>
              <HandoffExplainer dict={dict} compact />
              <ul className="ro-pc-trust">
                {[dict.product.trustNoPayment, dict.product.trustHandoff, dict.product.trustWhatsApp].map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ul>
            </div>
            <ShippingEstimator
              locale={locale}
              mode="pdp"
              productId={product.id}
              initialWeightKg={product.weightKg != null ? Number(product.weightKg) : null}
              oudUnitCount={1}
            />
          </div>
        </section>
        {returnPolicy.showPanel ? (
          <ReturnPolicyPanel
            productId={product.id}
            productName={displayName}
            productSlug={product.slug}
            windowDays={returnPolicy.windowDays}
            changeOfMindEligible={returnPolicy.changeOfMindEligible}
            productExcluded={returnPolicy.productExcluded}
            copy={returnBundle.copy}
            locale={locale}
            dict={dict}
          />
        ) : null}
        <PieceRelated products={related} locale={locale} title={copy.related} onRequestLabel={dict.product.priceOnRequest} />
      </PieceStage>
    </>
  );
}
