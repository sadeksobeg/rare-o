/**
 * The house seal on product photographs: the mark inside a hairline ring, in
 * cream on dark wood or ink on a light backdrop, with a soft halo so it reads
 * on any picture without shouting. No text, so no font is needed on the server.
 *
 * The clean original is kept outside the public folder, so the seal can be
 * taken off or redrawn at any time. Marked files end in `-wm.webp`.
 */
import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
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

let markSvg: string | null = null;
async function markPaths(): Promise<string> {
  if (markSvg == null) {
    const raw = await readFile(path.join(process.cwd(), "public", "brand", "logo-mark.svg"), "utf8");
    const box = raw.match(/viewBox="([^"]+)"/)?.[1] ?? "0 0 100 100";
    const inner = raw.replace(/^[\s\S]*?<svg[^>]*>/, "").replace(/<\/svg>[\s\S]*$/, "");
    markSvg = `<svg x="13" y="13" width="74" height="74" viewBox="${box}" preserveAspectRatio="xMidYMid meet">${inner}</svg>`;
  }
  return markSvg;
}

function seal(mark: string, size: number, ink: string): Buffer {
  const art = mark.replace(/fill="(?!none)[^"]*"/g, `fill="${ink}"`).replace(/stroke="(?!none)[^"]*"/g, `stroke="${ink}"`);
  return Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 100 100">` +
      `<circle cx="50" cy="50" r="46" fill="none" stroke="${ink}" stroke-width="1.1"/>` +
      `<circle cx="50" cy="50" r="42.6" fill="none" stroke="${ink}" stroke-width="0.45"/>` +
      `<g fill="${ink}">${art}</g></svg>`
  );
}

/** Returns a WebP with the seal in the lower end corner. Small images are left alone. */
export async function applyWatermark(input: Buffer): Promise<Buffer> {
  const base = sharp(input).rotate();
  const { data, info } = await base.toBuffer({ resolveWithObject: true });
  const { width, height } = info;
  if (Math.min(width, height) < 320) return input;
  const size = Math.round(Math.min(190, Math.max(64, Math.min(width, height) * 0.12)));
  const gap = Math.round(size * 0.36);
  const left = width - size - gap;
  const top = height - size - gap;
  const patch = await sharp(data).extract({ left, top, width: size, height: size }).greyscale().stats();
  const light = (patch.channels[0]?.mean ?? 0) > 138;
  const ink = light ? "#1d1020" : "#f6ead9";
  const halo = light ? "#ffffff" : "#000000";
  const mark = await markPaths();
  const pad = Math.round(size * 0.2);
  const soft = await sharp(seal(mark, size, halo))
    .extend({ top: pad, bottom: pad, left: pad, right: pad, background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .blur(Math.max(1, size * 0.045))
    .ensureAlpha()
    .linear([1, 1, 1, 0.5], [0, 0, 0, 0])
    .png()
    .toBuffer();
  const crisp = await sharp(seal(mark, size * 2, ink)).resize(size, size).ensureAlpha().linear([1, 1, 1, 0.78], [0, 0, 0, 0]).png().toBuffer();
  return sharp(data)
    .composite([
      { input: soft, left: Math.max(0, left - pad), top: Math.max(0, top - pad) },
      { input: crisp, left, top },
    ])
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
  const stem = `${name.replace(/-r\d+$/, "")}-r${Date.now().toString().slice(-7)}`;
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
