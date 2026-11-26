/** The piece studio: black-studio cut-outs and the face read into the 3D model. */
import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { Prisma } from "@prisma/client";
import { matte, readFace, studioShot } from "@/lib/catalog/cutout";
import { parseOudSpecs } from "@/lib/catalog/oud-specs";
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

export type StudioError = "NOT_FOUND" | "NOT_AN_UPLOAD" | "NOTHING_FOUND" | "FACE_NOT_READ" | "ENGINE";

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

/** Reads the soundboard from a straight photograph and gives it to the 3D model. */
export async function readFaceModel(productId: string, imageId: string): Promise<{ ok: true } | { ok: false; error: StudioError }> {
  const row = await prisma.productImage.findFirst({ where: { id: imageId, productId, kind: "image" } });
  const product = await prisma.product.findUnique({ where: { id: productId }, select: { oudSpecs: true } });
  if (!row || !product) return { ok: false, error: "NOT_FOUND" };
  if (!UPLOAD.test(row.path)) return { ok: false, error: "NOT_AN_UPLOAD" };
  let photo: Buffer;
  try {
    photo = isStudio(row.path)
      ? await readFile(path.join(originals(productId), `${stemOf(row.path).replace(/-st$/, "")}-src.webp`))
      : await cleanOf(productId, row.path);
  } catch {
    return { ok: false, error: "NOT_FOUND" };
  }
  let read;
  try {
    read = await readFace(await matte(photo));
  } catch (e) {
    const m = e instanceof Error ? e.message : "";
    return { ok: false, error: m === "NOTHING_FOUND" || m === "FACE_NOT_READ" ? (m as StudioError) : "ENGINE" };
  }
  const stamp = Date.now().toString(36);
  const dir = `/uploads/${productId}`;
  await mkdir(pub(dir), { recursive: true });
  const texture = `${dir}/model-face-${stamp}.webp`;
  await writeFile(pub(texture), read.face);
  let board: string | undefined;
  if (read.board) {
    board = `${dir}/model-board-${stamp}.webp`;
    await writeFile(pub(board), read.board);
  }
  const specs = parseOudSpecs(product.oudSpecs) ?? {};
  const old = specs.face;
  specs.face = { profile: read.profile, texture, ...(board ? { board } : {}), source: row.id };
  await prisma.product.update({ where: { id: productId }, data: { oudSpecs: specs as Prisma.InputJsonValue } });
  for (const p of [old?.texture, old?.board]) if (p) await unlink(pub(p)).catch(() => {});
  return { ok: true };
}

/** Back to the drawn soundboard. */
export async function clearFaceModel(productId: string): Promise<{ ok: true } | { ok: false; error: StudioError }> {
  const product = await prisma.product.findUnique({ where: { id: productId }, select: { oudSpecs: true } });
  if (!product) return { ok: false, error: "NOT_FOUND" };
  const specs = parseOudSpecs(product.oudSpecs);
  if (!specs?.face) return { ok: true };
  const { face, ...rest } = specs;
  await prisma.product.update({
    where: { id: productId },
    data: { oudSpecs: Object.keys(rest).length ? (rest as Prisma.InputJsonValue) : Prisma.DbNull },
  });
  for (const p of [face.texture, face.board]) if (p) await unlink(pub(p)).catch(() => {});
  return { ok: true };
}
