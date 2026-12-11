import { cache } from "react";
import { prisma } from "@/lib/db/prisma";
import { requireAdminSession, type AdminSession } from "@/lib/auth/admin-session";

export const ADMIN_ROLES = ["owner", "admin", "support"] as const;
export type AdminRole = (typeof ADMIN_ROLES)[number];

export function isAdminRole(v: unknown): v is AdminRole {
  return typeof v === "string" && (ADMIN_ROLES as readonly string[]).includes(v);
}

/** Role always comes from the database, never from the JWT. */
export const getAdminRole = cache(async (adminId: string): Promise<AdminRole> => {
  const row = await prisma.adminUser.findUnique({
    where: { id: adminId },
    select: { role: true },
  });
  return isAdminRole(row?.role) ? row.role : "admin";
});

/**
 * WhatsApp is read-only for support (the developer company): it may read the
 * inbox, its health and reconnect the socket, but never message the client's
 * customers, change a conversation, mark it read, or touch pairing / the kill
 * switch. Server actions call this right after the session check.
 */
export const SUPPORT_READ_ONLY = "SUPPORT_READ_ONLY";
export async function isSupportViewer(adminId: string): Promise<boolean> {
  return (await getAdminRole(adminId)) === "support";
}

/**
 * Developer-company gate: accounts, roles, the support plan, the support
 * console, and private atelier presentations. The client (owner/admin) keeps
 * every operational admin page but cannot create or change accounts, nor edit
 * atelier presentation content.
 */
export async function requireSupportSession(): Promise<AdminSession> {
  const session = await requireAdminSession();
  if ((await getAdminRole(session.sub)) !== "support") {
    throw new Error("FORBIDDEN_SUPPORT_ONLY");
  }
  return session;
}
