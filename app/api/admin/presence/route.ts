import { NextResponse, type NextRequest } from "next/server";
import { getAdminSession } from "@/lib/auth/admin-session";
import { prisma } from "@/lib/db/prisma";
import { isOnline, recordHeartbeat } from "@/lib/staff/presence";
import { getAdminRole } from "@/lib/staff/roles";

export const dynamic = "force-dynamic";

/**
 * Admin shell heartbeat. Every admin updates their own "last seen";
 * the support role additionally receives who is online and the presence
 * events (sign-ins, comebacks) of other accounts since `since`.
 */
export async function POST(req: NextRequest) {
  const origin = req.headers.get("origin");
  let originHost: string | null = null;
  try {
    originHost = origin ? new URL(origin).host : null;
  } catch {
    originHost = "invalid";
  }
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  if (originHost && originHost !== host) {
    return NextResponse.json({ ok: false }, { status: 403 });
  }
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ ok: false }, { status: 401 });

  let body: { path?: unknown; since?: unknown } = {};
  try {
    body = (await req.json()) as typeof body;
  } catch {
    /* empty body is fine */
  }
  const path = typeof body.path === "string" ? body.path : "";
  await recordHeartbeat(session.sub, path);

  if ((await getAdminRole(session.sub)) !== "support") {
    return NextResponse.json({ ok: true });
  }

  const sinceMs = typeof body.since === "number" && Number.isFinite(body.since) ? body.since : Date.now();
  const since = new Date(Math.max(sinceMs, Date.now() - 10 * 60_000));
  const [events, admins] = await Promise.all([
    prisma.adminPresenceEvent.findMany({
      where: { createdAt: { gt: since }, adminId: { not: session.sub } },
      orderBy: { createdAt: "asc" },
      take: 20,
    }),
    prisma.adminUser.findMany({
      select: { id: true, name: true, role: true, lastSeenAt: true, lastSeenPath: true },
    }),
  ]);
  const byId = new Map(admins.map((a) => [a.id, a]));
  const now = new Date();
  return NextResponse.json({
    ok: true,
    now: now.getTime(),
    online: admins
      .filter((a) => a.id !== session.sub && isOnline(a.lastSeenAt, now))
      .map((a) => ({ id: a.id, name: a.name, role: a.role, path: a.lastSeenPath })),
    events: events.map((e) => ({
      id: e.id,
      kind: e.kind,
      at: e.createdAt.getTime(),
      name: byId.get(e.adminId)?.name ?? "—",
      role: byId.get(e.adminId)?.role ?? "admin",
    })),
  });
}
