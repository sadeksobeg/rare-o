import sharp from "sharp";
import { sniffMedia } from "@/lib/catalog/media-sniff";
import { UPLOAD_LIMIT_MB } from "@/lib/catalog/upload-copy";

/**
 * One gate for every uploaded picture (product, offer, carousel).
 *
 * The browser's file label is not trusted and not required: the bytes say
 * what the file is, and sharp must be able to open it. Pictures are re-encoded
 * to WebP afterwards, so any format sharp reads is fine to accept.
 */

/** Uploaded pictures are shrunk to 2000-2400 px, so a large phone original is fine. */
export const IMAGE_MAX_MB = UPLOAD_LIMIT_MB.image;
export const IMAGE_MAX_BYTES = IMAGE_MAX_MB * 1024 * 1024;

export type ImageIntakeError =
  /** Not a picture at all (or SVG, which is never stored). */
  | "TYPE"
  /** iPhone HEIC/HEIF: the server cannot decode HEVC pictures. */
  | "HEIC"
  | "SIZE"
  /** Shorter than the minimum long side. */
  | "DIM"
  /** Looks like a picture but cannot be opened (damaged or cut off). */
  | "CORRUPT";

function isSvgPayload(buf: Buffer, declaredType: string): boolean {
  if (declaredType === "image/svg+xml") return true;
  const head = buf.subarray(0, Math.min(buf.length, 256)).toString("utf8");
  return /^\s*<\?xml/i.test(head) || /^\s*<svg[\s>]/i.test(head);
}

/** Lenient decoder: a slightly cut-off phone JPEG still opens (sharp's default refuses it). */
export function openImage(buf: Buffer) {
  return sharp(buf, { failOn: "none" });
}

export async function readUploadedImage(
  file: File,
  opts: { maxBytes?: number; minLongSide?: number } = {}
): Promise<
  | { ok: true; buf: Buffer; width: number; height: number; heic: boolean }
  | { ok: false; error: ImageIntakeError }
> {
  if (file.size > (opts.maxBytes ?? IMAGE_MAX_BYTES)) return { ok: false, error: "SIZE" };
  const buf = Buffer.from(await file.arrayBuffer());
  if (isSvgPayload(buf, file.type)) return { ok: false, error: "TYPE" };

  const sniffed = sniffMedia(buf);
  const named = /\.(heic|heif)$/i.test(file.name) || /heic|heif/i.test(file.type);
  if (!sniffed || sniffed.kind !== "image") return { ok: false, error: named ? "HEIC" : "TYPE" };
  const heic = sniffed.format === "heic";

  let width = 0;
  let height = 0;
  try {
    const meta = await openImage(buf).metadata();
    // EXIF orientation 5-8 turns the picture a quarter: swap the sides.
    const turned = (meta.orientation ?? 1) >= 5;
    width = (turned ? meta.height : meta.width) ?? 0;
    height = (turned ? meta.width : meta.height) ?? 0;
    // A HEIC that sharp "opens" may still fail to decode pixels; try one small read.
    if (heic) await openImage(buf).resize(8).raw().toBuffer();
  } catch {
    return { ok: false, error: heic ? "HEIC" : "CORRUPT" };
  }
  if (!width || !height) return { ok: false, error: heic ? "HEIC" : "CORRUPT" };
  if (opts.minLongSide && Math.max(width, height) < opts.minLongSide) {
    return { ok: false, error: "DIM" };
  }
  return { ok: true, buf, width, height, heic };
}
