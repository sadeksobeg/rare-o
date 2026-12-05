import { NextResponse } from "next/server";
import { clientCopyReviewTokenMatches } from "@/lib/client-copy/gate";
import {
  readClientCopySubmission,
  writeClientCopySubmission,
  type ClientCopySuggestion,
} from "@/lib/client-copy/storage";

export const dynamic = "force-dynamic";

const hits = new Map<string, { n: number; reset: number }>();

function rateOk(ip: string, limit = 20, windowMs = 60_000): boolean {
  const now = Date.now();
  const cur = hits.get(ip);
  if (!cur || now > cur.reset) {
    hits.set(ip, { n: 1, reset: now + windowMs });
    return true;
  }
  if (cur.n >= limit) return false;
  cur.n += 1;
  return true;
}

function clientIp(req: Request): string {
  return (
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip") ||
    "unknown"
  );
}

export async function GET(
  req: Request,
  ctx: { params: Promise<{ token: string }> }
) {
  const { token } = await ctx.params;
  if (!clientCopyReviewTokenMatches(token)) {
    return NextResponse.json({ ok: false }, { status: 404 });
  }
  if (!rateOk(clientIp(req), 60)) {
    return NextResponse.json({ ok: false, error: "rate" }, { status: 429 });
  }
  const saved = await readClientCopySubmission();
  return NextResponse.json({ ok: true, saved });
}

export async function POST(
  req: Request,
  ctx: { params: Promise<{ token: string }> }
) {
  const { token } = await ctx.params;
  if (!clientCopyReviewTokenMatches(token)) {
    return NextResponse.json({ ok: false }, { status: 404 });
  }
  if (!rateOk(clientIp(req), 12)) {
    return NextResponse.json({ ok: false, error: "rate" }, { status: 429 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: "json" }, { status: 400 });
  }
  if (!body || typeof body !== "object") {
    return NextResponse.json({ ok: false, error: "body" }, { status: 400 });
  }
  const raw = body as {
    contactName?: unknown;
    contactNote?: unknown;
    suggestions?: unknown;
  };

  const suggestionsIn = Array.isArray(raw.suggestions) ? raw.suggestions : [];
  const suggestions: ClientCopySuggestion[] = [];
  for (const item of suggestionsIn) {
    if (!item || typeof item !== "object") continue;
    const s = item as Record<string, unknown>;
    const key = typeof s.key === "string" ? s.key.trim() : "";
    if (!key) continue;
    const ar = typeof s.ar === "string" ? s.ar.trim() : "";
    const en = typeof s.en === "string" ? s.en.trim() : "";
    const note = typeof s.note === "string" ? s.note.trim() : "";
    if (!ar && !en && !note) continue;
    suggestions.push({
      key,
      ...(ar ? { ar } : {}),
      ...(en ? { en } : {}),
      ...(note ? { note } : {}),
    });
  }

  const saved = await writeClientCopySubmission({
    contactName:
      typeof raw.contactName === "string" ? raw.contactName.trim() : "",
    contactNote:
      typeof raw.contactNote === "string" ? raw.contactNote.trim() : "",
    suggestions,
  });

  return NextResponse.json({
    ok: true,
    updatedAt: saved.updatedAt,
    count: saved.suggestions.length,
  });
}
