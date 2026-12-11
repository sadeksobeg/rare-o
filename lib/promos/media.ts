import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomBytes } from "node:crypto";
import { openImage, readUploadedImage, type ImageIntakeError } from "@/lib/catalog/image-intake";

/**
 * A carousel picture under /uploads/promos/: turned upright, at most 2400 px
 * wide, WebP. No watermark — it is the house's own banner.
 */
export async function storePromoImage(
  file: File
): Promise<{ ok: true; path: string } | { ok: false; error: ImageIntakeError | "GENERIC" }> {
  const read = await readUploadedImage(file);
  if (!read.ok) return { ok: false, error: read.error };
  let out: Buffer;
  try {
    out = Buffer.from(
      await openImage(read.buf).rotate().resize({ width: 2400, withoutEnlargement: true }).webp({ quality: 84 }).toBuffer()
    );
  } catch {
    return { ok: false, error: read.heic ? "HEIC" : "CORRUPT" };
  }
  const name = `${Date.now()}-${randomBytes(6).toString("hex")}.webp`;
  const dir = path.join(process.cwd(), "public", "uploads", "promos");
  try {
    await mkdir(dir, { recursive: true });
    await writeFile(path.join(dir, name), out);
  } catch {
    return { ok: false, error: "GENERIC" };
  }
  return { ok: true, path: `/uploads/promos/${name}` };
}
