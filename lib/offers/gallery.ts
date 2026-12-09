export const OFFER_AUDIENCES = ["public", "trader", "both"] as const;
export type OfferAudience = (typeof OFFER_AUDIENCES)[number];

export type OfferFrame = {
  path: string;
  plate: boolean;
};

const MAX_GALLERY = 6;

export function isOfferAudience(value: string): value is OfferAudience {
  return (OFFER_AUDIENCES as readonly string[]).includes(value);
}

/** Customers see public + both. Traders see trader + both. */
export function offerVisibleOn(
  audience: string,
  surface: "public" | "trader"
): boolean {
  if (audience === "both") return true;
  return audience === surface;
}

export function parseOfferGallery(value: unknown): OfferFrame[] {
  if (!Array.isArray(value)) return [];
  const frames: OfferFrame[] = [];
  for (const item of value) {
    if (!item || typeof item !== "object") continue;
    const path =
      "path" in item && typeof item.path === "string" ? item.path : "";
    if (!/^\/uploads\/[A-Za-z0-9/_.,+-]+$/.test(path)) continue;
    const plate = "plate" in item && item.plate === true;
    frames.push({ path, plate });
    if (frames.length >= MAX_GALLERY) break;
  }
  return frames;
}

function linkedCover(product: unknown): string | null {
  if (!product || typeof product !== "object" || !("images" in product)) return null;
  const images = product.images;
  if (!Array.isArray(images) || images.length === 0) return null;
  const first = images[0];
  if (!first || typeof first !== "object" || !("path" in first)) return null;
  return typeof first.path === "string" ? first.path : null;
}

/** Cover first, then extra frames. A linked product photo fills an empty offer. */
export function offerFrames(offer: {
  imagePath?: string | null;
  imagePlate?: boolean | null;
  gallery?: unknown;
  product?: unknown;
}): OfferFrame[] {
  const extra = parseOfferGallery(offer.gallery);
  if (offer.imagePath) {
    return [{ path: offer.imagePath, plate: offer.imagePlate === true }, ...extra];
  }
  if (extra.length > 0) return extra;
  const fallback = linkedCover(offer.product);
  return fallback ? [{ path: fallback, plate: false }] : [];
}
