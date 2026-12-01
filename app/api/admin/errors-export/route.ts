import { NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/auth/admin-session";
import { getAdminRole } from "@/lib/staff/roles";
import { prisma } from "@/lib/db/prisma";

export const dynamic = "force-dynamic";

function csvEscape(value: string): string {
  if (/[",\n\r]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

/** CSV export of AppErrorLog for the support console (support role). */
export async function GET() {
  let session;
  try {
    session = await requireAdminSession();
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if ((await getAdminRole(session.sub)) !== "support") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const rows = await prisma.appErrorLog.findMany({
    orderBy: { lastAt: "desc" },
    take: 2000,
  });

  const header = [
    "id",
    "source",
    "message",
    "path",
    "count",
    "firstAt",
    "lastAt",
    "resolvedAt",
    "digest",
    "detail",
  ].join(",");
  const lines = rows.map((r) =>
    [
      r.id,
      r.source,
      r.message,
      r.path,
      r.count,
      r.firstAt.toISOString(),
      r.lastAt.toISOString(),
      r.resolvedAt?.toISOString() ?? "",
      r.digest,
      r.detail,
    ]
      .map((cell) => csvEscape(String(cell ?? "")))
      .join(",")
  );

  const body = [header, ...lines].join("\n");
  return new NextResponse(body, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="app-errors.csv"',
      "Cache-Control": "no-store",
    },
  });
}
