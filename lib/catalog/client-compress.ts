/**
 * Browser-side image compress before upload — cuts transfer size so the
 * server does less work. Videos/audio pass through unchanged.
 */
export async function compressImageForUpload(
  file: File,
  opts?: { maxEdge?: number; quality?: number }
): Promise<File> {
  if (!file.type.startsWith("image/")) return file;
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

    const blob: Blob | null = await new Promise((resolve) =>
      canvas.toBlob((b) => resolve(b), "image/webp", quality)
    );
    if (!blob || blob.size >= file.size) return file;
    const base = file.name.replace(/\.[^.]+$/, "") || "image";
    return new File([blob], `${base}.webp`, { type: "image/webp" });
  } catch {
    return file;
  }
}
