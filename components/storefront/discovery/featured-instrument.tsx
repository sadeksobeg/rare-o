"use client";

import Link from "next/link";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import type { Locale } from "@/lib/i18n/config";
import type { HomepageProduct } from "@/lib/catalog/homepage";
import { AddToCartButton } from "@/components/storefront/add-to-cart-button";
import { PriceBlock } from "@/components/storefront/catalog/price-block";
import { RoImage } from "@/components/ui/ro-image";
import { localizedName } from "@/lib/utils";
import { meaningful } from "@/lib/catalog/meaningful";
import { href } from "@/lib/href";
import { editorialImageForProduct } from "@/lib/storefront/editorial-image";
import { useDiscovery } from "./discovery-context";

/** Spotlight product panel for the home spotlight grid. */
export function FeaturedInstrument({
  dict,
  locale,
  product,
}: {
  dict: Dictionary;
  locale: Locale;
  product: HomepageProduct;
}) {
  const { openQuickView } = useDiscovery();
  const name = localizedName(locale, product.nameAr, product.nameEn, product.slug);
  const category = localizedName(
    locale,
    product.category.nameAr,
    product.category.nameEn
  );
  const description = localizedName(
    locale,
    meaningful(product.descriptionAr),
    meaningful(product.descriptionEn)
  );
  const available = product.availability !== "unavailable";
  const image =
    product.images.find((img) => !img.kind || img.kind === "image") ??
    product.images[0];
  const imagePath = editorialImageForProduct({
    path: image?.path,
    categorySlug: product.category.slug,
    seed: product.slug,
  });

  return (
    <article
      data-story-featured-body
      className="grid h-full overflow-hidden border border-ro-line bg-ro-paper will-change-transform md:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]"
    >
      <div
        data-story-featured-media
        className="relative aspect-[4/5] overflow-hidden bg-[var(--ro-ink-900)] will-change-transform md:aspect-auto md:min-h-[22rem]"
      >
        {imagePath ? (
          <RoImage
            src={imagePath}
            alt={name}
            fill
            sizes="(max-width: 768px) 100vw, 48vw"
            className="object-cover"
            priority
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center text-xs tracking-widest text-ro-canvas/40">
            {dict.brand}
          </div>
        )}
      </div>
      <div className="flex flex-col justify-between gap-5 p-6 md:p-8 lg:p-10">
        <div className="space-y-3">
          <p className="ro-type-overline text-ro-plum">
            {dict.home.featuredInstrumentEyebrow}
            {category ? ` · ${category}` : ""}
          </p>
          <h2 className="font-display text-3xl leading-tight tracking-wide md:text-4xl">
            <Link
              href={href(`/product/${product.slug}`, locale)}
              className="hover:text-ro-plum"
            >
              {name}
            </Link>
          </h2>
          {description ? (
            <p className="max-w-[36ch] text-base leading-relaxed text-ro-text-2">
              {description}
            </p>
          ) : null}
          <div className="flex flex-wrap items-end gap-2 pt-1">
            <PriceBlock
              price={Number(product.retailPrice)}
              compareAtPrice={
                product.compareAtPrice != null
                  ? Number(product.compareAtPrice)
                  : null
              }
              currency={product.currency}
              locale={locale}
              onRequestLabel={dict.product.priceOnRequest}
              wasLabel={dict.product.priceWas}
              nowLabel={dict.product.priceNow}
              onSaleLabel={dict.product.onSale}
            />
            <span className="text-xs text-ro-muted">
              {available ? dict.home.available : dict.home.unavailable}
            </span>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {available ? (
            <AddToCartButton
              productId={product.id}
              slug={product.slug}
              name={name}
              price={Number(product.retailPrice)}
              currency={product.currency}
              imagePath={imagePath}
              maxQuantity={product.stockQuantity ?? null}
              label={dict.home.requestPiece}
            />
          ) : null}
          <button
            type="button"
            onClick={() => openQuickView(product.id)}
            className="h-11 border border-ro-line px-4 text-sm font-semibold hover:border-ro-plum"
          >
            {dict.home.quickView}
          </button>
        </div>
      </div>
    </article>
  );
}
