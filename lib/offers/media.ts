import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomBytes } from "node:crypto";
import sharp from "sharp";
import { applyWatermark, keepOriginal } from "@/lib/catalog/watermark";

const MAX_BYTES = 8 * 1024 * 1024;
const ALLOWED = new Set(["image/jpeg", "image/png", "image/webp"]);

function isSvg(buf: Buffer, type: string) {
  if (type === "image/svg+xml") return true;
  const head = buf.subarray(0, Math.min(buf.length, 256)).toString("utf8");
  return /^\s*<\?xml/i.test(head) || /^\s*<svg[\s>]/i.test(head);
}

/** Store a cover image for a curated offer under /uploads/offers/. */
export async function storeOfferCoverImage(
  file: File
): Promise<{ ok: true; path: string } | { ok: false; error: "TYPE" | "SIZE" | "GENERIC" }> {
  if (!ALLOWED.has(file.type)) return { ok: false, error: "TYPE" };
  if (file.size > MAX_BYTES) return { ok: false, error: "SIZE" };
  const buf = Buffer.from(await file.arrayBuffer());
  if (isSvg(buf, file.type)) return { ok: false, error: "TYPE" };

  let out: Buffer;
  try {
    out = Buffer.from(await sharp(buf).rotate().webp({ quality: 86 }).toBuffer());
  } catch {
    return { ok: false, error: "TYPE" };
  }

  const stem = `${Date.now()}-${randomBytes(6).toString("hex")}`;
  const marked = await applyWatermark(out);
  let name = `${stem}.webp`;
  if (marked !== out) {
    await keepOriginal("offers", stem, out);
    out = Buffer.from(marked);
    name = `${stem}-wm.webp`;
  }
  const dir = path.join(process.cwd(), "public", "uploads", "offers");
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, name), out);
  return { ok: true, path: `/uploads/offers/${name}` };
}
