import type { CatalogSort } from "@/lib/catalog/constants";
import type { CatalogBadge } from "@/lib/catalog/badges";

export const BADGE_LABEL: Record<CatalogBadge, [string, string]> = {
  new: ["جديد", "New"],
  featured: ["مميّز", "Featured"],
  sale: ["تخفيض", "On sale"],
};

export const SORT_OPTIONS: { value: CatalogSort; ar: string; en: string }[] = [
  { value: "new", ar: "الأحدث", en: "Newest" },
  { value: "price-asc", ar: "السعر: من الأقل", en: "Price: low to high" },
  { value: "price-desc", ar: "السعر: من الأعلى", en: "Price: high to low" },
];
