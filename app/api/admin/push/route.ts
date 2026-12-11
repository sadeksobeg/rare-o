import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { channelSession, sameOrigin } from "@/lib/staff/channel-http";
import { isAllowedPushEndpoint, pushPublicKey } from "@/lib/push/web-push";

export const dynamic = "force-dynamic";

/** Devices one admin may keep subscribed; the oldest goes first. */
const MAX_DEVICES = 8;

const subSchema = z.object({
  endpoint: z.string().min(10).max(1000),
  keys: z
    .object({ p256dh: z.string().max(200).optional(), auth: z.string().max(100).optional() })
    .optional(),
});

function noStore(body: unknown, status = 200) {
  return NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

/** Is push configured, and is this device already subscribed? */
export async function GET(req: NextRequest) {
  const session = await channelSession();
  if (!session) return noStore({ ok: false }, 401);
  const endpoint = new URL(req.url).searchParams.get("endpoint") ?? "";
  const mine = endpoint
    ? await prisma.adminPushSubscription.findFirst({ where: { endpoint, adminId: session.sub }, select: { id: true } })
    : null;
  return noStore({ ok: true, publicKey: pushPublicKey(), subscribed: Boolean(mine) });
}

/** Subscribe this device (or move it to the signed-in admin). */
export async function POST(req: NextRequest) {
  if (!sameOrigin(req)) return noStore({ ok: false, error: "ORIGIN" }, 403);
  const session = await channelSession();
  if (!session) return noStore({ ok: false }, 401);
  if (!pushPublicKey()) return noStore({ ok: false, error: "OFF" }, 409);
  const parsed = subSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success || !isAllowedPushEndpoint(parsed.data.endpoint)) {
    return noStore({ ok: false, error: "ENDPOINT" }, 400);
  }
  const { endpoint, keys } = parsed.data;
  const ua = (req.headers.get("user-agent") ?? "").slice(0, 300);
  await prisma.adminPushSubscription.upsert({
    where: { endpoint },
    create: { endpoint, adminId: session.sub, p256dh: keys?.p256dh ?? "", auth: keys?.auth ?? "", userAgent: ua },
    update: { adminId: session.sub, p256dh: keys?.p256dh ?? "", auth: keys?.auth ?? "", userAgent: ua, failCount: 0 },
  });
  const all = await prisma.adminPushSubscription.findMany({
    where: { adminId: session.sub },
    orderBy: { createdAt: "desc" },
    select: { id: true },
  });
  if (all.length > MAX_DEVICES) {
    await prisma.adminPushSubscription.deleteMany({ where: { id: { in: all.slice(MAX_DEVICES).map((r) => r.id) } } });
  }
  return noStore({ ok: true });
}

/** Stop notifications on this device. */
export async function DELETE(req: NextRequest) {
  if (!sameOrigin(req)) return noStore({ ok: false, error: "ORIGIN" }, 403);
  const session = await channelSession();
  if (!session) return noStore({ ok: false }, 401);
  const body = (await req.json().catch(() => null)) as { endpoint?: unknown } | null;
  const endpoint = typeof body?.endpoint === "string" ? body.endpoint : "";
  if (endpoint) {
    await prisma.adminPushSubscription.deleteMany({ where: { endpoint, adminId: session.sub } });
  }
  return noStore({ ok: true });
}
