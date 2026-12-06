import { NextResponse } from "next/server";

import { consumeRateLimit } from "@/lib/auth/public-rate-limit";
import { RETURN_BASELINE } from "@/lib/returns/baseline";
import { buildCustomerShippingPdf } from "@/lib/returns/customer-service";
import { returnTrackVerifySchema } from "@/lib/validation/schemas";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * POST JSON { returnReference, customerPhone } → application/pdf
 * Opaque verify + rate limit; no PII in error bodies.
 */
export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: "INVALID" }, { status: 400 });
  }

  const parsed = returnTrackVerifySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: "INVALID" }, { status: 400 });
  }

  const clientKey =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip")?.trim() ||
    "local";
  const rl = consumeRateLimit({
    scope: "return-shipping-pdf",
    identity: `${clientKey}|${parsed.data.customerPhone.replace(/\D/g, "").slice(-12)}`,
    max: RETURN_BASELINE.verifyMaxAttempts,
    windowMs: RETURN_BASELINE.verifyWindowMinutes * 60 * 1000,
  });
  if (!rl.allowed) {
    return NextResponse.json({ ok: false, error: "RATE_LIMIT" }, { status: 429 });
  }

  const result = await buildCustomerShippingPdf(parsed.data);
  if (!result.ok) {
    const status =
      result.error === "NOT_READY"
        ? 409
        : result.error === "ORDER_VERIFY_FAILED"
          ? 404
          : 400;
    return NextResponse.json({ ok: false, error: result.error }, { status });
  }

  return new NextResponse(new Uint8Array(result.bytes), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${result.filename}"`,
      "Cache-Control": "no-store",
    },
  });
}
