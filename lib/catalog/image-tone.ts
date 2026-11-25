import { readFile } from "node:fs/promises";
import path from "node:path";
import { unstable_cache } from "next/cache";
import sharp from "sharp";

export type ImageTone = {
  width: number;
  height: number;
  /** Colour of the picture's rim: the stage continues it, so no seam shows. */
  edge: string;
  /** Only a truly dark backdrop can be the room; anything brighter hangs as a lit plate. */
  light: boolean;
};

const FALLBACK: ImageTone = { width: 4, height: 3, edge: "#0d0910", light: false };

async function measure(publicPath: string): Promise<ImageTone> {
  if (!/^\/[A-Za-z0-9_./-]+$/.test(publicPath) || publicPath.includes("..")) return FALLBACK;
  const img = sharp(await readFile(path.join(process.cwd(), "public", publicPath))).rotate();
  const { data, info } = await img
    .clone()
    .resize(24, 24, { fit: "fill" })
    .flatten({ background: "#ffffff" })
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const meta = await img.metadata();
  const turned = (meta.orientation ?? 1) >= 5;
  let r = 0;
  let g = 0;
  let b = 0;
  let n = 0;
  for (let y = 0; y < info.height; y++) {
    for (let x = 0; x < info.width; x++) {
      if (x > 1 && x < info.width - 2 && y > 1 && y < info.height - 2) continue;
      const o = (y * info.width + x) * 3;
      r += data[o]!;
      g += data[o + 1]!;
      b += data[o + 2]!;
      n += 1;
    }
  }
  const c = [r / n, g / n, b / n].map((v) => Math.round(v));
  const lum = 0.2126 * c[0]! + 0.7152 * c[1]! + 0.0722 * c[2]!;
  const w = meta.width ?? 4;
  const h = meta.height ?? 3;
  return {
    width: turned ? h : w,
    height: turned ? w : h,
    edge: `#${c.map((v) => v.toString(16).padStart(2, "0")).join("")}`,
    light: lum > 46,
  };
}

/** Measured once per file (files are never rewritten in place). */
export async function imageTone(publicPath: string): Promise<ImageTone> {
  try {
    return await unstable_cache(() => measure(publicPath), ["image-tone-v2", publicPath], { revalidate: false })();
  } catch {
    return FALLBACK;
  }
}
