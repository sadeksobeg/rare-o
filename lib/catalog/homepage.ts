import { unstable_cache } from "next/cache";
import { prisma } from "@/lib/db/prisma";
import { listLaunchCategories } from "@/lib/catalog/service";
import { listPublishedPublicOffers } from "@/lib/offers/service";
import { isOudTierSlug, LAUNCH_CATEGORY_SLUGS } from "@/lib/catalog/constants";
import { omitOudAnatomy } from "@/lib/catalog/oud-anatomy";
import type {
  HomepageCategory,
  HomepageOffer,
  HomepageProduct,
} from "@/lib/catalog/homepage-types";

export type {
  HomepageProduct,
  HomepageProductImage,
  HomepageCategory,
  HomepageOffer,
} from "@/lib/catalog/homepage-types";

export type { HomepageSearchItem } from "@/lib/catalog/homepage-search";
export { toSearchIndex } from "@/lib/catalog/homepage-search";

function mapProduct(
  p: Awaited<ReturnType<typeof fetchPublishedProducts>>[number]
): HomepageProduct {
  const omit = omitOudAnatomy({
    showOudAnatomy: p.showOudAnatomy,
    shippingClass: p.shippingClass,
    category: p.category,
  });
  return {
    id: p.id,
    slug: p.slug,
    nameAr: p.nameAr,
    nameEn: p.nameEn,
    descriptionAr: p.descriptionAr,
    descriptionEn: p.descriptionEn,
    specsTextAr: omit ? "" : p.specsTextAr,
    specsTextEn: omit ? "" : p.specsTextEn,
    retailPrice: p.retailPrice != null ? p.retailPrice.toString() : "",
    compareAtPrice:
      p.compareAtPrice != null ? p.compareAtPrice.toString() : null,
    currency: p.currency ?? "",
    availability: p.availability,
    stockQuantity: p.stockQuantity,
    updatedAt: p.updatedAt.toISOString(),
    category: {
      id: p.category.id,
      slug: p.category.slug,
      nameAr: p.category.nameAr,
      nameEn: p.category.nameEn,
    },
    mediaPresentation: p.mediaPresentation,
    images: p.images.map((img) => ({
      path: img.path,
      altAr: img.altAr,
      altEn: img.altEn,
      kind: img.kind,
      focalX: img.focalX,
      focalY: img.focalY,
      stageScale: img.stageScale,
      focusRx: img.focusRx,
      focusRy: img.focusRy,
      focusRot: img.focusRot,
      feather: img.feather,
      blurPath: img.blurPath,
    })),
  };
}

async function fetchPublishedProducts() {
  return prisma.product.findMany({
    where: { status: "published" },
    include: {
      category: true,
      images: { orderBy: { sortOrder: "asc" }, take: 8 },
    },
    orderBy: { updatedAt: "desc" },
  });
}

export async function loadHomepageDiscoveryData() {
  const [rawProducts, categories, rawOffers] = await Promise.all([
    fetchPublishedProducts(),
    listLaunchCategories(),
    listPublishedPublicOffers(),
  ]);

  const products = rawProducts.map(mapProduct);

  const categoriesWithCounts: HomepageCategory[] = categories.map((c) => ({
    id: c.id,
    slug: c.slug,
    nameAr: c.nameAr,
    nameEn: c.nameEn,
    productCount: products.filter((p) => p.category.slug === c.slug).length,
  }));

  // Prefer real oud-tier pieces for hero/featured (not accessory stock).
  const oudFirst = [
    ...products.filter((p) => isOudTierSlug(p.category.slug)),
    ...products.filter((p) => !isOudTierSlug(p.category.slug)),
  ];
  const withImage = oudFirst.find((p) => p.images[0]?.path);
  const heroProduct = withImage ?? oudFirst[0] ?? null;
  const featuredInstrument =
    oudFirst.find(
      (p) =>
        p.id !== heroProduct?.id &&
        isOudTierSlug(p.category.slug) &&
        p.images[0]?.path
    ) ??
    oudFirst.find((p) => p.id !== heroProduct?.id && isOudTierSlug(p.category.slug)) ??
    oudFirst.find((p) => p.id !== heroProduct?.id && p.images[0]?.path) ??
    oudFirst.find((p) => p.id !== heroProduct?.id) ??
    heroProduct;

  const available = products.filter((p) => p.availability === "available");
  const latest = products.slice(0, 8);

  const byCategory = Object.fromEntries(
    LAUNCH_CATEGORY_SLUGS.map((slug) => [
      slug,
      products.filter((p) => p.category.slug === slug),
    ])
  ) as Record<(typeof LAUNCH_CATEGORY_SLUGS)[number], HomepageProduct[]>;

  const mosaic = products.filter((p) => p.id !== featuredInstrument?.id);

  const oudProducts = products.filter((p) => isOudTierSlug(p.category.slug));
  const secondaryRail =
    byCategory["accessories"].length > 0
      ? byCategory["accessories"]
      : oudProducts.filter(
          (p) => p.id !== featuredInstrument?.id && p.id !== heroProduct?.id
        );

  const offers: HomepageOffer[] = rawOffers.map((o) => ({
    id: o.id,
    slug: o.slug,
    titleAr: o.titleAr,
    titleEn: o.titleEn,
    summaryAr: o.summaryAr,
    summaryEn: o.summaryEn,
  }));

  return {
    products,
    categories: categoriesWithCounts,
    offers,
    heroProduct,
    featuredInstrument,
    available,
    latest,
    mosaic,
    byCategory,
    secondaryRail,
    searchIndex: products.map((p) => ({
      id: p.id,
      slug: p.slug,
      nameAr: p.nameAr,
      nameEn: p.nameEn,
      descriptionAr: p.descriptionAr,
      descriptionEn: p.descriptionEn,
      categorySlug: p.category.slug,
      categoryNameAr: p.category.nameAr,
      categoryNameEn: p.category.nameEn,
      imagePath: p.images[0]?.path ?? null,
      availability: p.availability,
      retailPrice: p.retailPrice,
      currency: p.currency,
    })),
  };
}

export const getHomepageDiscoveryData = unstable_cache(
  loadHomepageDiscoveryData,
  ["homepage-discovery-v4-flagship"],
  { revalidate: 60, tags: ["homepage", "catalog"] }
);

export type HomepageDiscoveryData = Awaited<
  ReturnType<typeof loadHomepageDiscoveryData>
>;

/**
 * All published products, mapped the same way the homepage does — used to
 * mount the storefront's search/quick-view/compare context from the shared
 * layout, so search works on every storefront page, not only the homepage.
 * Cheaper than loadHomepageDiscoveryData (skips hero/collections/offers).
 */
async function loadDiscoveryProducts(): Promise<HomepageProduct[]> {
  const rawProducts = await fetchPublishedProducts();
  return rawProducts.map(mapProduct);
}

export const getDiscoveryProducts = unstable_cache(
  loadDiscoveryProducts,
  ["storefront-discovery-products-v1"],
  { revalidate: 60, tags: ["catalog"] }
);
