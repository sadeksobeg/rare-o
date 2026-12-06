import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { consumeRateLimit } from "@/lib/auth/public-rate-limit";
import { recordAppError } from "@/lib/ops/error-log";

/**
 * A page that broke in a visitor's browser reports it here (from the error
 * screen), so support sees it in the console. Small, rate-limited, never echoed.
 */
export async function POST(req: Request) {
  const h = await headers();
  const ip = (h.get("x-forwarded-for")?.split(",")[0] ?? h.get("x-real-ip") ?? "local").trim();
  if (!consumeRateLimit({ scope: "client-error", identity: ip, max: 20, windowMs: 10 * 60 * 1000 }).allowed) {
    return new NextResponse(null, { status: 204 });
  }
  let body: { message?: unknown; digest?: unknown; path?: unknown; stack?: unknown };
  try {
    const raw = await req.text();
    if (raw.length > 8000) return new NextResponse(null, { status: 204 });
    body = JSON.parse(raw);
  } catch {
    return new NextResponse(null, { status: 204 });
  }
  const str = (v: unknown, n: number) => (typeof v === "string" ? v.slice(0, n) : "");
  const message = str(body.message, 500);
  if (!message) return new NextResponse(null, { status: 204 });
  await recordAppError({
    source: "client",
    message,
    digest: str(body.digest, 80),
    path: str(body.path, 300),
    detail: str(body.stack, 3000),
    userAgent: h.get("user-agent") ?? "",
  });
  return new NextResponse(null, { status: 204 });
}
