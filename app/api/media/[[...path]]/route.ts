import { createReadStream, existsSync, statSync } from "node:fs";
import path from "node:path";
import { Readable } from "node:stream";
import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MIME: Record<string, string> = {
  ".webp": "image/webp",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".mp4": "video/mp4",
  ".webm": "video/webm",
  ".mp3": "audio/mpeg",
  ".ogg": "audio/ogg",
  ".m4a": "audio/mp4",
  // Kept as uploaded only when the server has no ffmpeg to turn them into .m4a.
  ".aac": "audio/aac",
  ".wav": "audio/wav",
  ".flac": "audio/flac",
};

function uploadsRoot() {
  return path.join(process.cwd(), "public", "uploads");
}

/**
 * Fallback media serving for local / when nginx /uploads is not configured.
 * Production nginx should alias /uploads/ → /var/lib/rareoud/media/public/.
 */
export async function GET(
  _req: Request,
  ctx: { params: Promise<{ path?: string[] }> }
) {
  const parts = (await ctx.params).path ?? [];
  if (parts.length === 0 || parts.length > 8) {
    return new NextResponse("Not found", { status: 404 });
  }
  for (const p of parts) {
    if (!p || p === "." || p === ".." || p.includes("\\") || p.includes("\0")) {
      return new NextResponse("Not found", { status: 404 });
    }
  }

  const root = uploadsRoot();
  const abs = path.resolve(root, ...parts);
  if (!abs.startsWith(root + path.sep) && abs !== root) {
    return new NextResponse("Not found", { status: 404 });
  }
  if (!existsSync(abs) || !statSync(abs).isFile()) {
    return new NextResponse("Not found", { status: 404 });
  }

  const ext = path.extname(abs).toLowerCase();
  const type = MIME[ext] ?? "application/octet-stream";
  const stream = createReadStream(abs);
  const web = Readable.toWeb(stream) as ReadableStream;

  return new NextResponse(web, {
    status: 200,
    headers: {
      "Content-Type": type,
      "Cache-Control": "public, max-age=2592000",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
