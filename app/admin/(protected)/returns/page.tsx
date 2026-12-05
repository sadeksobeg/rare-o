import { ReturnsRequestsManager } from "@/components/admin/returns/requests-manager";
import { getRequestDictionary } from "@/lib/i18n/server";
import {
  countReturnRequestsByStatus,
  listReturnRequests,
} from "@/lib/returns/admin-service";
import { loadReturnPolicyBundle } from "@/lib/returns/ensure";

export const dynamic = "force-dynamic";

export default async function AdminReturnsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const { locale } = await getRequestDictionary();
  const sp = await searchParams;
  const status = (sp.status || "").trim();
  const [bundle, rows, counts] = await Promise.all([
    loadReturnPolicyBundle(),
    listReturnRequests(status ? { status } : undefined),
    countReturnRequestsByStatus(),
  ]);

  return (
    <ReturnsRequestsManager
      locale={locale}
      statusFilter={status}
      counts={counts}
      policyEnabled={bundle.enabled}
      rows={rows.map((r) => ({
        id: r.id,
        reference: r.reference,
        status: r.status,
        claimKind: r.claimKind,
        customerName: r.customerName,
        customerPhone: r.customerPhone,
        priceUsd: Number(r.priceUsd),
        windowDays: r.windowDays,
        createdAt: r.createdAt.toISOString(),
        product: r.product,
      }))}
    />
  );
}
