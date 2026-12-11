/**
 * Browser-side image compress before upload — cuts transfer size so the
 * server does less work. Videos/audio pass through unchanged.
 *
 * iPhone HEIC pictures are always converted when the browser can read them
 * (Safari can; Chrome and Firefox cannot), because the server cannot.
 */

function isHeic(file: File): boolean {
  return /image\/hei[cf]/i.test(file.type) || /\.(heic|heif)$/i.test(file.name);
}

export async function compressImageForUpload(
  file: File,
  opts?: { maxEdge?: number; quality?: number }
): Promise<File> {
  const heic = isHeic(file);
  if (!file.type.startsWith("image/") && !heic) return file;
  if (typeof window === "undefined" || typeof createImageBitmap !== "function") {
    return file;
  }

  const maxEdge = opts?.maxEdge ?? 2000;
  const quality = opts?.quality ?? 0.82;

  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, maxEdge / Math.max(bitmap.width, bitmap.height));
    const w = Math.max(1, Math.round(bitmap.width * scale));
    const h = Math.max(1, Math.round(bitmap.height * scale));
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      bitmap.close();
      return file;
    }
    ctx.drawImage(bitmap, 0, 0, w, h);
    bitmap.close();

    const encode = (type: string) =>
      new Promise<Blob | null>((resolve) => canvas.toBlob((b) => resolve(b), type, quality));
    // Safari before 17 cannot write WebP and hands back a PNG instead: use JPEG there.
    let blob = await encode("image/webp");
    if (!blob || blob.type !== "image/webp") blob = await encode("image/jpeg");
    if (!blob || !blob.type.startsWith("image/")) return file;
    if (!heic && blob.size >= file.size) return file;
    const ext = blob.type === "image/webp" ? "webp" : "jpg";
    const base = file.name.replace(/\.[^.]+$/, "") || "image";
    return new File([blob], `${base}.${ext}`, { type: blob.type });
  } catch {
    return file;
  }
}

/**
 * Replaces the files of a native <input type="file"> with compressed copies, so
 * a plain form post sends small pictures. Returns the files that were kept.
 */
export async function compressFileInput(input: HTMLInputElement): Promise<File[]> {
  const picked = [...(input.files ?? [])];
  if (picked.length === 0 || typeof DataTransfer === "undefined") return picked;
  const out = await Promise.all(picked.map((f) => compressImageForUpload(f)));
  try {
    const dt = new DataTransfer();
    for (const f of out) dt.items.add(f);
    input.files = dt.files;
  } catch {
    return picked;
  }
  return out;
}
