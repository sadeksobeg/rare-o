/**
 * What an uploaded file really is, read from its first bytes.
 *
 * Browsers label the same file differently (an .m4a is "audio/x-m4a" on
 * Windows Chrome, "audio/mp4" on Safari, and an .opus or .heic often has no
 * label at all), so the label is never used to accept or refuse a file.
 */

export type SniffedMedia =
  | { kind: "image"; format: "jpeg" | "png" | "webp" | "gif" | "tiff" | "avif" | "heic" }
  | { kind: "video"; format: "mp4" | "mov" | "webm" }
  | { kind: "audio"; format: "mp3" | "m4a" | "aac" | "wav" | "ogg" | "flac" | "webm" };

/** ISO-BMFF brands that hold a still picture (HEIF family). */
const HEIF_BRANDS = new Set(["heic", "heix", "hevc", "hevx", "heim", "heis", "hevm", "hevs", "mif1", "msf1"]);
const AVIF_BRANDS = new Set(["avif", "avis"]);
const AUDIO_MP4_BRANDS = new Set(["M4A ", "M4B ", "M4P ", "F4A ", "F4B "]);

function ftypBrands(buf: Buffer): string[] {
  const size = buf.readUInt32BE(0);
  const end = Math.min(buf.length, size >= 16 && size <= 4096 ? size : 64);
  const brands = [buf.toString("latin1", 8, 12)];
  for (let i = 16; i + 4 <= end; i += 4) brands.push(buf.toString("latin1", i, i + 4));
  return brands;
}

/** MPEG audio frame header (MP3 and friends): 11 sync bits and a layer that is not 00. */
function isMpegFrame(buf: Buffer, i: number): boolean {
  return buf[i] === 0xff && (buf[i + 1]! & 0xe0) === 0xe0 && (buf[i + 1]! & 0x06) !== 0;
}

/** AAC in an ADTS stream: 12 sync bits and layer 00. */
function isAdtsFrame(buf: Buffer, i: number): boolean {
  return buf[i] === 0xff && (buf[i + 1]! & 0xf6) === 0xf0;
}

export function sniffMedia(buf: Buffer): SniffedMedia | null {
  if (buf.length < 12) return null;
  const ascii = (a: number, b: number) => buf.toString("latin1", a, b);

  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return { kind: "image", format: "jpeg" };
  if (buf[0] === 0x89 && ascii(1, 4) === "PNG") return { kind: "image", format: "png" };
  if (ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP") return { kind: "image", format: "webp" };
  if (ascii(0, 4) === "GIF8") return { kind: "image", format: "gif" };
  if (ascii(0, 4) === "II*\0" || ascii(0, 4) === "MM\0*") return { kind: "image", format: "tiff" };

  if (ascii(4, 8) === "ftyp") {
    const brands = ftypBrands(buf);
    if (brands.some((b) => AVIF_BRANDS.has(b))) return { kind: "image", format: "avif" };
    if (brands.some((b) => HEIF_BRANDS.has(b))) return { kind: "image", format: "heic" };
    if (AUDIO_MP4_BRANDS.has(brands[0]!)) return { kind: "audio", format: "m4a" };
    if (brands[0] === "qt  ") return { kind: "video", format: "mov" };
    return { kind: "video", format: "mp4" };
  }
  if (buf[0] === 0x1a && buf[1] === 0x45 && buf[2] === 0xdf && buf[3] === 0xa3) {
    return { kind: "video", format: "webm" };
  }

  if (ascii(0, 4) === "OggS") return { kind: "audio", format: "ogg" };
  if (ascii(0, 4) === "fLaC") return { kind: "audio", format: "flac" };
  if (ascii(0, 4) === "RIFF" && ascii(8, 12) === "WAVE") return { kind: "audio", format: "wav" };
  if (ascii(0, 3) === "ID3") {
    // The tag can sit in front of AAC as well as MP3: look at the first frame after it.
    const tagEnd =
      10 + (((buf[6]! & 0x7f) << 21) | ((buf[7]! & 0x7f) << 14) | ((buf[8]! & 0x7f) << 7) | (buf[9]! & 0x7f));
    if (tagEnd + 2 < buf.length && isAdtsFrame(buf, tagEnd)) return { kind: "audio", format: "aac" };
    return { kind: "audio", format: "mp3" };
  }
  if (isAdtsFrame(buf, 0)) return { kind: "audio", format: "aac" };
  if (isMpegFrame(buf, 0)) return { kind: "audio", format: "mp3" };
  // Some encoders leave zero padding before the first MP3 frame.
  const scan = Math.min(buf.length - 4, 8192);
  for (let i = 0; i < scan && buf[i] === 0; i++) {
    if (isMpegFrame(buf, i + 1)) return { kind: "audio", format: "mp3" };
  }
  return null;
}

/** File name hint when the browser gave no type (drag and drop, odd extensions). */
export function kindFromName(name: string): "image" | "video" | "audio" | null {
  const ext = name.toLowerCase().split(".").pop() ?? "";
  if (["jpg", "jpeg", "png", "webp", "gif", "tif", "tiff", "avif", "heic", "heif"].includes(ext)) return "image";
  if (["mp4", "m4v", "mov", "webm"].includes(ext)) return "video";
  if (["mp3", "m4a", "aac", "wav", "wave", "ogg", "oga", "opus", "flac"].includes(ext)) return "audio";
  return null;
}
