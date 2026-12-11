import { headers } from "next/headers";
import { prisma } from "@/lib/db/prisma";

export type AdminAuditAction =
  | "admin.login"
  | "admin.login.recovery_code"
  | "admin.totp.enabled"
  | "product.publish"
  | "trader.create";

async function clientIp(): Promise<string> {
  const h = await headers();
  const forwarded = h.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]?.trim() ?? "";
  return h.get("x-real-ip") ?? "";
}

function formatTarget(input: {
  target?: string | null;
  targetType?: string | null;
  targetId?: string | null;
}): string {
  if (input.target?.trim()) return input.target.trim();
  if (input.targetType && input.targetId) {
    return `${input.targetType}:${input.targetId}`;
  }
  return "";
}

/** Input fields that may hold a target record's id, most specific first. */
const TARGET_KEYS: [string, string][] = [
  ["requestId", "request"],
  ["retailRequestId", "retail"],
  ["wholesaleRequestId", "wholesale"],
  ["dealId", "deal"],
  ["brokerageId", "brokerage"],
  ["caseId", "brokerage"],
  ["productId", "product"],
  ["imageId", "image"],
  ["categoryId", "category"],
  ["bandId", "promo"],
  ["conversationId", "conversation"],
  ["messageId", "message"],
  ["traderId", "trader"],
  ["customerId", "customer"],
  ["offerId", "offer"],
  ["id", "record"],
];
/** Never copied into the log, whatever the action. */
const SECRET_KEY = /pass|secret|token|totp|code|otp|key/i;
const MAX_VALUE = 200;

function summarizeValue(v: unknown, depth = 0): unknown {
  if (v == null) return v;
  if (typeof v === "string") return v.length > MAX_VALUE ? `${v.slice(0, MAX_VALUE)}…` : v;
  if (typeof v === "number" || typeof v === "boolean") return v;
  if (v instanceof Date) return v.toISOString();
  if (typeof File !== "undefined" && v instanceof File) return { file: v.name, bytes: v.size, type: v.type };
  if (Array.isArray(v)) return depth > 1 ? `[${v.length}]` : v.slice(0, 20).map((x) => summarizeValue(x, depth + 1));
  if (typeof v === "object") {
    if (depth > 1) return "{…}";
    const out: Record<string, unknown> = {};
    for (const [k, x] of Object.entries(v as Record<string, unknown>).slice(0, 30)) {
      out[k] = SECRET_KEY.test(k) ? "[hidden]" : summarizeValue(x, depth + 1);
    }
    return out;
  }
  return String(v).slice(0, MAX_VALUE);
}

/** Turns an action's input (FormData, object or id) into safe audit fields. */
function summarizeInput(input: unknown): { meta: Record<string, unknown>; targetType?: string; targetId?: string } {
  let fields: Record<string, unknown> = {};
  if (typeof FormData !== "undefined" && input instanceof FormData) {
    for (const [k, v] of input.entries()) {
      if (k.startsWith("$ACTION")) continue;
      fields[k] = k in fields ? ([] as unknown[]).concat(fields[k], v) : v;
    }
  } else if (typeof input === "string") {
    fields = { id: input };
  } else if (input && typeof input === "object") {
    fields = input as Record<string, unknown>;
  }
  const meta: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(fields).slice(0, 40)) {
    meta[k] = SECRET_KEY.test(k) ? "[hidden]" : summarizeValue(v);
  }
  for (const [key, type] of TARGET_KEYS) {
    const v = fields[key];
    if (typeof v === "string" && v.trim()) return { meta, targetType: type, targetId: v.trim().slice(0, 64) };
  }
  return { meta };
}

/**
 * One-line audit for an admin server action that succeeded: who (from the
 * session cookie), which action, its target and a trimmed copy of the input.
 * Never throws and never blocks the action.
 */
export async function auditAdmin(action: string, input?: unknown, extra?: Record<string, unknown>): Promise<void> {
  try {
    const { getAdminSessionChrome } = await import("@/lib/auth/admin-session");
    const session = await getAdminSessionChrome();
    const { meta, targetType, targetId } = summarizeInput(input);
    await writeAdminAudit({
      adminId: session?.sub ?? null,
      action,
      targetType,
      targetId,
      meta: extra ? { ...meta, ...extra } : meta,
    });
  } catch (e) {
    console.error("admin_audit_log_failed", e);
  }
}

export async function writeAdminAudit(input: {
  adminId?: string | null;
  action: AdminAuditAction | string;
  target?: string | null;
  targetType?: string | null;
  targetId?: string | null;
  meta?: Record<string, unknown> | null;
}): Promise<void> {
  try {
    await prisma.adminAuditLog.create({
      data: {
        adminId: input.adminId ?? null,
        action: input.action,
        target: formatTarget(input),
        metaJson: JSON.stringify(input.meta ?? {}),
        ip: await clientIp(),
      },
    });
  } catch (e) {
    console.error("admin_audit_log_failed", e);
  }
}
