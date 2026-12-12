
import { prisma } from "@/lib/db/prisma";
import { SHIPMENT_FINAL_STATUSES } from "@/lib/shipping/shipments-shared";

/**
 * Wholesale and inspection requests carry their own carrier / tracking / shipped state,
 * and a `Shipment` row may also exist for them. These two helpers keep the pair in step,
 * so the trader never sees one carrier on the request and another on «شحناتي».
 *
 * The shipment is the logistics record (carrier, tracking, delivery); the request keeps
 * its own business status. Neither helper notifies anyone: the action that called them
 * already told the trader.
 */

const PRE_HANDOVER = ["CONFIRMED", "PACKED"];

/** After a shipment is created, moved or edited: copy carrier, tracking and delivery to its request. */
export async function syncRequestFromShipment(shipmentId: string): Promise<void> {
  const s = await prisma.shipment.findUnique({
    where: { id: shipmentId },
    select: {
      status: true,
      carrierLabel: true,
      trackingNumber: true,
      shippedAt: true,
      wholesaleRequestId: true,
      brokerageRequestId: true,
    },
  });
  if (!s || s.status === "CANCELLED") return;
  const carrier = s.carrierLabel?.trim() || null;
  const tracking = s.trackingNumber?.trim() || null;

  if (s.wholesaleRequestId) {
    const w = await prisma.wholesaleRequest.findUnique({
      where: { id: s.wholesaleRequestId },
      select: { carrier: true, trackingReference: true, shippedAt: true },
    });
    if (!w) return;
    const data: Record<string, unknown> = {};
    if (carrier && carrier !== w.carrier) data.carrier = carrier;
    if (tracking && tracking !== w.trackingReference) data.trackingReference = tracking;
    if (!w.shippedAt && s.shippedAt) data.shippedAt = s.shippedAt;
    if (Object.keys(data).length) await prisma.wholesaleRequest.update({ where: { id: s.wholesaleRequestId }, data });
    return;
  }

  if (s.brokerageRequestId) {
    const b = await prisma.brokerageRequest.findUnique({
      where: { id: s.brokerageRequestId },
      select: { status: true, carrier: true, trackingRef: true },
    });
    if (!b) return;
    const data: Record<string, unknown> = {};
    if (carrier && carrier !== b.carrier) data.carrier = carrier;
    if (tracking && tracking !== b.trackingRef) data.trackingRef = tracking;
    if (Object.keys(data).length) await prisma.brokerageRequest.update({ where: { id: s.brokerageRequestId }, data });
    // Delivered on the shipment → the request was shipped and is now delivered.
    if (s.status === "DELIVERED" && b.status === "SHIPPED") {
      const moved = await prisma.brokerageRequest.updateMany({
        where: { id: s.brokerageRequestId, status: "SHIPPED" },
        data: { status: "DELIVERED", deliveredAt: new Date() },
      });
      if (moved.count === 1) {
        await prisma.brokerageEvent.create({
          data: {
            requestId: s.brokerageRequestId,
            actor: "system",
            fromStatus: "SHIPPED",
            toStatus: "DELIVERED",
            messageAr: "سُلّمت الشحنة (من صفحة الشحنات).",
            messageEn: "Shipment delivered (from the shipments page).",
          },
        });
      }
    }
  }
}

/**
 * After a request's own shipping step (wholesale «الشحن», inspection SHIPPED / DELIVERED):
 * copy carrier and tracking to its open shipment and move it forward if it is behind.
 */
export async function syncShipmentFromRequest(input: {
  parent: "wholesale" | "brokerage";
  parentId: string;
  carrier?: string | null;
  tracking?: string | null;
  shipped?: boolean;
  delivered?: boolean;
  actor: string;
}): Promise<void> {
  const where =
    input.parent === "wholesale" ? { wholesaleRequestId: input.parentId } : { brokerageRequestId: input.parentId };
  const s = await prisma.shipment.findFirst({
    where: { ...where, status: { notIn: [...SHIPMENT_FINAL_STATUSES] } },
    orderBy: { createdAt: "desc" },
    select: { id: true, status: true, carrierLabel: true, trackingNumber: true },
  });
  if (!s) return;
  const carrier = input.carrier?.trim() || null;
  const tracking = input.tracking?.trim() || null;
  const now = new Date();
  const data: Record<string, unknown> = {};
  if (carrier && carrier !== s.carrierLabel) data.carrierLabel = carrier;
  if (tracking && tracking !== s.trackingNumber) data.trackingNumber = tracking;
  let status: string | null = null;
  if (input.delivered && s.status !== "DELIVERED") status = "DELIVERED";
  else if (input.shipped && PRE_HANDOVER.includes(s.status)) status = "HANDED_OVER";
  if (status) {
    data.status = status;
    if (status === "HANDED_OVER") data.shippedAt = now;
    if (status === "DELIVERED") data.deliveredAt = now;
  }
  if (!Object.keys(data).length) return;
  await prisma.$transaction([
    prisma.shipment.update({ where: { id: s.id }, data }),
    prisma.shipmentEvent.create({
      data: {
        shipmentId: s.id,
        status: status ?? s.status,
        note: "تحديث من صفحة الطلب: " + [carrier ? `الناقل ${carrier}` : null, tracking ? `التتبع ${tracking}` : null].filter(Boolean).join("، "),
        actor: input.actor.slice(0, 120),
        notified: false,
      },
    }),
  ]);
}
