import { AdminCreateReturnPanel } from "@/components/admin/returns/admin-create-return";
import { ReturnsRequestsManager } from "@/components/admin/returns/requests-manager";
import { getRequestDictionary } from "@/lib/i18n/server";
import {
  countReturnRequestsByStatus,
  getReturnsChartData,
  getReturnsOverviewKpis,
  listAdminAssignees,
  listReturnRequests,
  sortBySlaDue,
} from "@/lib/returns/admin-service";
import { loadReturnPolicyBundle } from "@/lib/returns/ensure";

export const dynamic = "force-dynamic";

export default async function AdminReturnsPage({
  searchParams,
}: {
  searchParams: Promise<{
    status?: string;
    claim?: string;
    assignee?: string;
    overdue?: string;
  }>;
}) {
  const { locale } = await getRequestDictionary();
  const sp = await searchParams;
  const status = (sp.status || "").trim();
  const claim = (sp.claim || "").trim();
  const assignee = (sp.assignee || "").trim();
  const overdue =
    sp.overdue === "1" || sp.overdue === "true" || sp.overdue === "yes";

  const [bundle, rows, counts, overview, charts, admins] = await Promise.all([
    loadReturnPolicyBundle(),
    listReturnRequests({
      status: overdue ? undefined : status || undefined,
      claimKind: claim || undefined,
      assignee: assignee || undefined,
      overdue: overdue || undefined,
    }),
    countReturnRequestsByStatus(),
    getReturnsOverviewKpis(),
    getReturnsChartData(30),
    listAdminAssignees(),
  ]);

  const sorted = sortBySlaDue(
    rows.map((r) => ({
      id: r.id,
      reference: r.reference,
      status: r.status,
      claimKind: r.claimKind,
      customerName: r.customerName,
      customerPhone: r.customerPhone,
      priceUsd: Number(r.priceUsd),
      windowDays: r.windowDays,
      createdAt: r.createdAt.toISOString(),
      assigneeAdminId: r.assigneeAdminId,
      assigneeName: r.assigneeName,
      orderReference: r.orderReference || r.retailRequest?.reference || "",
      retailRequestId: r.retailRequest?.id ?? null,
      product: r.product,
    })),
    overview.responseSlaDays
  );

  return (
    <div className="space-y-6">
      <AdminCreateReturnPanel locale={locale} />
      <ReturnsRequestsManager
        locale={locale}
        statusFilter={status}
        claimFilter={claim}
        assigneeFilter={assignee}
        overdueFilter={overdue}
        counts={counts}
        policyEnabled={bundle.enabled}
        overview={overview}
        byClaimKind={charts.byClaimKind}
        timeline={charts.timeline}
        admins={admins}
        rows={sorted}
      />
    </div>
  );
}
