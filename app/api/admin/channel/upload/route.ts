import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { saveChannelFile } from "@/lib/staff/channel-files";
import { channelSession, sameOrigin } from "@/lib/staff/channel-http";

export const dynamic = "force-dynamic";

/** One attachment per request; it stays unattached until a message is sent with it. */
export async function POST(req: NextRequest) {
  if (!sameOrigin(req)) return NextResponse.json({ ok: false, error: "FORBIDDEN" }, { status: 403 });
  const session = await channelSession();
  if (!session) return NextResponse.json({ ok: false, error: "UNAUTHORIZED" }, { status: 401 });
  // Rough cap before parsing: the largest allowed file plus form overhead.
  const len = Number(req.headers.get("content-length") ?? 0);
  if (len > 16 * 1024 * 1024) return NextResponse.json({ ok: false, error: "SIZE" }, { status: 413 });

  // Unsent uploads per person are capped so the folder can't be filled.
  const pending = await prisma.staffMessageAttachment.count({
    where: { uploaderId: session.sub, messageId: null, createdAt: { gt: new Date(Date.now() - 86_400_000) } },
  });
  if (pending >= 30) return NextResponse.json({ ok: false, error: "TOO_MANY" }, { status: 429 });

  let file: File | null = null;
  try {
    const form = await req.formData();
    const f = form.get("file");
    if (f instanceof File) file = f;
  } catch {
    return NextResponse.json({ ok: false, error: "EMPTY" }, { status: 400 });
  }
  if (!file) return NextResponse.json({ ok: false, error: "EMPTY" }, { status: 400 });

  const saved = await saveChannelFile(file);
  if (!saved.ok) return NextResponse.json({ ok: false, error: saved.error }, { status: 400 });
  const row = await prisma.staffMessageAttachment.create({
    data: { uploaderId: session.sub, ...saved.file },
    select: { id: true, fileName: true, mime: true, bytes: true, width: true, height: true },
  });
  return NextResponse.json({ ok: true, file: row });
}
