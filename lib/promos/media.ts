import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomBytes } from "node:crypto";
import sharp from "sharp";
import { detectMediaMagic } from "@/lib/catalog/images";

const MAX_BYTES = 10 * 1024 * 1024;
const ALLOWED = new Set(["image/jpeg", "image/png", "image/webp"]);

function isSvg(buf: Buffer, type: string) {
  if (type === "image/svg+xml") return true;
  const head = buf.subarray(0, Math.min(buf.length, 256)).toString("utf8");
  return /^\s*<\?xml/i.test(head) || /^\s*<svg[\s>]/i.test(head);
}

/**
 * A carousel picture under /uploads/promos/: turned upright, at most 2400 px
 * wide, WebP. No watermark — it is the house's own banner.
 */
export async function storePromoImage(
  file: File
): Promise<{ ok: true; path: string } | { ok: false; error: "TYPE" | "SIZE" | "GENERIC" }> {
  if (!ALLOWED.has(file.type)) return { ok: false, error: "TYPE" };
  if (file.size > MAX_BYTES) return { ok: false, error: "SIZE" };
  const buf = Buffer.from(await file.arrayBuffer());
  if (isSvg(buf, file.type)) return { ok: false, error: "TYPE" };
  if (detectMediaMagic(buf) !== "image") return { ok: false, error: "TYPE" };
  let out: Buffer;
  try {
    out = Buffer.from(
      await sharp(buf).rotate().resize({ width: 2400, withoutEnlargement: true }).webp({ quality: 84 }).toBuffer()
    );
  } catch {
    return { ok: false, error: "TYPE" };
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
