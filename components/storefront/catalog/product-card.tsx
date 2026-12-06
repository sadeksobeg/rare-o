import Link from "next/link";
import { CatalogCardMedia } from "@/components/storefront/catalog/catalog-card-media";
import { AvailabilityChip } from "@/components/storefront/catalog/availability-chip";
import { PriceBlock } from "@/components/storefront/catalog/price-block";
import { ProductBadges } from "@/components/storefront/catalog/product-badges";
import { QuickAddButton } from "@/components/storefront/catalog/quick-add-button";
import { DEFAULT_DEPTH_ELLIPSE, isDepthFieldPresentation } from "@/lib/catalog/depth-field";
import { href } from "@/lib/href";
import type { Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { editorialImageForProduct } from "@/lib/storefront/editorial-image";
import { cn, localizedName } from "@/lib/utils";

export type CatalogCardProduct = {
  id: string;
  slug: string;
  nameAr: string;
  nameEn: string;
  modelNameAr?: string | null;
  modelNameEn?: string | null;
  modelNumber?: string | null;
  retailPrice: { toString(): string } | number | string | null;
  compareAtPrice?: { toString(): string } | number | string | null;
  currency: string | null;
  availability: string;
  stockQuantity?: number | null;
  badgeNew?: boolean;
  badgeFeatured?: boolean;
  badgeSale?: boolean;
  mediaPresentation?: string | null;
  category?: { nameAr: string; nameEn: string; slug?: string } | null;
  images: {
    path: string;
    altAr: string;
    altEn: string;
    kind?: string;
    focalX?: number;
    focalY?: number;
    stageScale?: number;
    focusRx?: number;
    focusRy?: number;
    focusRot?: number;
    feather?: number;
    blurPath?: string | null;
  }[];
};

/**
 * S06 — catalog/related ProductCard. The title link is stretched over the whole
 * card; the quick-add button sits above it (desktop hover/focus only).
 */
export function CatalogProductCard({
  product,
  locale,
  dict,
  className,
}: {
  product: CatalogCardProduct;
  locale: Locale;
  dict: Dictionary;
  className?: string;
}) {
  const name = localizedName(locale, product.nameAr, product.nameEn, product.slug);
  const modelName = localizedName(locale, product.modelNameAr ?? "", product.modelNameEn ?? "");
  const modelNumber = (product.modelNumber ?? "").trim();
  const modelLine = [modelName, modelNumber].filter(Boolean).join(" · ");
  const stills = product.images.filter((img) => !img.kind || img.kind === "image");
  const primary = stills[0] ?? product.images[0];
  const secondary = stills[1] ?? product.images[1];
  const altFor = (img: { altAr: string; altEn: string }) =>
    localizedName(locale, img.altAr, img.altEn, name);
  const available = product.availability !== "unavailable";
  const category = product.category
    ? localizedName(locale, product.category.nameAr, product.category.nameEn)
    : "";
  const price = Number(product.retailPrice);
  const compareAtPrice =
    product.compareAtPrice != null ? Number(product.compareAtPrice) : null;
  const categorySlug = product.category?.slug ?? null;
  const depthField = isDepthFieldPresentation(product.mediaPresentation);
  const brandStage = (product.mediaPresentation ?? "").trim() === "brand_stage";
  const primaryPath = editorialImageForProduct({
    path: primary?.path,
    categorySlug,
    seed: product.slug,
  });
  const secondaryPath = editorialImageForProduct({
    path: secondary?.path,
    categorySlug,
    seed: `${product.slug}-alt`,
  });
  const ellipseFrom = (img?: CatalogCardProduct["images"][number]) => ({
    focalX: img?.focalX ?? DEFAULT_DEPTH_ELLIPSE.focalX,
    focalY: img?.focalY ?? DEFAULT_DEPTH_ELLIPSE.focalY,
    focusRx: img?.focusRx ?? DEFAULT_DEPTH_ELLIPSE.focusRx,
    focusRy: img?.focusRy ?? DEFAULT_DEPTH_ELLIPSE.focusRy,
    focusRot: img?.focusRot ?? DEFAULT_DEPTH_ELLIPSE.focusRot,
    feather: img?.feather ?? DEFAULT_DEPTH_ELLIPSE.feather,
  });

  return (
    <article
      className={cn(
        "group relative transition-transform duration-[var(--ro-dur-fast)] active:scale-[0.985]",
        className
      )}
    >
      <div
        className={cn(
          "ro-card-lift ro-catalog-sheen relative overflow-hidden rounded-[var(--ro-r-sm)] border border-ro-line/60",
          brandStage ? "ro-brand-stage" : "bg-ro-sunken"
        )}
      >
        <CatalogCardMedia
          primaryPath={primaryPath}
          primaryKind={primary?.kind}
          primaryAlt={primary ? altFor(primary) : name}
          primaryFocalX={primary?.focalX}
          primaryFocalY={primary?.focalY}
          primaryStageScale={primary?.stageScale}
          primaryBlurPath={depthField ? primary?.blurPath : null}
          primaryEllipse={depthField ? ellipseFrom(primary) : undefined}
          secondaryPath={
            secondaryPath && secondaryPath !== primaryPath ? secondaryPath : null
          }
          secondaryAlt={secondary ? altFor(secondary) : undefined}
          secondaryFocalX={secondary?.focalX}
          secondaryFocalY={secondary?.focalY}
          secondaryStageScale={secondary?.stageScale}
          secondaryBlurPath={depthField ? secondary?.blurPath : null}
          secondaryEllipse={depthField ? ellipseFrom(secondary) : undefined}
          plateCaption={dict.catalog.photoCaption}
          dimmed={!available}
          depthField={depthField}
          brandStage={brandStage}
        />
        <ProductBadges
          product={{
            badgeNew: product.badgeNew,
            badgeFeatured: product.badgeFeatured,
            badgeSale: product.badgeSale,
            retailPrice: price,
            compareAtPrice,
            categorySlug: product.category?.slug,
          }}
          locale={locale}
        />
        {available ? (
          <QuickAddButton
            productId={product.id}
            slug={product.slug}
            name={name}
            price={price}
            currency={product.currency ?? ""}
            imagePath={primary?.path ?? null}
            maxQuantity={product.stockQuantity ?? null}
            label={dict.catalog.quickAdd}
            addedLabel={dict.catalog.quickAdded.replace("{name}", name)}
            className="absolute bottom-3 end-3 z-10"
          />
        ) : null}
      </div>

      <div className="mt-3.5 space-y-1.5 px-0.5">
        {category ? (
          <p className="ro-type-overline text-ro-muted">{category}</p>
        ) : null}
        <h3 className="line-clamp-2 font-display text-lg font-semibold leading-snug tracking-wide text-ro-ink transition-colors duration-[var(--ro-dur-fast)] group-hover:text-ro-plum md:text-xl">
          <Link
            href={href(`/product/${product.slug}`, locale)}
            className="outline-offset-4 after:absolute after:inset-0 after:content-[''] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--ro-focus)]"
          >
            {name}
          </Link>
        </h3>
        {modelLine ? (
          <p className="text-xs tracking-wide text-ro-muted">
            {modelName ? <span>{modelName}</span> : null}
            {modelName && modelNumber ? <span aria-hidden> · </span> : null}
            {modelNumber ? (
              <bdi dir="ltr" className="tabular-nums">
                {modelNumber}
              </bdi>
            ) : null}
          </p>
        ) : null}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <PriceBlock
            price={price}
            compareAtPrice={compareAtPrice}
            currency={product.currency}
            locale={locale}
            onRequestLabel={dict.product.priceOnRequest}
            wasLabel={dict.product.priceWas}
            nowLabel={dict.product.priceNow}
            onSaleLabel={dict.product.onSale}
          />
          <AvailabilityChip
            availability={product.availability}
            label={dict.product.unavailable}
          />
        </div>
      </div>
    </article>
  );
}
