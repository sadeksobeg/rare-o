import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { readChannelFile } from "@/lib/staff/channel-files";
import { channelSession } from "@/lib/staff/channel-http";

export const dynamic = "force-dynamic";

/** Serves a team-channel attachment to signed-in admins only. */
export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await channelSession();
  if (!session) return new NextResponse("Unauthorized", { status: 401 });
  const { id } = await params;
  const row = await prisma.staffMessageAttachment.findUnique({
    where: { id },
    select: { storageKey: true, mime: true, fileName: true, uploaderId: true, messageId: true, message: { select: { deletedAt: true } } },
  });
  // Unsent files are visible to their uploader only; a deleted message's files to nobody.
  if (!row || (!row.messageId && row.uploaderId !== session.sub) || row.message?.deletedAt) {
    return new NextResponse("Not found", { status: 404 });
  }
  const data = await readChannelFile(row.storageKey);
  if (!data) return new NextResponse("Not found", { status: 404 });
  const download = new URL(req.url).searchParams.get("download") === "1" || row.mime === "application/pdf";
  const name = encodeURIComponent(row.fileName);
  return new NextResponse(new Uint8Array(data), {
    status: 200,
    headers: {
      "Content-Type": row.mime,
      "Content-Length": String(data.length),
      "Content-Disposition": `${download ? "attachment" : "inline"}; filename*=UTF-8''${name}`,
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; img-src 'self'; sandbox",
      "Cache-Control": "private, max-age=3600",
    },
  });
}
