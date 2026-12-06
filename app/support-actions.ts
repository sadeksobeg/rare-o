"use server";

import { revalidatePath } from "next/cache";
import { requireAdminSession } from "@/lib/auth/admin-session";
import { writeAdminAudit } from "@/lib/auth/admin-audit";
import { clearLoginFailures } from "@/lib/auth/rate-limit";
import { prisma } from "@/lib/db/prisma";
import { getAdminRole } from "@/lib/staff/roles";

/** Every console tool is for the support role only, and leaves an audit row. */
async function requireSupport() {
  const session = await requireAdminSession();
  if ((await getAdminRole(session.sub)) !== "support") throw new Error("FORBIDDEN");
  return session;
}

/** An error is marked fixed; it reopens by itself if it happens again. */
export async function resolveAppErrorAction(formData: FormData): Promise<void> {
  const s = await requireSupport();
  const id = String(formData.get("id") || "");
  const all = formData.get("all") === "1";
  const note = String(formData.get("note") || "")
    .trim()
    .slice(0, 500);
  const now = new Date();
  if (all) {
    await prisma.appErrorLog.updateMany({ where: { resolvedAt: null }, data: { resolvedAt: now } });
  } else if (id) {
    const row = await prisma.appErrorLog.findUnique({ where: { id }, select: { detail: true } });
    if (row) {
      const detail = note
        ? `${row.detail}\n\n[resolved] ${note}`.slice(0, 4000)
        : row.detail;
      await prisma.appErrorLog.update({ where: { id }, data: { resolvedAt: now, detail } });
    }
  }
  await writeAdminAudit({
    adminId: s.sub,
    action: "support.error.resolve",
    targetType: "AppErrorLog",
    targetId: all ? "all" : id,
    meta: note ? { note, all: all || undefined } : { all: all || undefined },
  });
  revalidatePath("/admin/support");
}

/** Rebuilds every cached page on its next visit (after a data fix, or when a page shows something stale). */
export async function refreshSiteCacheAction(): Promise<void> {
  const s = await requireSupport();
  revalidatePath("/", "layout");
  await writeAdminAudit({ adminId: s.sub, action: "support.cache.refresh" });
}

/** Lifts a sign-in lock (too many wrong passwords) before it runs out. */
export async function unlockLoginAction(formData: FormData): Promise<void> {
  const s = await requireSupport();
  const scope = String(formData.get("scope") || "");
  const identity = String(formData.get("identity") || "");
  if (!scope || !identity) return;
  clearLoginFailures(scope, identity);
  await writeAdminAudit({ adminId: s.sub, action: "support.login.unlock", targetType: scope, targetId: identity });
  revalidatePath("/admin/support");
}

/** Signs one admin account out on every device (their next request asks to sign in again). */
export async function signOutEverywhereAction(formData: FormData): Promise<void> {
  const s = await requireSupport();
  const id = String(formData.get("id") || "");
  if (!id || id === s.sub) return;
  await prisma.adminUser.update({ where: { id }, data: { passwordChangedAt: new Date() } });
  await writeAdminAudit({ adminId: s.sub, action: "support.sessions.revoke", targetType: "AdminUser", targetId: id });
  revalidatePath("/admin/support");
}

/** Lifts every sign-in lock at once (after a wave of wrong passwords). */
export async function unlockAllLoginsAction(): Promise<void> {
  const s = await requireSupport();
  const { listLoginLocks } = await import("@/lib/auth/rate-limit");
  const locks = listLoginLocks();
  for (const l of locks) clearLoginFailures(l.scope, l.identity);
  await writeAdminAudit({ adminId: s.sub, action: "support.login.unlock_all", meta: { count: locks.length } });
  revalidatePath("/admin/support");
}

/** Signs every other admin account out on all devices (a leaked password, a lost laptop). */
export async function signOutOthersAction(): Promise<void> {
  const s = await requireSupport();
  const res = await prisma.adminUser.updateMany({ where: { id: { not: s.sub } }, data: { passwordChangedAt: new Date() } });
  await writeAdminAudit({ adminId: s.sub, action: "support.sessions.revoke_all", meta: { count: res.count } });
  revalidatePath("/admin/support");
}
