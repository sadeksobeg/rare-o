import { readFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getAdminSession } from "@/lib/auth/admin-session";
import { prisma } from "@/lib/db/prisma";
import { returnsUploadsRoot } from "@/lib/returns/media";

const FILE_NAME_RE = /^[0-9a-f]{16}\.webp$/;

function notFound() {
  return new NextResponse(null, { status: 404 });
}

/** Admin-only return claim photos (same portal gate as shipping). */
export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ requestId: string; file: string }> }
) {
  const { requestId, file } = await params;
  if (!FILE_NAME_RE.test(file) || !requestId || requestId.includes("..")) {
    return notFound();
  }

  const adminSession = await getAdminSession();
  if (!adminSession || adminSession.mustChangePassword) return notFound();

  const row = await prisma.returnRequest.findUnique({
    where: { id: requestId },
    select: { id: true },
  });
  if (!row) return notFound();

  const root = returnsUploadsRoot();
  const filePath = path.join(root, requestId, file);
  const resolved = path.resolve(filePath);
  if (!resolved.startsWith(path.resolve(root))) return notFound();

  try {
    const buf = await readFile(resolved);
    return new NextResponse(buf, {
      status: 200,
      headers: {
        "Content-Type": "image/webp",
        "Cache-Control": "private, max-age=3600",
      },
    });
  } catch {
    return notFound();
  }
}
