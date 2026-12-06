import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

/** Tiny blurred plate for the depth-field backdrop (same photo; no new subject pixels). */
export async function writeBlurDerivative(input: {
  sourceAbs: string;
  productId: string;
  stem: string;
}): Promise<string> {
  const dir = path.join(process.cwd(), "public", "uploads", input.productId);
  await mkdir(dir, { recursive: true });
  const name = `${input.stem}-blur.webp`;
  const outAbs = path.join(dir, name);

  // Low-res + strong blur baked in — avoids runtime blur of large files on mobile.
  const buf = await sharp(input.sourceAbs)
    .rotate()
    .resize({ width: 480, height: 600, fit: "cover", position: "centre" })
    .modulate({ brightness: 0.55, saturation: 0.75 })
    .blur(18)
    .webp({ quality: 62, effort: 4 })
    .toBuffer();

  await writeFile(outAbs, buf);
  return `/uploads/${input.productId}/${name}`;
}

export function blurStemFromPublicPath(publicPath: string): string {
  return path
    .basename(publicPath)
    .replace(/\.(webp|jpe?g|png)$/i, "")
    .replace(/-(blur|stage)$/i, "");
}
