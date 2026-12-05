/**
 * Known-bad local stock under /brand/instruments is mislabeled (guitar, DJ, etc.).
 * For storefront presentation, swap to curated oud editorial plates from owner photos.
 */

const BAD_INSTRUMENT = "/brand/instruments/";

const BY_CATEGORY: Record<string, string> = {
  "oud-economy": "/brand/folio/sadr-full.jpg",
  "oud-mid": "/brand/folio/sadr.jpg",
  "oud-professional": "/brand/folio/shamsiya.jpg",
  "oud-vip": "/brand/folio/shamsiya-star.jpg",
  accessories: "/brand/folio/risha-pro.jpg",
  "string-instruments": "/brand/folio/awtars.jpg",
};

const ROTATION = [
  "/brand/folio/sadr-full.jpg",
  "/brand/folio/sadr.jpg",
  "/brand/folio/shamsiya.jpg",
  "/brand/folio/awtars.jpg",
  "/brand/folio/musht.jpg",
  "/brand/folio/risha-pro.jpg",
];

export function isBadInstrumentStock(path: string | null | undefined): boolean {
  return Boolean(path && path.includes(BAD_INSTRUMENT));
}

export function editorialImageForProduct(opts: {
  path?: string | null;
  categorySlug?: string | null;
  seed?: string | null;
}): string | null {
  const { path, categorySlug, seed } = opts;
  if (path && !isBadInstrumentStock(path)) return path;
  if (categorySlug && BY_CATEGORY[categorySlug]) return BY_CATEGORY[categorySlug];
  if (!path && !categorySlug) return null;
  const key = seed || categorySlug || path || "0";
  let hash = 0;
  for (let i = 0; i < key.length; i++) {
    hash = (hash + key.charCodeAt(i) * (i + 1)) % ROTATION.length;
  }
  return ROTATION[hash];
}

export const HOME_OFFER_PLATE = "/brand/folio/sadr-full.jpg";
export const HOME_TIER_WOOD = "/brand/folio/sadr.jpg";
