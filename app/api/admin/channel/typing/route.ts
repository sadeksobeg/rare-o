import { NextResponse, type NextRequest } from "next/server";
import { clearTyping, setTyping } from "@/lib/staff/channel";
import { channelSession, sameOrigin } from "@/lib/staff/channel-http";

export const dynamic = "force-dynamic";

/** "Typing…" ping from the composer (at most every few seconds). `{ stop: true }` clears it. */
export async function POST(req: NextRequest) {
  if (!sameOrigin(req)) return NextResponse.json({ ok: false }, { status: 403 });
  const session = await channelSession();
  if (!session) return NextResponse.json({ ok: false }, { status: 401 });
  let stop = false;
  try {
    stop = ((await req.json()) as { stop?: unknown }).stop === true;
  } catch {
    /* empty body = typing */
  }
  if (stop) clearTyping(session.sub);
  else setTyping(session.sub);
  return NextResponse.json({ ok: true });
}
