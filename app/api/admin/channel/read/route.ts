import { NextResponse, type NextRequest } from "next/server";
import { markChannelRead } from "@/lib/staff/channel";
import { channelSession, sameOrigin } from "@/lib/staff/channel-http";

export const dynamic = "force-dynamic";

/** Read receipts: the channel reports the messages that were actually on screen. */
export async function POST(req: NextRequest) {
  if (!sameOrigin(req)) return NextResponse.json({ ok: false }, { status: 403 });
  const session = await channelSession();
  if (!session) return NextResponse.json({ ok: false }, { status: 401 });
  let ids: string[] = [];
  try {
    const body = (await req.json()) as { ids?: unknown };
    if (Array.isArray(body.ids)) ids = body.ids.filter((x): x is string => typeof x === "string" && x.length <= 40);
  } catch {
    /* empty */
  }
  const unread = await markChannelRead(session.sub, ids);
  return NextResponse.json({ ok: true, unread });
}
