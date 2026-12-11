import { NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/auth/admin-session";
import { prisma } from "@/lib/db/prisma";
import { auditFiltersFrom, auditWhere } from "@/lib/staff/audit-query";

export const dynamic = "force-dynamic";

function csvEscape(value: string): string {
  // A leading = + - @ would run as a formula in a spreadsheet.
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  if (/[",\n\r]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

/** ADM-03 — CSV export of the admin audit log, with the same filters as the page. */
export async function GET(request: Request) {
  try {
    await requireAdminSession();
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const url = new URL(request.url);
  const where = auditWhere(auditFiltersFrom(url.searchParams));

  const [rows, admins] = await Promise.all([
    prisma.adminAuditLog.findMany({ where, orderBy: { createdAt: "desc" }, take: 5000 }),
    prisma.adminUser.findMany({ select: { id: true, email: true } }),
  ]);
  const email = new Map(admins.map((a) => [a.id, a.email]));

  const header = ["createdAt", "adminId", "adminEmail", "action", "target", "ip", "meta"].join(",");
  const lines = rows.map((r) =>
    [r.createdAt.toISOString(), r.adminId ?? "", r.adminId ? email.get(r.adminId) ?? "" : "", r.action, r.target, r.ip, r.metaJson]
      .map((cell) => csvEscape(String(cell)))
      .join(",")
  );

  const body = ["﻿" + header, ...lines].join("\n");
  return new NextResponse(body, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="admin-audit.csv"',
      "Cache-Control": "no-store",
    },
  });
}
