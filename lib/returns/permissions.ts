/**
 * Soft returns-admin permission helpers (Phase A).
 * Roles map to site AdminUser.role: owner | admin (manager) | support.
 * No destructive delete helpers — owner-only delete stays out of Phase A.
 */
import type { AdminRole } from "@/lib/staff/roles";

/** Soft default until Phase B exposes an owner-editable limit in config. */
export const DEFAULT_SUPPORT_REFUND_LIMIT_USD = 500;

export type ReturnsCapability =
  | "view"
  | "status"
  | "note"
  | "template_reply"
  | "decide"
  | "refund"
  | "delivery_override"
  | "edit_policy"
  | "export"
  | "audit_view"
  | "manage_permissions"
  | "assign"
  | "bulk";

const ALL_OPS: ReturnsCapability[] = [
  "view",
  "status",
  "note",
  "template_reply",
  "decide",
  "refund",
  "delivery_override",
  "edit_policy",
  "export",
  "audit_view",
  "assign",
  "bulk",
];

export function returnsCapabilities(role: AdminRole): ReadonlySet<ReturnsCapability> {
  if (role === "owner") {
    return new Set<ReturnsCapability>([...ALL_OPS, "manage_permissions"]);
  }
  if (role === "admin") {
    return new Set<ReturnsCapability>(ALL_OPS);
  }
  return new Set<ReturnsCapability>([
    "view",
    "status",
    "note",
    "template_reply",
    "decide",
    "refund",
    "delivery_override",
    "export",
    "audit_view",
    "assign",
    "bulk",
  ]);
}

export function canReturns(role: AdminRole, cap: ReturnsCapability): boolean {
  return returnsCapabilities(role).has(cap);
}

export function canEditReturnPolicy(role: AdminRole): boolean {
  return canReturns(role, "edit_policy");
}

export function canManageReturnsPermissions(role: AdminRole): boolean {
  return canReturns(role, "manage_permissions");
}

export function canDecideOrRefundAmount(
  role: AdminRole,
  amountUsd: number,
  supportLimitUsd = DEFAULT_SUPPORT_REFUND_LIMIT_USD
): boolean {
  if (!Number.isFinite(amountUsd) || amountUsd < 0) return false;
  if (role === "owner" || role === "admin") return true;
  if (role !== "support") return false;
  return amountUsd <= supportLimitUsd;
}

export function supportRefundLimitUsd(
  envValue = process.env.RETURNS_SUPPORT_REFUND_LIMIT_USD
): number {
  const n = Number(envValue);
  if (Number.isFinite(n) && n >= 0) return n;
  return DEFAULT_SUPPORT_REFUND_LIMIT_USD;
}
