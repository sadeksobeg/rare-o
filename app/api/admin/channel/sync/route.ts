import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { channelChangesSince, channelUnreadCount, whoIsTyping } from "@/lib/staff/channel";
import { channelSession } from "@/lib/staff/channel-http";
import { isOnline } from "@/lib/staff/presence";

export const dynamic = "force-dynamic";

/**
 * Live team channel. The open channel polls every few seconds with the
 * server time it last saw; the admin shell polls with ?lite=1 for the unread
 * badge and new-message notifications.
 */
export async function GET(req: NextRequest) {
  const session = await channelSession();
  if (!session) return NextResponse.json({ ok: false }, { status: 401 });
  const url = new URL(req.url);
  const afterRaw = Number(url.searchParams.get("after"));
  const now = new Date();
  // Never look back more than 10 minutes: a long-asleep tab reloads instead.
  const after = new Date(Number.isFinite(afterRaw) && afterRaw > 0 ? Math.max(afterRaw, now.getTime() - 10 * 60_000) : now.getTime());
  const lite = url.searchParams.get("lite") === "1";

  if (lite) {
    const [unread, fresh] = await Promise.all([
      channelUnreadCount(session.sub),
      prisma.staffMessage.findMany({
        where: { createdAt: { gt: after }, authorId: { not: session.sub }, deletedAt: null },
        orderBy: { createdAt: "asc" },
        take: 5,
        select: { id: true, authorId: true, body: true, kind: true, priority: true },
      }),
    ]);
    const names = fresh.length
      ? new Map((await prisma.adminUser.findMany({ where: { id: { in: fresh.map((m) => m.authorId) } }, select: { id: true, name: true } })).map((a) => [a.id, a.name]))
      : new Map<string, string>();
    return NextResponse.json(
      {
        ok: true,
        now: now.getTime(),
        unread,
        fresh: fresh.map((m) => ({
          id: m.id,
          author: names.get(m.authorId) ?? "—",
          kind: m.kind,
          priority: m.priority,
          preview: m.body.slice(0, 140),
        })),
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  }

  const [messages, unread, admins] = await Promise.all([
    channelChangesSince(after),
    channelUnreadCount(session.sub),
    prisma.adminUser.findMany({ select: { id: true, lastSeenAt: true } }),
  ]);
  return NextResponse.json(
    {
      ok: true,
      now: now.getTime(),
      messages,
      unread,
      typing: whoIsTyping(session.sub),
      online: admins.filter((a) => isOnline(a.lastSeenAt, now)).map((a) => a.id),
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}
