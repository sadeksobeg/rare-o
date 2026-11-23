import { headers } from "next/headers";
import { prisma } from "@/lib/db/prisma";

/** Seen within this window = online (heartbeat runs every 45 s while a tab is visible). */
export const ONLINE_WINDOW_MS = 2 * 60_000;
/** Back after this much silence = a new "online" event (and an alert for support). */
export const IDLE_GAP_MS = 5 * 60_000;
/** Skip DB writes for heartbeats closer together than this. */
const MIN_WRITE_GAP_MS = 20_000;

export type PresenceKind = "login" | "online";

export function isOnline(lastSeenAt: Date | null | undefined, now = new Date()): boolean {
  return !!lastSeenAt && now.getTime() - lastSeenAt.getTime() <= ONLINE_WINDOW_MS;
}

async function requestMeta(): Promise<{ ip: string; ua: string }> {
  const h = await headers();
  const fwd = h.get("x-forwarded-for");
  const ip = (fwd ? fwd.split(",")[0]?.trim() : h.get("x-real-ip")) ?? "";
  return { ip: ip.slice(0, 64), ua: (h.get("user-agent") ?? "").slice(0, 300) };
}

function cleanPath(path: string): string {
  // Only admin paths are recorded, without query strings.
  const p = (path || "").split("?")[0]!.slice(0, 200);
  return p.startsWith("/admin") ? p : "";
}

/** Called by the admin shell heartbeat. Returns true when this marks a return from idle. */
export async function recordHeartbeat(adminId: string, path: string): Promise<boolean> {
  const now = new Date();
  const row = await prisma.adminUser.findUnique({
    where: { id: adminId },
    select: { lastSeenAt: true, lastSeenPath: true },
  });
  if (!row) return false;
  const p = cleanPath(path);
  const gap = row.lastSeenAt ? now.getTime() - row.lastSeenAt.getTime() : Infinity;
  if (gap < MIN_WRITE_GAP_MS && p === row.lastSeenPath) return false;

  const { ip, ua } = await requestMeta();
  const cameOnline = gap > IDLE_GAP_MS;
  await prisma.$transaction([
    prisma.adminUser.update({
      where: { id: adminId },
      data: { lastSeenAt: now, lastSeenPath: p, lastSeenIp: ip, lastUserAgent: ua },
    }),
    ...(cameOnline
      ? [prisma.adminPresenceEvent.create({ data: { adminId, kind: "online", path: p, ip, userAgent: ua } })]
      : []),
  ]);
  return cameOnline;
}

/** Called right after a successful admin sign-in. */
export async function recordAdminLogin(adminId: string): Promise<void> {
  try {
    const now = new Date();
    const { ip, ua } = await requestMeta();
    await prisma.$transaction([
      prisma.adminUser.update({
        where: { id: adminId },
        data: { lastLoginAt: now, lastSeenAt: now, lastSeenIp: ip, lastUserAgent: ua, lastSeenPath: "/admin" },
      }),
      prisma.adminPresenceEvent.create({ data: { adminId, kind: "login", path: "/admin", ip, userAgent: ua } }),
    ]);
  } catch (e) {
    console.error("admin_presence_login_failed", e);
  }
}

/** Short, human device label from a user-agent string (no fingerprinting). */
export function deviceLabel(ua: string): string {
  if (!ua) return "—";
  const os = /iPhone|iPad/.test(ua)
    ? "iOS"
    : /Android/.test(ua)
      ? "Android"
      : /Windows/.test(ua)
        ? "Windows"
        : /Mac OS X/.test(ua)
          ? "macOS"
          : /Linux/.test(ua)
            ? "Linux"
            : "";
  const br = /Edg\//.test(ua)
    ? "Edge"
    : /Chrome\//.test(ua)
      ? "Chrome"
      : /Firefox\//.test(ua)
        ? "Firefox"
        : /Safari\//.test(ua)
          ? "Safari"
          : "";
  return [br, os].filter(Boolean).join(" · ") || "—";
}
