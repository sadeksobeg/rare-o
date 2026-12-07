/**
 * Prefer AVIF/WebP siblings beside a /uploads path when present in markup via srcset.
 * Files are optional — the JPEG/PNG primary always remains src.
 */
export function atelierSrcSet(path: string): string | undefined {
  if (!path.startsWith("/uploads/")) return undefined;
  const bare = path.replace(/\.(jpe?g|png|webp|avif)$/i, "");
  return `${bare}.avif 1x, ${bare}.webp 1x, ${path} 1x`;
}

export function atelierPictureSources(path: string): { type: string; srcSet: string }[] {
  if (!path.startsWith("/uploads/")) return [];
  const bare = path.replace(/\.(jpe?g|png|webp|avif)$/i, "");
  return [
    { type: "image/avif", srcSet: `${bare}.avif` },
    { type: "image/webp", srcSet: `${bare}.webp` },
  ];
}
