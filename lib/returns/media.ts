/**
 * Customer self-upload on the return form (optional, for damage claims).
 * Files land under storage/uploads/returns (outside public/), re-encoded to
 * random-named .webp, and are served only via admin-gated
 * /api/media/returns/[requestId]/[file].
 */
import { mkdir } from "node:fs/promises";
import path from "node:path";
import { randomBytes } from "node:crypto";
import sharp from "sharp";

export const RETURNS_MAX_PHOTOS = 4;
/** 8 MiB per file before re-encode */
export const RETURNS_MAX_BYTES = 8 * 1024 * 1024;
export const RETURNS_ALLOWED_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;
export const RETURNS_MEDIA_URL_PREFIX = "/api/media/returns/";

export type ReturnsMediaError = "TYPE" | "SIZE" | "MAX" | "GENERIC";

export function returnsUploadsRoot() {
  return path.join(process.cwd(), "storage", "uploads", "returns");
}

function detectImageMagic(buf: Buffer): boolean {
  if (buf.length < 12) return false;
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return true;
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47)
    return true;
  if (
    buf.toString("ascii", 0, 4) === "RIFF" &&
    buf.toString("ascii", 8, 12) === "WEBP"
  )
    return true;
  return false;
}

export function collectReturnPhotoFiles(formData: FormData): File[] {
  const raw = formData.getAll("photos");
  return raw.filter(
    (f): f is File =>
      typeof File !== "undefined" &&
      f instanceof File &&
      f.size > 0 &&
      f.name.length > 0
  );
}

export function preflightReturnPhotos(
  files: File[]
): { ok: true } | { ok: false; error: ReturnsMediaError } {
  if (files.length === 0) return { ok: true };
  if (files.length > RETURNS_MAX_PHOTOS) return { ok: false, error: "MAX" };
  for (const file of files) {
    if (file.size > RETURNS_MAX_BYTES) return { ok: false, error: "SIZE" };
    const type = file.type || "";
    if (
      type &&
      !RETURNS_ALLOWED_TYPES.includes(type as (typeof RETURNS_ALLOWED_TYPES)[number]) &&
      type !== "application/octet-stream"
    ) {
      return { ok: false, error: "TYPE" };
    }
  }
  return { ok: true };
}

export async function saveReturnPhotos(
  requestId: string,
  files: File[]
): Promise<
  { ok: true; paths: string[] } | { ok: false; error: ReturnsMediaError }
> {
  if (!files.length) return { ok: true, paths: [] };
  const dir = path.join(returnsUploadsRoot(), requestId);
  await mkdir(dir, { recursive: true });
  const paths: string[] = [];
  try {
    for (const file of files.slice(0, RETURNS_MAX_PHOTOS)) {
      const buf = Buffer.from(await file.arrayBuffer());
      if (!detectImageMagic(buf)) return { ok: false, error: "TYPE" };
      if (buf.length > RETURNS_MAX_BYTES) return { ok: false, error: "SIZE" };
      const name = `${randomBytes(8).toString("hex")}.webp`;
      const out = path.join(dir, name);
      await sharp(buf).rotate().webp({ quality: 82 }).toFile(out);
      paths.push(`${RETURNS_MEDIA_URL_PREFIX}${requestId}/${name}`);
    }
    return { ok: true, paths };
  } catch {
    return { ok: false, error: "GENERIC" };
  }
}
