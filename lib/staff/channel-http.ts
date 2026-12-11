import type { NextRequest } from "next/server";
import { getAdminSession, type AdminSession } from "@/lib/auth/admin-session";

/** Browser writes must come from this site (CSRF guard for JSON routes). */
export function sameOrigin(req: NextRequest): boolean {
  const origin = req.headers.get("origin");
  if (!origin) return req.method === "GET";
  try {
    const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

/** A signed-in admin whose password change is not pending, or null. */
export async function channelSession(): Promise<AdminSession | null> {
  const s = await getAdminSession();
  if (!s || s.mustChangePassword) return null;
  return s;
}
