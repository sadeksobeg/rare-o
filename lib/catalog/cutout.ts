/**
 * The piece studio's cut-out engine. A segmentation model (ormbg, Apache-2.0,
 * docs/ui/CREDITS.md) runs on this server, so pictures never leave it: it
 * separates the instrument from its background, which is then replaced by the
 * house's black studio.
 */
import { existsSync } from "node:fs";
import path from "node:path";
import sharp from "sharp";

const SIZE = 1024;
const INK = { r: 8, g: 6, b: 10 };

export function cutoutModelPath(): string {
  if (process.env.RO_CUTOUT_MODEL) return process.env.RO_CUTOUT_MODEL;
  // the full model where there is one, the compact one otherwise
  const dir = path.join(process.cwd(), ".models");
  const full = path.join(dir, "ormbg.onnx");
  return existsSync(full) ? full : path.join(dir, "ormbg-q.onnx");
}
export function cutoutAvailable(): boolean {
  return existsSync(cutoutModelPath());
}

/* eslint-disable @typescript-eslint/no-explicit-any */
let session: Promise<any> | null = null;
let queue: Promise<unknown> = Promise.resolve();

async function model() {
  session ??= (async () => {
    // loaded at run time, never bundled (a native module)
    const ort = await import(/* webpackIgnore: true */ "onnxruntime-node");
    return {
      ort,
      s: await ort.InferenceSession.create(cutoutModelPath(), {
        graphOptimizationLevel: "all",
        // modest memory: the shop runs on the same server
        enableCpuMemArena: false,
        enableMemPattern: false,
        intraOpNumThreads: Math.max(1, Math.min(3, Number(process.env.RO_CUTOUT_THREADS) || 2)),
      }),
    };
  })().catch((e) => {
    session = null;
    throw e;
  });
  return session;
}

/** One picture at a time: the shop keeps serving while the studio works. */
function serial<T>(job: () => Promise<T>): Promise<T> {
  const run = queue.then(job, job);
  queue = run.catch(() => {});
  return run;
}

export type Matte = {
  /** the picture, upright, at most 2400 px */
  rgb: Buffer;
  /** one byte per pixel: 255 = the instrument */
  alpha: Buffer;
  width: number;
  height: number;
};

/** Separates the instrument from its background. */
export function matte(input: Buffer): Promise<Matte> {
  return serial(async () => {
    const { ort, s } = await model();
    const base = sharp(input).rotate().resize({ width: 2400, height: 2400, fit: "inside", withoutEnlargement: true });
    const { data: rgb, info } = await base.clone().removeAlpha().raw().toBuffer({ resolveWithObject: true });
    const small = await sharp(rgb, { raw: { width: info.width, height: info.height, channels: 3 } })
      .resize(SIZE, SIZE, { fit: "fill" })
      .raw()
      .toBuffer();
    const plane = SIZE * SIZE;
    const x = new Float32Array(3 * plane);
    for (let i = 0; i < plane; i++) {
      x[i] = small[i * 3]! / 255;
      x[plane + i] = small[i * 3 + 1]! / 255;
      x[2 * plane + i] = small[i * 3 + 2]! / 255;
    }
    const feeds = { [s.inputNames[0]]: new ort.Tensor("float32", x, [1, 3, SIZE, SIZE]) };
    const out = (await s.run(feeds))[s.outputNames[0]];
    const m = out.data as Float32Array;
    let lo = Infinity;
    let hi = -Infinity;
    for (let i = 0; i < plane; i++) {
      lo = Math.min(lo, m[i]!);
      hi = Math.max(hi, m[i]!);
    }
    const span = hi - lo || 1;
    const mask = Buffer.alloc(plane);
    for (let i = 0; i < plane; i++) mask[i] = Math.round(((m[i]! - lo) / span) * 255);
    const alpha = await sharp(mask, { raw: { width: SIZE, height: SIZE, channels: 1 } })
      .resize(info.width, info.height, { fit: "fill", kernel: "lanczos3" })
      // one channel in, one channel out
      .extractChannel(0)
      .raw()
      .toBuffer();
    // a firm edge, kept soft over a pixel or two
    for (let i = 0; i < alpha.length; i++) {
      const v = (alpha[i]! - 40) * (255 / 175);
      alpha[i] = v <= 0 ? 0 : v >= 255 ? 255 : Math.round(v);
    }
    return { rgb, alpha, width: info.width, height: info.height };
  });
}

function bounds(m: Matte, cut = 128) {
  let x0 = m.width;
  let y0 = m.height;
  let x1 = -1;
  let y1 = -1;
  for (let y = 0; y < m.height; y++) {
    for (let x = 0; x < m.width; x++) {
      if (m.alpha[y * m.width + x]! >= cut) {
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
    }
  }
  return x1 < 0 ? null : { x0, y0, x1, y1 };
}

/**
 * The instrument on the house's black: a low plum glow behind it and a soft
 * pool of light where it stands. A whole instrument is framed 4:5 and centred;
 * a close-up keeps its own framing.
 */
export async function studioShot(m: Matte): Promise<Buffer> {
  const b = bounds(m);
  if (!b) throw new Error("NOTHING_FOUND");
  const touches = [b.x0 <= 2, b.y0 <= 2, b.x1 >= m.width - 3, b.y1 >= m.height - 3].filter(Boolean).length;
  const close = touches >= 2;
  const rgba = Buffer.alloc(m.width * m.height * 4);
  for (let i = 0, n = m.width * m.height; i < n; i++) {
    rgba[i * 4] = m.rgb[i * 3]!;
    rgba[i * 4 + 1] = m.rgb[i * 3 + 1]!;
    rgba[i * 4 + 2] = m.rgb[i * 3 + 2]!;
    rgba[i * 4 + 3] = m.alpha[i]!;
  }
  const subject = sharp(rgba, { raw: { width: m.width, height: m.height, channels: 4 } });

  let W: number;
  let H: number;
  let piece: Buffer;
  let left: number;
  let top: number;
  if (close) {
    W = m.width;
    H = m.height;
    piece = await subject.png().toBuffer();
    left = 0;
    top = 0;
  } else {
    const bw = b.x1 - b.x0 + 1;
    const bh = b.y1 - b.y0 + 1;
    H = 2000;
    W = 1600;
    const k = Math.min((H * 0.84) / bh, (W * 0.84) / bw);
    const pw = Math.max(1, Math.round(bw * k));
    const ph = Math.max(1, Math.round(bh * k));
    piece = await subject
      .extract({ left: b.x0, top: b.y0, width: bw, height: bh })
      .resize(pw, ph, { kernel: "lanczos3" })
      .png()
      .toBuffer();
    left = Math.round((W - pw) / 2);
    top = Math.round((H - ph) / 2 + H * 0.01);
  }
  const floor = close ? "" : `<ellipse cx="${W / 2}" cy="${top + (await sharp(piece).metadata()).height! - 6}" rx="${W * 0.3}" ry="${H * 0.022}" fill="url(#f)"/>`;
  const room = Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
      <defs>
        <radialGradient id="g" cx="50%" cy="44%" r="62%">
          <stop offset="0" stop-color="#3a1652" stop-opacity="0.75"/>
          <stop offset="0.55" stop-color="#1a0b24" stop-opacity="0.55"/>
          <stop offset="1" stop-color="#08060a" stop-opacity="0"/>
        </radialGradient>
        <radialGradient id="f" cx="50%" cy="50%" r="50%">
          <stop offset="0" stop-color="#000" stop-opacity="0.85"/>
          <stop offset="1" stop-color="#000" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <rect width="100%" height="100%" fill="#08060a"/>
      <rect width="100%" height="100%" fill="url(#g)"/>
      ${floor}
    </svg>`
  );
  return sharp({ create: { width: W, height: H, channels: 3, background: INK } })
    .composite([{ input: room }, { input: piece, left, top }])
    .webp({ quality: 86, effort: 5 })
    .toBuffer();
}
