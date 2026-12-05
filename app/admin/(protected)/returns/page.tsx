import { ReturnsRequestsManager } from "@/components/admin/returns/requests-manager";
import { getRequestDictionary } from "@/lib/i18n/server";
import { listReturnRequests } from "@/lib/returns/admin-service";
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
  await loadReturnPolicyBundle();
  const rows = await listReturnRequests(status ? { status } : undefined);

  return (
    <ReturnsRequestsManager
      locale={locale}
      statusFilter={status}
      rows={rows.map((r) => ({
        id: r.id,
        reference: r.reference,
        status: r.status,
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
