import { slugifyLatin, transliterateArabic } from "@/lib/catalog/slug";

/**
 * Offers are typed Arabic-first. The public id comes from the Arabic title,
 * then the English title, then a safe token. The admin does not type it.
 */
export function offerSlugCandidate(titleAr: string, titleEn: string): string {
  const fromAr = slugifyLatin(transliterateArabic(titleAr));
  if (fromAr.length >= 2) return fromAr.slice(0, 80);
  const fromEn = slugifyLatin(titleEn);
  if (fromEn.length >= 2) return fromEn.slice(0, 80);
  return "offer";
}
