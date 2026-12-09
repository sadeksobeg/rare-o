import { isOudTierSlug, normalizeShippingClass } from "@/lib/catalog/constants";

export type AnatomyCategory = {
  slug: string;
  nameAr: string;
  nameEn: string;
};

/** Accessory, risha, or the owner's «رشة» spelling — not an oud body. */
export function categoryOmitsOudAnatomy(category: AnatomyCategory | null | undefined): boolean {
  if (!category) return false;
  const slug = category.slug.toLowerCase();
  const en = category.nameEn.toLowerCase();
  if (
    slug === "accessories" ||
    slug.includes("accessor") ||
    slug.includes("risha") ||
    slug.includes("rasha") ||
    slug.includes("plectrum")
  ) {
    return true;
  }
  if (/إكسسوار|اكسسوار|أكسسوار|ريشة|رشة/.test(category.nameAr)) return true;
  if (en.includes("accessor") || en.includes("risha") || en.includes("plectrum") || en.includes("rasha")) {
    return true;
  }
  return false;
}

export function categoryIsOud(category: AnatomyCategory | null | undefined): boolean {
  if (!category || categoryOmitsOudAnatomy(category)) return false;
  if (isOudTierSlug(category.slug)) return true;
  if (category.slug.toLowerCase().includes("oud")) return true;
  if (/عود/.test(category.nameAr)) return true;
  if (/\bouds?\b/i.test(category.nameEn)) return true;
  return false;
}

/**
 * Whether the storefront should drop oud specs, measures, and the 3D anatomy.
 * An explicit admin choice wins. NULL keeps ouds as they are and hides the
 * block only for accessory / risha pieces (and accessory shipping on a non-oud).
 */
export function omitOudAnatomy(input: {
  showOudAnatomy: boolean | null | undefined;
  shippingClass?: string | null;
  category: AnatomyCategory | null | undefined;
}): boolean {
  if (input.showOudAnatomy === false) return true;
  if (input.showOudAnatomy === true) return false;
  if (categoryOmitsOudAnatomy(input.category)) return true;
  if (
    normalizeShippingClass(input.shippingClass) === "accessory" &&
    !categoryIsOud(input.category)
  ) {
    return true;
  }
  return false;
}
