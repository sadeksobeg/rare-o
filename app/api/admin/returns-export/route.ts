import { NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/auth/admin-session";
import { buildReturnsCsv, listReturnRequests } from "@/lib/returns/admin-service";
import { canReturns } from "@/lib/returns/permissions";
import { getRequestDictionary } from "@/lib/i18n/server";
import { getAdminRole } from "@/lib/staff/roles";

export const dynamic = "force-dynamic";

/** Deepened board CSV export. Support exports hide customer columns by default. */
export async function GET(request: Request) {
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

  const url = new URL(request.url);
  const status = url.searchParams.get("status")?.trim() || undefined;
  const claim = url.searchParams.get("claim")?.trim() || undefined;
  const assignee = url.searchParams.get("assignee")?.trim() || undefined;
  const overdueParam = url.searchParams.get("overdue");
  const overdue =
    overdueParam === "1" ||
    overdueParam === "true" ||
    overdueParam === "yes";
  const hideCustomerParam = url.searchParams.get("hideCustomer");
  const hideCustomer =
    hideCustomerParam === "1" ||
    hideCustomerParam === "true" ||
    (hideCustomerParam == null && role === "support");

  const { locale } = await getRequestDictionary();
  const ar = locale === "ar";
  const rows = await listReturnRequests({
    status: overdue ? undefined : status,
    claimKind: claim,
    assignee,
    overdue: overdue || undefined,
  });

  const body = buildReturnsCsv(
    rows.map((r) => ({
      reference: r.reference,
      status: r.status,
      claimKind: r.claimKind,
      customerName: r.customerName,
      customerPhone: r.customerPhone,
      priceUsd: Number(r.priceUsd),
      paidUsd: Number(r.paidUsd ?? r.priceUsd),
      orderReference: r.orderReference || "",
      windowDays: r.windowDays,
      deliveryStatus: r.deliveryStatus,
      refundAmount: r.refundAmount != null ? Number(r.refundAmount) : null,
      refundedAt: r.refundedAt?.toISOString() ?? null,
      assigneeName: r.assigneeName || "",
      createdAt: r.createdAt.toISOString(),
      updatedAt: r.updatedAt.toISOString(),
      productName: ar ? r.product.nameAr : r.product.nameEn,
    })),
    { hideCustomer }
  );

  return new NextResponse(body, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="returns-export.csv"',
      "Cache-Control": "no-store",
    },
  });
}
