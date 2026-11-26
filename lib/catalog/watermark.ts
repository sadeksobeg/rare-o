/**
 * The house signature on photographs, the way picture houses protect theirs:
 * the lockup (mark, hairline, RARE OUD) in the lower corner, a barely visible
 * diagonal field of it across the picture, and the copyright in the file itself.
 * Cream on dark, ink on bright; a soft halo keeps it readable on any wood.
 *
 * The lockup is a shipped alpha mask, so no font is needed on the server. The
 * clean original is kept outside the public folder, so the signature can be
 * taken off or redrawn at any time. Marked files end in `-wm.webp`.
 */
import { copyFile, mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const QUALITY = 84;

export function isWatermarked(publicPath: string): boolean {
  return publicPath.endsWith("-wm.webp");
}

function originalsDir(productId: string) {
  return path.join(process.cwd(), "storage", "uploads", "originals", productId);
}
function publicFile(publicPath: string) {
  return path.join(process.cwd(), "public", publicPath.replace(/^\//, ""));
}

let mask: Buffer | null = null;
async function lockup(width: number, ink: string, opacity: number): Promise<Buffer> {
  mask ??= await readFile(path.join(process.cwd(), "public", "brand", "lockup-mask.png"));
  const solid = await sharp(mask).resize({ width }).ensureAlpha().extractChannel("alpha").png().toBuffer();
  const alpha = await sharp(solid).linear(opacity, 0).toColourspace("b-w").png().toBuffer();
  const { width: wd = width, height: ht = 1 } = await sharp(alpha).metadata();
  return sharp({ create: { width: wd, height: ht, channels: 3, background: ink } })
    .joinChannel(alpha)
    .png()
    .toBuffer();
}

const CLEAR = { r: 0, g: 0, b: 0, alpha: 0 };

async function meanLight(data: Buffer, box: { left: number; top: number; width: number; height: number }): Promise<number> {
  const s = await sharp(data).extract(box).greyscale().stats();
  return s.channels[0]?.mean ?? 0;
}

/** Returns a signed WebP. Very small pictures are left alone. */
export async function applyWatermark(input: Buffer): Promise<Buffer> {
  const { data, info } = await sharp(input).rotate().toBuffer({ resolveWithObject: true });
  const { width, height } = info;
  if (Math.min(width, height) < 320) return input;

  const w = Math.round(Math.min(460, Math.max(150, width * 0.23)));
  const overall = await meanLight(data, { left: 0, top: 0, width, height });
  const fieldInk = overall > 150 ? "#160b1a" : "#fff6ea";

  const sign = await sharp(await lockup(w, "#ffffff", 1)).metadata();
  const h = sign.height ?? Math.round(w / 5);
  const gap = Math.round(Math.max(16, Math.min(width, height) * 0.032));
  const left = width - w - gap;
  const top = height - h - gap;
  const bright = (await meanLight(data, { left, top, width: w, height: h })) > 138;
  const ink = bright ? "#170c1b" : "#f7ecdc";
  const pad = Math.round(h * 0.6);
  const halo = await sharp(await lockup(w, bright ? "#ffffff" : "#000000", 0.62))
    .extend({ top: pad, bottom: pad, left: pad, right: pad, background: CLEAR })
    .blur(Math.max(1.2, h * 0.07))
    .png()
    .toBuffer();

  // The field: one slanted lockup per cell, repeated over the whole picture.
  const fw = Math.round(Math.min(420, Math.max(150, width * 0.2)));
  const slanted = await sharp(await lockup(fw, fieldInk, 0.075)).rotate(-24, { background: CLEAR }).png().toBuffer();
  const cellPad = Math.round(fw * 0.22);
  const cell = await sharp(slanted)
    .extend({ top: cellPad, bottom: cellPad, left: cellPad, right: cellPad, background: CLEAR })
    .png()
    .toBuffer();
  const cm = await sharp(cell).metadata();
  const tiles = (cm.width ?? 0) < width && (cm.height ?? 0) < height;

  return sharp(data)
    .composite([
      ...(tiles ? [{ input: cell, tile: true, gravity: "centre" as const }] : []),
      { input: halo, left: Math.max(0, left - pad), top: Math.max(0, Math.min(top - pad, height - (h + pad * 2))) },
      { input: await lockup(w, ink, 0.9), left, top },
    ])
    .withExif({ IFD0: { Copyright: "(c) RARE OUD. All rights reserved.", Artist: "RARE OUD, rareoud.com" } })
    .webp({ quality: QUALITY, effort: 4 })
    .toBuffer();
}

export async function keepOriginal(productId: string, baseName: string, clean: Buffer): Promise<void> {
  const dir = originalsDir(productId);
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, `${baseName}.webp`), clean);
}

/** Adds or removes the seal on a stored picture; returns its new public path. */
export async function setWatermark(productId: string, publicPath: string, on: boolean): Promise<string> {
  if (!/^\/uploads\/[A-Za-z0-9_-]+\/[A-Za-z0-9_.-]+$/.test(publicPath)) throw new Error("NOT_AN_UPLOAD");
  if (isWatermarked(publicPath) === on) return publicPath;
  const dir = path.posix.dirname(publicPath);
  const name = path.posix.basename(publicPath).replace(/(-wm)?\.[a-z0-9]+$/i, "");
  // A fresh name each time: the old address is cached for a month.
  // a studio picture keeps its mark, and the photograph it was cut from
  const studio = /-st$/.test(name);
  const base = name.replace(/-st$/, "");
  const fresh = `${base.replace(/-r\d+$/, "")}-r${Date.now().toString().slice(-7)}`;
  const stem = studio ? `${fresh}-st` : fresh;
  if (studio) {
    await copyFile(path.join(originalsDir(productId), `${base}-src.webp`), path.join(originalsDir(productId), `${fresh}-src.webp`)).catch(() => {});
  }
  let next: string;
  if (on) {
    const clean = await readFile(publicFile(publicPath));
    await keepOriginal(productId, stem, clean);
    next = `${dir}/${stem}-wm.webp`;
    await writeFile(publicFile(next), await applyWatermark(clean));
  } else {
    const clean = await readFile(path.join(originalsDir(productId), `${name}.webp`));
    next = `${dir}/${stem}.webp`;
    await writeFile(publicFile(next), clean);
  }
  await unlink(publicFile(publicPath)).catch(() => {});
  return next;
}
