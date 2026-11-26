/** The piece studio: pictures cut out onto the house's black studio. */
import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { matte, studioShot } from "@/lib/catalog/cutout";
import { applyWatermark, isWatermarked, keepOriginal } from "@/lib/catalog/watermark";
import { prisma } from "@/lib/db/prisma";

const UPLOAD = /^\/uploads\/[A-Za-z0-9_-]+\/[A-Za-z0-9_.-]+$/;
const pub = (p: string) => path.join(process.cwd(), "public", p.replace(/^\//, ""));
const originals = (productId: string) => path.join(process.cwd(), "storage", "uploads", "originals", productId);

/** A picture's name without its marks: -wm (seal), -st (studio). */
function stemOf(publicPath: string) {
  return path.posix.basename(publicPath).replace(/\.[a-z0-9]+$/i, "").replace(/-wm$/, "");
}
export function isStudio(publicPath: string) {
  return /-st(-wm)?\.webp$/.test(publicPath);
}

/** The clean picture behind a stored one (no seal). */
async function cleanOf(productId: string, publicPath: string): Promise<Buffer> {
  if (isWatermarked(publicPath)) return readFile(path.join(originals(productId), `${stemOf(publicPath)}.webp`));
  return readFile(pub(publicPath));
}

export type StudioError = "NOT_FOUND" | "NOT_AN_UPLOAD" | "NOTHING_FOUND" | "ENGINE";

/**
 * On: the picture is cut out onto the house's black studio (the photograph
 * as taken is kept, so it can be put back). Off: the photograph returns.
 */
export async function setStudio(productId: string, imageId: string, on: boolean): Promise<{ ok: true; path: string } | { ok: false; error: StudioError }> {
  const row = await prisma.productImage.findFirst({ where: { id: imageId, productId, kind: "image" } });
  if (!row) return { ok: false, error: "NOT_FOUND" };
  if (!UPLOAD.test(row.path)) return { ok: false, error: "NOT_AN_UPLOAD" };
  if (isStudio(row.path) === on) return { ok: true, path: row.path };
  const sealed = isWatermarked(row.path);
  const dir = path.posix.dirname(row.path);
  const base = stemOf(row.path).replace(/-st$/, "").replace(/-r\d+$/, "");
  // a fresh name each time: the old address is cached for a month
  const stem = `${base}-r${Date.now().toString().slice(-7)}`;
  let clean: Buffer;
  if (on) {
    const photo = await cleanOf(productId, row.path);
    await mkdir(originals(productId), { recursive: true });
    await writeFile(path.join(originals(productId), `${stem}-src.webp`), photo);
    try {
      clean = await studioShot(await matte(photo));
    } catch (e) {
      return { ok: false, error: e instanceof Error && e.message === "NOTHING_FOUND" ? "NOTHING_FOUND" : "ENGINE" };
    }
  } else {
    const was = stemOf(row.path).replace(/-st$/, "");
    try {
      clean = await readFile(path.join(originals(productId), `${was}-src.webp`));
    } catch {
      return { ok: false, error: "NOT_FOUND" };
    }
  }
  const name = on ? `${stem}-st` : stem;
  let next = `${dir}/${name}.webp`;
  let out = clean;
  if (sealed) {
    await keepOriginal(productId, name, clean);
    out = await applyWatermark(clean);
    next = `${dir}/${name}-wm.webp`;
  }
  await writeFile(pub(next), out);
  await prisma.productImage.update({ where: { id: row.id }, data: { path: next } });
  await unlink(pub(row.path)).catch(() => {});
  return { ok: true, path: next };
}
