"use server";

import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { ActionResult } from "@/app/actions";
import { writeAdminAudit } from "@/lib/auth/admin-audit";
import { handleAdminSessionError, hashPassword } from "@/lib/auth/admin-session";
import { decryptTotpSecret, verifyTotp } from "@/lib/auth/totp";
import { prisma } from "@/lib/db/prisma";
import { requireSupportSession } from "@/lib/staff/roles";

/**
 * Support-only account recovery and lockout, done from /admin/team instead of
 * SSH scripts. Every action here:
 *  - never targets the caller's own account,
 *  - asks for the target's email typed out and a written reason,
 *  - asks for the caller's own 2FA code when the caller has 2FA on,
 *  - writes one audit row with the reason.
 * Error values are copy keys in lib/staff/account-copy.ts → errors.*.
 */

type ErrKey =
  | "forbidden"
  | "invalid"
  | "self"
  | "confirm"
  | "reason"
  | "totp"
  | "lastOwner"
  | "lastSupport"
  | "notFound"
  | "already"
  | "failed";
const fail = (error: ErrKey): ActionResult => ({ ok: false, error });

function tempPassword(length = 16): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";
  const bytes = randomBytes(length);
  let out = "";
  for (let i = 0; i < length; i++) out += alphabet[bytes[i]! % alphabet.length]!;
  return out;
}

const baseSchema = z.object({
  adminId: z.string().min(1).max(64),
  confirmEmail: z.string().trim().toLowerCase().max(160),
  reason: z.string().trim().max(300),
  totp: z.string().trim().max(16).optional(),
});

type Gate =
  | { error: ActionResult }
  | {
      actorId: string;
      reason: string;
      target: { id: string; email: string; name: string; role: string; disabledAt: Date | null; totpEnabledAt: Date | null };
    };

/** Shared checks before any account action. */
async function gate(formData: FormData): Promise<Gate> {
  let actorId: string;
  try {
    actorId = (await requireSupportSession()).sub;
  } catch (e) {
    if (e instanceof Error && e.message === "FORBIDDEN_SUPPORT_ONLY") return { error: fail("forbidden") };
    return { error: await handleAdminSessionError(e, "forbidden") };
  }
  const parsed = baseSchema.safeParse({
    adminId: formData.get("adminId"),
    confirmEmail: formData.get("confirmEmail") ?? "",
    reason: formData.get("reason") ?? "",
    totp: formData.get("totp") || undefined,
  });
  if (!parsed.success) return { error: fail("invalid") };
  const { adminId, confirmEmail, reason, totp } = parsed.data;
  if (adminId === actorId) return { error: fail("self") };
  if (reason.length < 3) return { error: fail("reason") };

  const [target, actor] = await Promise.all([
    prisma.adminUser.findUnique({
      where: { id: adminId },
      select: { id: true, email: true, name: true, role: true, disabledAt: true, totpEnabledAt: true },
    }),
    prisma.adminUser.findUnique({
      where: { id: actorId },
      select: { totpEnabledAt: true, totpSecretEnc: true },
    }),
  ]);
  if (!target) return { error: fail("notFound") };
  if (confirmEmail !== target.email.toLowerCase()) return { error: fail("confirm") };

  if (actor?.totpEnabledAt && actor.totpSecretEnc) {
    let ok = false;
    try {
      ok = !!totp && verifyTotp(decryptTotpSecret(actor.totpSecretEnc), totp);
    } catch {
      ok = false;
    }
    if (!ok) return { error: fail("totp") };
  }
  return { actorId, reason, target };
}

/** Stops an account: no sign-in, every session rejected. Nothing is deleted. */
export async function disableAdminAccountAction(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const g = await gate(formData);
  if ("error" in g) return g.error;
  const { actorId, reason, target } = g;
  if (target.disabledAt) return fail("already");
  // The last active owner and the last active support always stay.
  if (target.role === "owner" || target.role === "support") {
    const left = await prisma.adminUser.count({ where: { role: target.role, disabledAt: null } });
    if (left <= 1) return fail(target.role === "owner" ? "lastOwner" : "lastSupport");
  }
  try {
    const now = new Date();
    await prisma.adminUser.update({
      where: { id: target.id },
      data: { disabledAt: now, disabledReason: reason, disabledById: actorId, passwordChangedAt: now },
    });
    await writeAdminAudit({
      adminId: actorId,
      action: "staff.disable",
      targetType: "admin",
      targetId: target.id,
      meta: { email: target.email, role: target.role, reason },
    });
  } catch {
    return fail("failed");
  }
  revalidatePath("/admin/team");
  revalidatePath("/admin/support");
  return { ok: true };
}

/** Lets a disabled account sign in again. It must set a new password first. */
export async function enableAdminAccountAction(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const g = await gate(formData);
  if ("error" in g) return g.error;
  const { actorId, reason, target } = g;
  if (!target.disabledAt) return fail("already");
  const password = tempPassword();
  try {
    await prisma.adminUser.update({
      where: { id: target.id },
      data: {
        disabledAt: null,
        disabledReason: "",
        disabledById: null,
        passwordHash: await hashPassword(password),
        mustChangePassword: true,
        passwordChangedAt: new Date(),
      },
    });
    await writeAdminAudit({
      adminId: actorId,
      action: "staff.enable",
      targetType: "admin",
      targetId: target.id,
      meta: { email: target.email, reason },
    });
  } catch {
    return fail("failed");
  }
  revalidatePath("/admin/team");
  return { ok: true, data: { tempPassword: password, email: target.email } };
}

/** A one-time password, shown once; the owner must change it at sign-in. Signs out every device. */
export async function resetAdminPasswordAction(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const g = await gate(formData);
  if ("error" in g) return g.error;
  const { actorId, reason, target } = g;
  if (target.disabledAt) return fail("invalid");
  const password = tempPassword();
  try {
    await prisma.adminUser.update({
      where: { id: target.id },
      data: {
        passwordHash: await hashPassword(password),
        mustChangePassword: true,
        passwordChangedAt: new Date(),
      },
    });
    await writeAdminAudit({
      adminId: actorId,
      action: "staff.password_reset",
      targetType: "admin",
      targetId: target.id,
      meta: { email: target.email, reason },
    });
  } catch {
    return fail("failed");
  }
  const { clearLoginFailures } = await import("@/lib/auth/rate-limit");
  clearLoginFailures("admin", target.email.toLowerCase());
  revalidatePath("/admin/team");
  return { ok: true, data: { tempPassword: password, email: target.email } };
}

/** Clears a lost authenticator. The account signs out everywhere and should turn 2FA on again. */
export async function resetAdminTotpAction(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const g = await gate(formData);
  if ("error" in g) return g.error;
  const { actorId, reason, target } = g;
  if (!target.totpEnabledAt) return fail("already");
  try {
    await prisma.adminUser.update({
      where: { id: target.id },
      data: { totpSecretEnc: null, totpRecoveryHashes: "[]", totpEnabledAt: null, passwordChangedAt: new Date() },
    });
    await writeAdminAudit({
      adminId: actorId,
      action: "staff.totp_reset",
      targetType: "admin",
      targetId: target.id,
      meta: { email: target.email, reason },
    });
  } catch {
    return fail("failed");
  }
  revalidatePath("/admin/team");
  return { ok: true };
}
