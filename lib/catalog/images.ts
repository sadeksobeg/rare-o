import { mkdir, unlink, writeFile } from "node:fs/promises";
import { binRecord } from "@/lib/ops/recycle";
import path from "node:path";
import { randomBytes } from "node:crypto";
import sharp from "sharp";
import { applyWatermark, keepOriginal, setWatermark } from "@/lib/catalog/watermark";

import { prisma } from "@/lib/db/prisma";
import { probeImageDimensions } from "@/lib/catalog/image-dimensions";
import {
  normalizeDepthEllipse,
  type DepthEllipse,
} from "@/lib/catalog/depth-field";
import {
  blurStemFromPublicPath,
  writeBlurDerivative,
} from "@/lib/catalog/depth-field-blur";
import { clampFocal, clampStageScale } from "@/lib/catalog/image-focal";
import {
  isProductMediaSlotId,
  slotMeta,
} from "@/lib/catalog/media-slots";

const MAX_MEDIA = 8;
const MAX_IMAGE_BYTES = 8 * 1024 * 1024;
const MAX_VIDEO_BYTES = 48 * 1024 * 1024;
const MAX_AUDIO_BYTES = 16 * 1024 * 1024;
/** Soft floor — studio compresses afterward; phone photos must still clear. */
const MIN_LONG_SIDE = 600;
/** Longest edge after compression (saves disk + bandwidth). */
const MAX_LONG_SIDE = 2000;
const WEBP_QUALITY = 78;

const ALLOWED_IMAGE = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

/** Explicit reject — never store active SVG even if MIME is spoofed. */
function isSvgPayload(buf: Buffer, declaredType: string): boolean {
  if (declaredType === "image/svg+xml") return true;
  const head = buf.subarray(0, Math.min(buf.length, 256)).toString("utf8");
  return /^\s*<\?xml/i.test(head) || /^\s*<svg[\s>]/i.test(head);
}

const ALLOWED_VIDEO = new Set(["video/mp4", "video/webm"]);

/**
 * mp3/ogg only — deliberately excludes audio/mp4 (m4a): m4a shares the same
 * ISO-BMFF "ftyp" container as mp4 video, which would make magic-byte
 * sniffing ambiguous between an audio and a video upload (see
 * detectMediaMagic below). Two safe, unambiguous formats cover the real use
 * case (short product voice notes / oud sound samples) without that risk.
 */
const ALLOWED_AUDIO = new Set(["audio/mpeg", "audio/ogg"]);

const EXT: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "video/mp4": "mp4",
  "video/webm": "webm",
  "audio/mpeg": "mp3",
  "audio/ogg": "ogg",
};

/** Magic-byte sniff — do not trust client MIME alone. */
export function detectMediaMagic(buf: Buffer): "image" | "video" | "audio" | null {
  if (buf.length < 12) return null;
  // JPEG
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "image";
  // PNG
  if (
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47
  ) {
    return "image";
  }
  // WEBP: RIFF....WEBP
  if (
    buf.toString("ascii", 0, 4) === "RIFF" &&
    buf.toString("ascii", 8, 12) === "WEBP"
  ) {
    return "image";
  }
  // MP4 / ISO BMFF: ....ftyp
  if (buf.toString("ascii", 4, 8) === "ftyp") return "video";
  // WebM / Matroska EBML
  if (
    buf[0] === 0x1a &&
    buf[1] === 0x45 &&
    buf[2] === 0xdf &&
    buf[3] === 0xa3
  ) {
    return "video";
  }
  // OGG: "OggS"
  if (buf.toString("ascii", 0, 4) === "OggS") return "audio";
  // MP3: ID3v2 tag, or a raw MPEG frame sync (11 set bits: 0xFF Ex/Fx)
  if (buf.toString("ascii", 0, 3) === "ID3") return "audio";
  if (buf[0] === 0xff && (buf[1]! & 0xe0) === 0xe0) return "audio";
  return null;
}

export type ImageActionError =
  | "TYPE"
  | "SIZE"
  | "DIM"
  | "MAX"
  | "NOT_FOUND"
  | "GENERIC";

function uploadsRoot() {
  return path.join(process.cwd(), "public", "uploads");
}

export async function listProductImages(productId: string) {
  return prisma.productImage.findMany({
    where: { productId },
    orderBy: { sortOrder: "asc" },
  });
}

export async function attachProductImage(input: {
  productId: string;
  file: File;
  altAr?: string;
  altEn?: string;
  /** Named studio slot — replaces any existing row in the same slot. */
  slot?: string;
  /** The row shown in that slot (older products have rows without a slot name). */
  replaceId?: string;
  watermark?: boolean;
}): Promise<{ ok: true; path: string } | { ok: false; error: ImageActionError }> {
  const product = await prisma.product.findUnique({
    where: { id: input.productId },
    select: { id: true, _count: { select: { images: true } } },
  });
  if (!product) return { ok: false, error: "NOT_FOUND" };

  const slot =
    input.slot && isProductMediaSlotId(input.slot) ? input.slot : "";
  const meta = slot ? slotMeta(slot) : null;

  const existingInSlot = slot
    ? ((await prisma.productImage.findFirst({
        where: { productId: input.productId, slot },
      })) ??
      (input.replaceId
        ? await prisma.productImage.findFirst({
            where: { id: input.replaceId, productId: input.productId, kind: meta?.kind },
          })
        : null))
    : null;

  if (!existingInSlot && product._count.images >= MAX_MEDIA) {
    return { ok: false, error: "MAX" };
  }

  const type = input.file.type;
  const isImage = ALLOWED_IMAGE.has(type);
  const isVideo = ALLOWED_VIDEO.has(type);
  const isAudio = ALLOWED_AUDIO.has(type);
  if (!isImage && !isVideo && !isAudio) return { ok: false, error: "TYPE" };

  if (meta) {
    if (meta.kind === "image" && !isImage) return { ok: false, error: "TYPE" };
    if (meta.kind === "video" && !isVideo) return { ok: false, error: "TYPE" };
    if (meta.kind === "audio" && !isAudio) return { ok: false, error: "TYPE" };
  }

  const maxBytes = isVideo
    ? MAX_VIDEO_BYTES
    : isAudio
      ? MAX_AUDIO_BYTES
      : MAX_IMAGE_BYTES;
  if (input.file.size > maxBytes) return { ok: false, error: "SIZE" };

  const buf = Buffer.from(await input.file.arrayBuffer());

  if (isSvgPayload(buf, type)) return { ok: false, error: "TYPE" };

  const magicKind = detectMediaMagic(buf);
  if (!magicKind) return { ok: false, error: "TYPE" };
  if (isImage && magicKind !== "image") return { ok: false, error: "TYPE" };
  if (isVideo && magicKind !== "video") return { ok: false, error: "TYPE" };
  if (isAudio && magicKind !== "audio") return { ok: false, error: "TYPE" };

  let outBuf = buf;
  let outExt = EXT[type] ?? "bin";

  if (isImage) {
    const dims = probeImageDimensions(buf);
    if (!dims || Math.max(dims.width, dims.height) < MIN_LONG_SIDE) {
      return { ok: false, error: "DIM" };
    }
    // Compress: rotate, fit inside 2000px, WebP — strips EXIF and cuts disk use.
    try {
      outBuf = Buffer.from(
        await sharp(buf)
          .rotate()
          .resize({
            width: MAX_LONG_SIDE,
            height: MAX_LONG_SIDE,
            fit: "inside",
            withoutEnlargement: true,
          })
          .webp({ quality: WEBP_QUALITY, effort: 4 })
          .toBuffer()
      );
      outExt = "webp";
    } catch {
      return { ok: false, error: "TYPE" };
    }
  }

  const stem = `${Date.now()}-${randomBytes(6).toString("hex")}`;
  let suffix = "";
  if (isImage && input.watermark !== false) {
    const marked = await applyWatermark(outBuf);
    if (marked !== outBuf) {
      await keepOriginal(input.productId, stem, outBuf);
      outBuf = Buffer.from(marked);
      suffix = "-wm";
    }
  }
  const name = `${stem}${suffix}.${outExt}`;
  const dir = path.join(uploadsRoot(), input.productId);
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, name), outBuf);

  const publicPath = `/uploads/${input.productId}/${name}`;
  const kind = isVideo ? "video" : isAudio ? "audio" : "image";
  const sortOrder =
    meta?.sortOrder ??
    ((
      await prisma.productImage.aggregate({
        where: { productId: input.productId },
        _max: { sortOrder: true },
      })
    )._max.sortOrder ?? -1) + 1;

  if (existingInSlot) {
    await prisma.productImage.update({
      where: { id: existingInSlot.id },
      data: {
        path: publicPath,
        altAr: input.altAr?.trim() || existingInSlot.altAr,
        altEn: input.altEn?.trim() || existingInSlot.altEn,
        kind,
        sortOrder,
        slot,
        // New file → reset framing so the previous crop does not mislead.
        focalX: 50,
        focalY: 50,
        stageScale: 100,
      },
    });
    if (existingInSlot.path.startsWith("/uploads/")) {
      const abs = path.join(
        process.cwd(),
        "public",
        existingInSlot.path.replace(/^\//, "")
      );
      try {
        await unlink(abs);
      } catch {
        /* gone */
      }
    }
  } else {
    await prisma.productImage.create({
      data: {
        productId: input.productId,
        path: publicPath,
        altAr: input.altAr?.trim() || "",
        altEn: input.altEn?.trim() || "",
        sortOrder,
        kind,
        slot,
        focalX: 50,
        focalY: 50,
        stageScale: 100,
      },
    });
  }

  // Cut-outs / studio stills sit on the house 4:5 brand plate — not the
  // uploaded file's native aspect. Flip presentation on every image attach.
  if (isImage) {
    await prisma.product.update({
      where: { id: input.productId },
      data: { mediaPresentation: "brand_stage" },
    });
  }

  return { ok: true, path: publicPath };
}

export async function removeProductImage(
  imageId: string
): Promise<{ ok: true } | { ok: false; error: ImageActionError }> {
  const image = await prisma.productImage.findUnique({ where: { id: imageId } });
  if (!image) return { ok: false, error: "NOT_FOUND" };

  // The row goes to the restore bin and the file stays on disk, so support can
  // put the picture back exactly as it was.
  await binRecord("product_image", imageId, image.path.split("/").pop() ?? image.path, image);
  await prisma.productImage.delete({ where: { id: imageId } });

  return { ok: true };
}

/** Adds or takes off the house seal on one picture. */
export async function setProductImageWatermark(imageId: string, on: boolean): Promise<string | null> {
  const row = await prisma.productImage.findUnique({ where: { id: imageId } });
  if (!row || row.kind !== "image" || !row.path.startsWith("/uploads/")) return null;
  const next = await setWatermark(row.productId, row.path, on);
  if (next !== row.path) await prisma.productImage.update({ where: { id: row.id }, data: { path: next } });
  return next;
}

export async function reorderProductImage(
  imageId: string,
  direction: "earlier" | "later"
): Promise<{ ok: true } | { ok: false; error: ImageActionError }> {
  const image = await prisma.productImage.findUnique({ where: { id: imageId } });
  if (!image) return { ok: false, error: "NOT_FOUND" };

  const siblings = await prisma.productImage.findMany({
    where: { productId: image.productId },
    orderBy: { sortOrder: "asc" },
  });
  const idx = siblings.findIndex((s) => s.id === imageId);
  if (idx < 0) return { ok: false, error: "NOT_FOUND" };

  const swapWith =
    direction === "earlier" ? siblings[idx - 1] : siblings[idx + 1];
  if (!swapWith) return { ok: true };

  await prisma.$transaction([
    prisma.productImage.update({
      where: { id: image.id },
      data: { sortOrder: swapWith.sortOrder },
    }),
    prisma.productImage.update({
      where: { id: swapWith.id },
      data: { sortOrder: image.sortOrder },
    }),
  ]);

  return { ok: true };
}

export async function updateProductImageAlts(input: {
  imageId: string;
  altAr: string;
  altEn: string;
}): Promise<{ ok: true } | { ok: false; error: ImageActionError }> {
  try {
    await prisma.productImage.update({
      where: { id: input.imageId },
      data: {
        altAr: input.altAr.trim(),
        altEn: input.altEn.trim(),
      },
    });
    return { ok: true };
  } catch {
    return { ok: false, error: "NOT_FOUND" };
  }
}

export async function updateProductImageFocal(input: {
  imageId: string;
  focalX: number;
  focalY: number;
  stageScale?: number;
}): Promise<{ ok: true } | { ok: false; error: ImageActionError }> {
  try {
    await prisma.productImage.update({
      where: { id: input.imageId },
      data: {
        focalX: clampFocal(input.focalX),
        focalY: clampFocal(input.focalY),
        ...(input.stageScale != null
          ? { stageScale: clampStageScale(input.stageScale) }
          : {}),
      },
    });
    return { ok: true };
  } catch {
    return { ok: false, error: "NOT_FOUND" };
  }
}

export async function updateProductImageDepthEllipse(input: {
  imageId: string;
  ellipse: Partial<DepthEllipse>;
}): Promise<{ ok: true } | { ok: false; error: ImageActionError }> {
  const e = normalizeDepthEllipse(input.ellipse);
  try {
    await prisma.productImage.update({
      where: { id: input.imageId },
      data: {
        focalX: e.focalX,
        focalY: e.focalY,
        focusRx: e.focusRx,
        focusRy: e.focusRy,
        focusRot: e.focusRot,
        feather: e.feather,
      },
    });
    return { ok: true };
  } catch {
    return { ok: false, error: "NOT_FOUND" };
  }
}

/** Ensure a low-res blur plate exists for depth_field presentation. */
export async function ensureProductImageBlurPath(
  imageId: string
): Promise<string | null> {
  const row = await prisma.productImage.findUnique({ where: { id: imageId } });
  if (!row || row.kind !== "image" || !row.path.startsWith("/uploads/")) return null;
  if (row.blurPath) return row.blurPath;
  const abs = path.join(process.cwd(), "public", row.path.replace(/^\//, ""));
  const blurPath = await writeBlurDerivative({
    sourceAbs: abs,
    productId: row.productId,
    stem: blurStemFromPublicPath(row.path),
  });
  await prisma.productImage.update({
    where: { id: row.id },
    data: { blurPath },
  });
  return blurPath;
}

/**
 * Drop image rows that reuse another image path on the same product
 * (keeps the earliest sortOrder). Also removes orphan upload files for those rows.
 */
export async function dedupeProductImagePaths(
  productId: string
): Promise<{ removed: number }> {
  const rows = await prisma.productImage.findMany({
    where: { productId, kind: "image" },
    orderBy: [{ sortOrder: "asc" }, { id: "asc" }],
  });
  const seen = new Set<string>();
  const dupes: typeof rows = [];
  for (const row of rows) {
    if (seen.has(row.path)) dupes.push(row);
    else seen.add(row.path);
  }
  for (const row of dupes) {
    await prisma.productImage.delete({ where: { id: row.id } });
    if (row.path.startsWith("/uploads/")) {
      const abs = path.join(process.cwd(), "public", row.path.replace(/^\//, ""));
      try {
        await unlink(abs);
      } catch {
        /* gone */
      }
    }
  }
  return { removed: dupes.length };
}
