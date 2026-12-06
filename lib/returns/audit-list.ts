/**
 * Phase D — list returns-related AdminAuditLog rows with parsed before/after.
 */
import { prisma } from "@/lib/db/prisma";
import type { AuditFieldChange } from "@/lib/returns/audit-diff";

export type ReturnsAuditRow = {
  id: string;
  createdAt: string;
  adminId: string | null;
  adminName: string;
  action: string;
  target: string;
  ip: string;
  before: Record<string, unknown> | null;
  after: Record<string, unknown> | null;
  changes: AuditFieldChange[];
};

function parseMeta(metaJson: string): {
  before: Record<string, unknown> | null;
  after: Record<string, unknown> | null;
  changes: AuditFieldChange[];
} {
  try {
    const parsed = JSON.parse(metaJson || "{}") as Record<string, unknown>;
    const before =
      parsed.before && typeof parsed.before === "object"
        ? (parsed.before as Record<string, unknown>)
        : null;
    const after =
      parsed.after && typeof parsed.after === "object"
        ? (parsed.after as Record<string, unknown>)
        : null;
    const changes = Array.isArray(parsed.changes)
      ? (parsed.changes as AuditFieldChange[])
      : [];
    return { before, after, changes };
  } catch {
    return { before: null, after: null, changes: [] };
  }
}

export async function listReturnsAuditLog(input?: {
  actionContains?: string;
  take?: number;
}): Promise<{ rows: ReturnsAuditRow[]; total: number }> {
  const take = Math.min(Math.max(input?.take ?? 80, 1), 500);
  const actionFilter = (input?.actionContains || "returns.").trim() || "returns.";
  const where = {
    action: { contains: actionFilter },
  };

  const [raw, total] = await Promise.all([
    prisma.adminAuditLog.findMany({
      where,
      orderBy: { createdAt: "desc" },
      take,
    }),
    prisma.adminAuditLog.count({ where }),
  ]);

  const adminIds = [
    ...new Set(raw.map((r) => r.adminId).filter(Boolean) as string[]),
  ];
  const admins = adminIds.length
    ? await prisma.adminUser.findMany({
        where: { id: { in: adminIds } },
        select: { id: true, name: true, email: true },
      })
    : [];
  const adminMap = new Map(
    admins.map((a) => [a.id, a.name || a.email || a.id] as const)
  );

  const rows: ReturnsAuditRow[] = raw.map((r) => {
    const meta = parseMeta(r.metaJson);
    return {
      id: r.id,
      createdAt: r.createdAt.toISOString(),
      adminId: r.adminId,
      adminName: r.adminId ? adminMap.get(r.adminId) || r.adminId : "—",
      action: r.action,
      target: r.target,
      ip: r.ip,
      before: meta.before,
      after: meta.after,
      changes: meta.changes,
    };
  });

  return { rows, total };
}

export function buildReturnsAuditCsv(rows: ReturnsAuditRow[]): string {
  const escape = (v: string) => {
    if (/[",\n]/.test(v)) return `"${v.replace(/"/g, '""')}"`;
    return v;
  };
  const header = [
    "createdAt",
    "adminName",
    "action",
    "target",
    "changes",
    "before",
    "after",
    "ip",
  ];
  const lines = [header.join(",")];
  for (const r of rows) {
    lines.push(
      [
        r.createdAt,
        r.adminName,
        r.action,
        r.target,
        r.changes.map((c) => `${c.field}:${c.from}→${c.to}`).join("|"),
        JSON.stringify(r.before ?? {}),
        JSON.stringify(r.after ?? {}),
        r.ip,
      ]
        .map((c) => escape(String(c)))
        .join(",")
    );
  }
  return lines.join("\n");
}
