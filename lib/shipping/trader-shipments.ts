import { prisma } from "@/lib/db/prisma";

export type TraderShipmentRow = {
  id: string;
  status: string;
  methodLabel: string;
  destCountry: string;
  destCity: string;
  trackingNumber: string | null;
  carrierLabel: string;
  /** null for deals: the deal price is the goods price, not a shipping charge. */
  priceCharged: number | null;
  currency: string;
  /** Public tracking page token; deals have none (followed inside the deal). */
  publicToken: string | null;
  createdAt: string;
  parent: "wholesale" | "brokerage" | "deal" | "unknown";
  parentId: string | null;
  /** Deals only: what was shipped, for the card heading. */
  title?: string;
  reference?: string;
  /** Deals only: the trader confirmed the deal complete. */
  completed?: boolean;
};

/**
 * Own shipments only. Wholesale and brokerage shipments come from the Shipment table
 * (ownership via the parent request); deals record shipping on the deal itself
 * (shippedAt / carrier / trackingReference), so shipped deals of this trader are added.
 */
export async function listTraderShipments(
  traderId: string,
): Promise<TraderShipmentRow[]> {
  const [rows, deals] = await Promise.all([
    prisma.shipment.findMany({
      where: {
        OR: [
          { wholesaleRequest: { traderId } },
          { brokerageRequest: { traderId } },
        ],
      },
      orderBy: { createdAt: "desc" },
      take: 100,
      select: {
        id: true,
        status: true,
        methodLabel: true,
        destCountry: true,
        destCity: true,
        trackingNumber: true,
        carrierLabel: true,
        priceCharged: true,
        currency: true,
        publicToken: true,
        createdAt: true,
        wholesaleRequestId: true,
        brokerageRequestId: true,
      },
    }),
    prisma.dealProposal.findMany({
      where: { traderId, shippedAt: { not: null } },
      orderBy: { shippedAt: "desc" },
      take: 100,
      select: {
        id: true,
        reference: true,
        title: true,
        destinationCountry: true,
        carrier: true,
        trackingReference: true,
        shippedAt: true,
        completedAt: true,
        currency: true,
      },
    }),
  ]);

  const shipmentRows: TraderShipmentRow[] = rows.map((r) => ({
    id: r.id,
    status: r.status,
    methodLabel: r.methodLabel,
    destCountry: r.destCountry,
    destCity: r.destCity,
    trackingNumber: r.trackingNumber,
    carrierLabel: r.carrierLabel,
    priceCharged: Number(r.priceCharged),
    currency: r.currency,
    publicToken: r.publicToken,
    createdAt: r.createdAt.toISOString(),
    parent: r.wholesaleRequestId
      ? "wholesale"
      : r.brokerageRequestId
        ? "brokerage"
        : "unknown",
    parentId: r.wholesaleRequestId || r.brokerageRequestId || null,
  }));

  const dealRows: TraderShipmentRow[] = deals.map((d) => ({
    id: `deal:${d.id}`,
    status: d.completedAt ? "DELIVERED" : "HANDED_OVER",
    methodLabel: "",
    destCountry: d.destinationCountry ?? "",
    destCity: "",
    trackingNumber: d.trackingReference,
    carrierLabel: d.carrier ?? "",
    priceCharged: null,
    currency: d.currency ?? "",
    publicToken: null,
    // shippedAt is non-null by the query filter
    createdAt: (d.shippedAt as Date).toISOString(),
    parent: "deal",
    parentId: d.id,
    title: d.title,
    reference: d.reference,
    completed: Boolean(d.completedAt),
  }));

  return [...shipmentRows, ...dealRows]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 100);
}
