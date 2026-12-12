import { ShipmentsManager } from "@/components/admin/shipping/shipments-manager";
import { brokerageStatusLabel } from "@/components/brokerage/labels";
import { formatDate } from "@/lib/i18n/format";
import { getRequestDictionary } from "@/lib/i18n/server";
import {
  countAdminShipments,
  listAdminShipments,
  listShippableRequests,
} from "@/lib/shipping/shipments";
import { SHIPMENT_STATUS_AR } from "@/lib/shipping/shipments-shared";

export const dynamic = "force-dynamic";

export default async function AdminShipmentsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; q?: string }>;
}) {
  const { status, q } = await searchParams;
  const filter = status === "EXCEPTIONS" || (status && status in SHIPMENT_STATUS_AR) ? status! : "ALL";
  const query = (q ?? "").trim().slice(0, 80);
  const { locale, dict } = await getRequestDictionary();
  const [rows, counts, requests] = await Promise.all([
    listAdminShipments(filter, query),
    countAdminShipments(query),
    listShippableRequests(),
  ]);
  const labelled = requests.map((r) => ({
    ...r,
    statusLabel:
      r.parentKind === "wholesale"
        ? (dict.trader.wholesaleStatus as Record<string, string>)[r.statusLabel] ?? r.statusLabel
        : brokerageStatusLabel(r.statusLabel, locale),
  }));
  const when = (iso: string) =>
    formatDate(iso, locale, { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
  const views = rows.map((r) => ({
    ...r,
    createdAtLabel: when(r.createdAt),
    events: r.events.map((e) => ({ ...e, atLabel: when(e.at) })),
  }));
  return (
    <ShipmentsManager
      rows={views}
      counts={counts}
      requests={labelled}
      locale={locale}
      filter={filter}
      query={query}
    />
  );
}
