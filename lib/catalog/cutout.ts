/**
 * The piece studio's cut-out engine. A segmentation model (ormbg, Apache-2.0,
 * docs/ui/CREDITS.md) runs on this server, so pictures never leave it: it
 * separates the instrument from its background, which is then replaced by the
 * house's black studio, and it reads the soundboard's outline from a straight
 * photograph of the face.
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

export type FaceRead = {
  /** half width ÷ widest half width, from the neck joint (0) to the tail (1) */
  profile: number[];
  /** the soundboard, straightened and cropped joint → tail, edge to edge */
  face: Buffer;
  /** the fingerboard seen from the front, nut → joint, when it could be found */
  board: Buffer | null;
  /** neck length ÷ face length, as photographed */
  neckRatio: number | null;
};

/**
 * Reads a straight photograph of the face. The neck is the long narrow run
 * above the body; the joint is where the body's width starts to open.
 */
export async function readFace(m: Matte): Promise<FaceRead> {
  // upright: turn so the long axis of the shape is vertical
  let sx = 0;
  let sy = 0;
  let n = 0;
  for (let y = 0; y < m.height; y += 2) {
    for (let x = 0; x < m.width; x += 2) {
      if (m.alpha[y * m.width + x]! > 128) {
        sx += x;
        sy += y;
        n++;
      }
    }
  }
  if (n < 500) throw new Error("NOTHING_FOUND");
  const cx = sx / n;
  const cy = sy / n;
  let xx = 0;
  let yy = 0;
  let xy = 0;
  for (let y = 0; y < m.height; y += 2) {
    for (let x = 0; x < m.width; x += 2) {
      if (m.alpha[y * m.width + x]! > 128) {
        xx += (x - cx) ** 2;
        yy += (y - cy) ** 2;
        xy += (x - cx) * (y - cy);
      }
    }
  }
  const tilt = 0.5 * Math.atan2(2 * xy, yy - xx); // radians from vertical
  const deg = (-tilt * 180) / Math.PI;
  const turn = async (buf: Buffer, channels: 1 | 3) =>
    sharp(buf, { raw: { width: m.width, height: m.height, channels } })
      .rotate(deg, { background: channels === 1 ? { r: 0, g: 0, b: 0 } : INK })
      // rotating adds channels (a background colour); keep the ones we came with
      .toColourspace(channels === 1 ? "b-w" : "srgb")
      .removeAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });
  const A = await turn(m.alpha, 1);
  const C = await turn(m.rgb, 3);
  const w = A.info.width;
  const h = A.info.height;
  const a = A.data;

  // width of the shape, row by row
  const rows: { l: number; r: number }[] = [];
  for (let y = 0; y < h; y++) {
    let l = -1;
    let r = -1;
    for (let x = 0; x < w; x++) {
      if (a[y * w + x]! > 128) {
        if (l < 0) l = x;
        r = x;
      }
    }
    rows.push({ l, r });
  }
  const width = (y: number) => (rows[y]!.l < 0 ? 0 : rows[y]!.r - rows[y]!.l + 1);
  let widest = 0;
  let wy = 0;
  for (let y = 0; y < h; y++) {
    if (width(y) > widest) {
      widest = width(y);
      wy = y;
    }
  }
  // the head may be at the top or the bottom of the picture
  let top = 0;
  while (top < h && width(top) === 0) top++;
  let bottom = h - 1;
  while (bottom > 0 && width(bottom) === 0) bottom--;
  const headUp = wy - top > bottom - wy;
  const step = headUp ? -1 : 1;
  const tail = headUp ? bottom : top;
  // from the widest line toward the head, the body narrows until it meets
  // the neck, whose width then hardly changes: that meeting is the joint
  const end = headUp ? top : bottom;
  let narrow = wy;
  while (narrow !== end && width(narrow) >= widest * 0.24) narrow += step;
  const sample: number[] = [];
  for (let k = 20; k <= 110; k += 5) {
    const y = narrow + step * k;
    if ((step < 0 ? y > end : y < end) && width(y) > 0) sample.push(width(y));
  }
  sample.sort((p, q) => p - q);
  const neckW = sample[Math.floor(sample.length / 2)] ?? width(narrow);
  let joint = wy;
  while (joint !== end && width(joint) > neckW * 1.12) joint += step;
  // the board runs up the neck until the pegbox and its pegs widen it again
  let nut: number | null = null;
  for (let y = joint + step * 10; y !== end; y += step) {
    if (width(y) > neckW * 1.5 || width(y) === 0) {
      nut = y - step * 2;
      break;
    }
  }
  const faceLen = Math.abs(tail - joint);
  if (faceLen < 200 || widest < 150) throw new Error("FACE_NOT_READ");

  const profile: number[] = [];
  const centre: number[] = [];
  for (let i = 0; i <= 48; i++) {
    const y = Math.round(joint - step * 0 + (tail - joint) * (i / 48));
    const yy2 = Math.min(h - 1, Math.max(0, y));
    profile.push(width(yy2) / widest);
    centre.push(rows[yy2]!.l < 0 ? w / 2 : (rows[yy2]!.l + rows[yy2]!.r) / 2);
  }
  profile[0] = Math.max(profile[0]!, 0.12);
  profile[48] = 0;
  // A soundboard only widens to its widest line and then narrows: a cushion,
  // a hand or a shadow in the photograph must not dent it.
  const smooth = profile.map((_, i) => {
    const near = profile.slice(Math.max(0, i - 1), Math.min(profile.length, i + 2));
    // the ends turn too fast to average
    return i < 3 || i > 44 ? profile[i]! : near.reduce((s2, v) => s2 + v, 0) / near.length;
  });
  const peak = smooth.indexOf(Math.max(...smooth));
  for (let i = 1; i <= peak; i++) smooth[i] = Math.max(smooth[i]!, smooth[i - 1]!);
  for (let i = 47; i > peak; i--) smooth[i] = Math.max(smooth[i]!, smooth[i + 1]!);
  const most = Math.max(...smooth);
  for (let i = 0; i < profile.length; i++) profile[i] = smooth[i]! / most;
  const midX = centre.slice(4, 44).reduce((s2, v) => s2 + v, 0) / 40;

  // the face texture: soundboard only, black around it
  const y0 = Math.min(joint, tail);
  const left = Math.max(0, Math.round(midX - widest / 2));
  const cropW = Math.min(w - left, widest);
  const faceRgba = Buffer.alloc(cropW * faceLen * 4);
  for (let y = 0; y < faceLen; y++) {
    for (let x = 0; x < cropW; x++) {
      const si = ((y0 + y) * w + left + x) * 3;
      const di = (y * cropW + x) * 4;
      faceRgba[di] = C.data[si]!;
      faceRgba[di + 1] = C.data[si + 1]!;
      faceRgba[di + 2] = C.data[si + 2]!;
      faceRgba[di + 3] = a[(y0 + y) * w + left + x]!;
    }
  }
  let face = sharp(faceRgba, { raw: { width: cropW, height: faceLen, channels: 4 } });
  if (!headUp) face = face.flip();
  const faceBuf = await face.resize({ width: 1400, withoutEnlargement: true }).webp({ quality: 88 }).toBuffer();

  let board: Buffer | null = null;
  let neckRatio: number | null = null;
  if (nut != null) {
    const len = Math.abs(joint - nut);
    neckRatio = len / faceLen;
    const nb = Math.max(8, Math.round(neckW * 1.1));
    const bl = Math.max(0, Math.round(midX - nb / 2));
    const by0 = Math.min(nut, joint);
    if (len > 40) {
      let bs = sharp(C.data, { raw: { width: w, height: h, channels: 3 } }).extract({
        left: bl,
        top: by0,
        width: Math.min(nb, w - bl),
        height: len,
      });
      if (!headUp) bs = bs.flip();
      board = await bs.resize({ height: 900, withoutEnlargement: true }).webp({ quality: 88 }).toBuffer();
    }
  }
  return { profile: profile.map((v) => Math.round(v * 1000) / 1000), face: faceBuf, board, neckRatio };
}
