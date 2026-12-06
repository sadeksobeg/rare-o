import { NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/auth/admin-session";
import {
  buildReturnsAuditCsv,
  listReturnsAuditLog,
} from "@/lib/returns/audit-list";
import { canReturns } from "@/lib/returns/permissions";
import { getAdminRole } from "@/lib/staff/roles";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  let session;
  try {
    session = await requireAdminSession();
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const role = await getAdminRole(session.sub);
  if (!canReturns(role, "export") || !canReturns(role, "audit_view")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const url = new URL(request.url);
  const action = url.searchParams.get("action")?.trim() || "returns.";
  const { rows } = await listReturnsAuditLog({
    actionContains: action,
    take: 2000,
  });
  const body = buildReturnsAuditCsv(rows);

  return new NextResponse(body, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="returns-audit.csv"',
      "Cache-Control": "no-store",
    },
  });
}
