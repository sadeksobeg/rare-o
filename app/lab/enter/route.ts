import { NextResponse, type NextRequest } from "next/server";
import { LAB_COOKIE, verifyLabToken } from "@/lib/coupons/lab";
import { getAdminRole } from "@/lib/staff/roles";

export const dynamic = "force-dynamic";

/**
 * Preview pass from support: /lab/enter?t=… sets the lab cookie and opens the
 * New Year page. A bad, expired or non-support pass gets the ordinary 404.
 */
export async function GET(req: NextRequest) {
  const token = req.nextUrl.searchParams.get("t");
  const pass = verifyLabToken(token);
  if (!pass || (await getAdminRole(pass.adminId)) !== "support") {
    return new NextResponse("Not Found", { status: 404, headers: { "cache-control": "no-store" } });
  }
  const res = NextResponse.redirect(new URL("/lab/newyear", req.url), { status: 303 });
  res.cookies.set(LAB_COOKIE, token!, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: new Date(pass.expiresAt),
  });
  res.headers.set("cache-control", "no-store");
  res.headers.set("x-robots-tag", "noindex, nofollow");
  return res;
}
