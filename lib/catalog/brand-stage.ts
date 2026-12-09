import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

/** House stage canvas for cut-out product photos (ink + soft plum glow). */
export const BRAND_STAGE = {
  width: 1200,
  height: 1500,
  pad: 0.08,
} as const;

/**
 * Paint a transparent cut-out onto the ink and plum plate.
 * Returns a WebP buffer. The caller writes it, or passes it to the watermark.
 */
export async function renderBrandStage(cutout: Buffer): Promise<Buffer> {
  const { width, height, pad } = BRAND_STAGE;
  const maxW = Math.round(width * (1 - pad * 2));
  const maxH = Math.round(height * (1 - pad * 2));

  const subject = await sharp(cutout)
    .rotate()
    .resize({
      width: maxW,
      height: maxH,
      fit: "inside",
      withoutEnlargement: false,
    })
    .ensureAlpha()
    .png()
    .toBuffer({ resolveWithObject: true });

  const left = Math.round((width - subject.info.width) / 2);
  const top = Math.round((height - subject.info.height) / 2);

  // SVG gradient backdrop — matches storefront brand-stage CSS mood.
  const backdrop = Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
      <defs>
        <radialGradient id="g" cx="50%" cy="42%" r="70%">
          <stop offset="0%" stop-color="#5b3a6e" stop-opacity="0.55"/>
          <stop offset="55%" stop-color="#16101c" stop-opacity="1"/>
          <stop offset="100%" stop-color="#0b0810" stop-opacity="1"/>
        </radialGradient>
      </defs>
      <rect width="100%" height="100%" fill="url(#g)"/>
    </svg>`
  );

  return sharp(backdrop)
    .composite([{ input: subject.data, left, top }])
    .webp({ quality: 82, effort: 4 })
    .toBuffer();
}

/**
 * Paint a transparent cut-out onto the RARE OUD brand stage and write WebP.
 * Returns the public `/uploads/…` path.
 */
export async function composeBrandStage(input: {
  cutout: Buffer;
  productId: string;
  stem: string;
}): Promise<string> {
  const out = await renderBrandStage(input.cutout);

  const dir = path.join(process.cwd(), "public", "uploads", input.productId);
  await mkdir(dir, { recursive: true });
  const name = `${input.stem}-stage.webp`;
  await writeFile(path.join(dir, name), out);
  return `/uploads/${input.productId}/${name}`;
}

export function stageStemFromPublicPath(publicPath: string): string {
  const base = path.basename(publicPath);
  return base.replace(/\.(webp|jpe?g|png)$/i, "").replace(/-stage$/i, "");
}
