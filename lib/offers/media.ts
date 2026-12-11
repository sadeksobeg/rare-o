import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomBytes } from "node:crypto";
import { renderBrandStage } from "@/lib/catalog/brand-stage";
import { applyWatermark, keepOriginal } from "@/lib/catalog/watermark";
import { openImage, readUploadedImage, type ImageIntakeError } from "@/lib/catalog/image-intake";
import { imageLooksCutout } from "@/lib/offers/cutout";

export type StoredOfferImage = {
  path: string;
  /** Transparent source, painted on the house plate, then signed with the mark. */
  plate: boolean;
};

/**
 * Store one offer frame under /uploads/offers/.
 * A cut-out (real transparency) is placed on the ink and plum plate, then the
 * house mark is applied — the same treatment as a product photograph.
 */
export async function storeOfferImage(
  file: File
): Promise<
  { ok: true } & StoredOfferImage | { ok: false; error: ImageIntakeError | "GENERIC" }
> {
  const read = await readUploadedImage(file);
  if (!read.ok) return { ok: false, error: read.error };
  const buf = read.buf;

  let plate = false;
  let out: Buffer;
  try {
    plate = await imageLooksCutout(buf);
    out = plate
      ? await renderBrandStage(buf)
      : Buffer.from(
          await openImage(buf)
            .rotate()
            .resize({
              width: 2000,
              height: 2000,
              fit: "inside",
              withoutEnlargement: true,
            })
            .webp({ quality: 86 })
            .toBuffer()
        );
  } catch {
    return { ok: false, error: read.heic ? "HEIC" : "CORRUPT" };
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
  return { ok: true, path: `/uploads/offers/${name}`, plate };
}
