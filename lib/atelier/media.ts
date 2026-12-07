import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomBytes } from "node:crypto";
import sharp from "sharp";

const MAX_BYTES = 12 * 1024 * 1024;
const ALLOWED = new Set(["image/jpeg", "image/png", "image/webp"]);

/** Store a private atelier photo under /uploads/atelier/ (no storefront watermark). */
export async function storeAtelierImage(
  file: File,
  slot: "hero" | "side"
): Promise<{ ok: true; path: string } | { ok: false; error: "TYPE" | "SIZE" | "GENERIC" }> {
  if (!ALLOWED.has(file.type)) return { ok: false, error: "TYPE" };
  if (file.size > MAX_BYTES) return { ok: false, error: "SIZE" };

  let out: Buffer;
  try {
    const buf = Buffer.from(await file.arrayBuffer());
    out = Buffer.from(
      await sharp(buf).rotate().jpeg({ quality: 90, mozjpeg: true }).toBuffer()
    );
  } catch {
    return { ok: false, error: "TYPE" };
  }

  const name = `${slot}-${Date.now()}-${randomBytes(4).toString("hex")}.jpg`;
  const dir = path.join(process.cwd(), "public", "uploads", "atelier");
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, name), out);
  return { ok: true, path: `/uploads/atelier/${name}` };
}
