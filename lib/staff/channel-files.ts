/**
 * Team-channel attachments. Files live under storage/uploads/staff (outside
 * public/) and are served only by the admin-gated
 * /api/admin/channel/file/[id] route.
 *  - Images (jpeg/png/webp/gif) are re-encoded to .webp: metadata (GPS,
 *    camera) is stripped and nothing but pixels survives.
 *  - PDFs must start with %PDF- and are always served as a download.
 *  - Plain-text logs must be valid UTF-8 and are served as text/plain.
 * Anything else (SVG, HTML, archives, executables) is refused.
 */
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomBytes } from "node:crypto";
import sharp from "sharp";

export const CHANNEL_MAX_FILES = 6;
export const CHANNEL_MAX_IMAGE_BYTES = 12 * 1024 * 1024;
export const CHANNEL_MAX_PDF_BYTES = 15 * 1024 * 1024;
export const CHANNEL_MAX_TEXT_BYTES = 2 * 1024 * 1024;
const MAX_EDGE = 2560;

export type SavedFile = { storageKey: string; mime: string; bytes: number; width: number | null; height: number | null; fileName: string };
export type FileError = "TYPE" | "SIZE" | "EMPTY";

export function channelFilesRoot(): string {
  return path.join(process.cwd(), "storage", "uploads", "staff");
}

function isImage(buf: Buffer): boolean {
  if (buf.length < 12) return false;
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return true; // jpeg
  if (buf[0] === 0x89 && buf.toString("ascii", 1, 4) === "PNG") return true;
  if (buf.toString("ascii", 0, 4) === "RIFF" && buf.toString("ascii", 8, 12) === "WEBP") return true;
  if (buf.toString("ascii", 0, 4) === "GIF8") return true;
  return false;
}

function cleanName(name: string, ext: string): string {
  const base = name
    .replace(/\.[^.]*$/, "")
    .replace(/[\u0000-\u001f<>:"/\\|?*]+/g, " ")
    .trim()
    .slice(0, 80);
  return `${base || "file"}.${ext}`;
}

/** Validates and stores one upload. Never trusts the browser's type or name. */
export async function saveChannelFile(file: File): Promise<{ ok: true; file: SavedFile } | { ok: false; error: FileError }> {
  if (!file || file.size === 0) return { ok: false, error: "EMPTY" };
  const buf = Buffer.from(await file.arrayBuffer());
  const month = new Date().toISOString().slice(0, 7);
  const dir = path.join(channelFilesRoot(), month);
  const id = randomBytes(16).toString("hex");

  if (isImage(buf)) {
    if (buf.length > CHANNEL_MAX_IMAGE_BYTES) return { ok: false, error: "SIZE" };
    let out: { data: Buffer; info: { width: number; height: number } };
    try {
      out = await sharp(buf, { animated: false, limitInputPixels: 80_000_000 })
        .rotate()
        .resize({ width: MAX_EDGE, height: MAX_EDGE, fit: "inside", withoutEnlargement: true })
        .webp({ quality: 82 })
        .toBuffer({ resolveWithObject: true });
    } catch {
      return { ok: false, error: "TYPE" };
    }
    await mkdir(dir, { recursive: true });
    const key = `${month}/${id}.webp`;
    await writeFile(path.join(channelFilesRoot(), key), out.data);
    return {
      ok: true,
      file: { storageKey: key, mime: "image/webp", bytes: out.data.length, width: out.info.width, height: out.info.height, fileName: cleanName(file.name, "webp") },
    };
  }

  if (buf.toString("ascii", 0, 5) === "%PDF-") {
    if (buf.length > CHANNEL_MAX_PDF_BYTES) return { ok: false, error: "SIZE" };
    await mkdir(dir, { recursive: true });
    const key = `${month}/${id}.pdf`;
    await writeFile(path.join(channelFilesRoot(), key), buf);
    return { ok: true, file: { storageKey: key, mime: "application/pdf", bytes: buf.length, width: null, height: null, fileName: cleanName(file.name, "pdf") } };
  }

  const looksText = /\.(txt|log|csv)$/i.test(file.name) && !buf.includes(0);
  if (looksText) {
    if (buf.length > CHANNEL_MAX_TEXT_BYTES) return { ok: false, error: "SIZE" };
    try {
      new TextDecoder("utf-8", { fatal: true }).decode(buf);
    } catch {
      return { ok: false, error: "TYPE" };
    }
    await mkdir(dir, { recursive: true });
    const key = `${month}/${id}.txt`;
    await writeFile(path.join(channelFilesRoot(), key), buf);
    const ext = file.name.match(/\.(txt|log|csv)$/i)?.[1]?.toLowerCase() ?? "txt";
    return { ok: true, file: { storageKey: key, mime: "text/plain; charset=utf-8", bytes: buf.length, width: null, height: null, fileName: cleanName(file.name, ext) } };
  }

  return { ok: false, error: "TYPE" };
}

/** Reads a stored file by its key; refuses any key that could escape the folder. */
export async function readChannelFile(storageKey: string): Promise<Buffer | null> {
  if (!/^\d{4}-\d{2}\/[a-f0-9]{32}\.(webp|pdf|txt)$/.test(storageKey)) return null;
  try {
    return await readFile(path.join(channelFilesRoot(), storageKey));
  } catch {
    return null;
  }
}
