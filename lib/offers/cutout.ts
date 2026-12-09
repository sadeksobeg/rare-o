import sharp from "sharp";

/**
 * True when a meaningful share of the picture is transparent.
 * Opaque photographs, including those with an unused alpha channel, stay false.
 * A white studio backdrop is not a cut-out — only real transparency.
 */
export async function imageLooksCutout(input: Buffer): Promise<boolean> {
  try {
    const meta = await sharp(input).metadata();
    if (!meta.hasAlpha) return false;
    const { data, info } = await sharp(input)
      .ensureAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });
    const channels = info.channels;
    if (channels < 4 || data.length < 4) return false;
    let transparent = 0;
    let samples = 0;
    const stride = channels * 8;
    for (let i = channels - 1; i < data.length; i += stride) {
      samples += 1;
      if ((data[i] ?? 255) < 24) transparent += 1;
    }
    return samples > 0 && transparent / samples >= 0.06;
  } catch {
    return false;
  }
}
