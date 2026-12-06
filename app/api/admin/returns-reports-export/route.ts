import { NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/auth/admin-session";
import { canReturns } from "@/lib/returns/permissions";
import {
  buildReportsCsv,
  loadReturnsReportsBundle,
} from "@/lib/returns/reports";
import { getRequestDictionary } from "@/lib/i18n/server";
import { getAdminRole } from "@/lib/staff/roles";

export const dynamic = "force-dynamic";

export async function GET() {
  let session;
  try {
    session = await requireAdminSession();
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const role = await getAdminRole(session.sub);
  if (!canReturns(role, "export")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { locale } = await getRequestDictionary();
  const bundle = await loadReturnsReportsBundle();
  const body = buildReportsCsv(bundle, locale === "ar");

  return new NextResponse(body, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="returns-reports.csv"',
      "Cache-Control": "no-store",
    },
  });
}
