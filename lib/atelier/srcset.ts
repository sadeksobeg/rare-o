/**
 * Prefer AVIF/WebP siblings beside a /uploads path when present.
 * Files are optional — the JPEG/PNG primary always remains src.
 *
 * Do not emit speculative <source type="image/avif|webp"> in the client
 * unless the sibling files are confirmed to exist; Chromium can blank the
 * niche when the first type 404s.
 */

export function atelierSrcSet(path: string): string | undefined {
  if (!path.startsWith("/uploads/")) return undefined;
  const bare = path.replace(/\.(jpe?g|png|webp|avif)$/i, "");
  return `${bare}.avif 1x, ${bare}.webp 1x, ${path} 1x`;
}

/** Explicit opt-in when AVIF/WebP siblings are known to exist on disk/CDN. */
export function atelierPictureSources(
  path: string,
  opts?: { derivedAvailable?: boolean }
): { type: string; srcSet: string }[] {
  if (!path.startsWith("/uploads/")) return [];
  if (!opts?.derivedAvailable) return [];
  const bare = path.replace(/\.(jpe?g|png|webp|avif)$/i, "");
  return [
    { type: "image/avif", srcSet: `${bare}.avif` },
    { type: "image/webp", srcSet: `${bare}.webp` },
  ];
}
