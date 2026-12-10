/**
 * An open order holds its pieces only for the hours the house sets.
 * Completing the sale keeps them. Cancelling, or reaching the hour, gives them back.
 * A hold of 0 waits for a person to complete or cancel the order.
 */
import { prisma } from "@/lib/db/prisma";
import { releaseOfferStock, releaseStock } from "@/lib/inventory/stock";

export const HOLD_HOURS_MAX = 24 * 30;

const POLICY_ID = "house";

export function clampHoldHours(value: number): number | null {
  if (!Number.isInteger(value) || value < 0 || value > HOLD_HOURS_MAX) return null;
  return value;
}

export async function getHoldHours(): Promise<number> {
  const row = await prisma.stockPolicy.upsert({
    where: { id: POLICY_ID },
    update: {},
    create: { id: POLICY_ID, holdHours: 0 },
    select: { holdHours: true },
  });
  return row.holdHours;
}

export async function setHoldHours(hours: number): Promise<void> {
  await prisma.stockPolicy.upsert({
    where: { id: POLICY_ID },
    update: { holdHours: hours },
    create: { id: POLICY_ID, holdHours: hours },
  });
}

export async function holdDeadline(from = new Date()): Promise<Date | null> {
  const hours = await getHoldHours();
  if (hours <= 0) return null;
  return new Date(from.getTime() + hours * 3_600_000);
}

/** Return reserved retail units once. A second call does nothing. */
export async function giveBackRetail(requestId: string): Promise<void> {
  const claimed = await prisma.retailRequest.updateMany({
    where: { id: requestId, stockReleasedAt: null },
    data: { stockReleasedAt: new Date() },
  });
  if (claimed.count !== 1) return;
  const lines = await prisma.retailRequestLine.findMany({
    where: { requestId, productId: { not: null } },
    select: { productId: true, quantity: true },
  });
  await releaseStock(
    lines.filter((l): l is { productId: string; quantity: number } => l.productId != null)
  );
}

/** Return reserved wholesale units once, to the pile each line took. */
export async function giveBackWholesale(requestId: string): Promise<void> {
  const claimed = await prisma.wholesaleRequest.updateMany({
    where: { id: requestId, stockReleasedAt: null },
    data: { stockReleasedAt: new Date() },
  });
  if (claimed.count !== 1) return;
  const lines = await prisma.wholesaleRequestLine.findMany({
    where: { requestId, productId: { not: null } },
    select: { productId: true, quantity: true, stockPool: true },
  });
  const usable = lines.filter(
    (l): l is { productId: string; quantity: number; stockPool: string } => l.productId != null
  );
  await releaseStock(usable.filter((l) => l.stockPool === "retail"));
  await releaseOfferStock(usable.filter((l) => l.stockPool === "offer"));
}

/**
 * Unfinished orders past their hour are cancelled and their pieces return.
 * A completed or paid retail sale, and a confirmed or paid wholesale order, are left alone.
 */
export async function releaseExpiredHolds(now = new Date()): Promise<number> {
  const retail = await prisma.retailRequest.findMany({
    where: {
      stockHoldUntil: { lt: now },
      stockReleasedAt: null,
      paymentConfirmedAt: null,
      status: { notIn: ["completed", "cancelled"] },
      shipments: { none: { status: { notIn: ["DELIVERED", "RETURNED", "CANCELLED", "FAILED"] } } },
    },
    select: { id: true, status: true },
    take: 40,
  });
  const wholesale = await prisma.wholesaleRequest.findMany({
    where: {
      stockHoldUntil: { lt: now },
      stockReleasedAt: null,
      paymentConfirmedAt: null,
      status: { in: ["submitted", "under_review", "quote_provided"] },
    },
    select: { id: true, status: true },
    take: 40,
  });

  let released = 0;
  for (const row of retail) {
    const moved = await prisma.retailRequest.updateMany({
      where: { id: row.id, status: row.status, stockReleasedAt: null, paymentConfirmedAt: null },
      data: { status: "cancelled" },
    });
    if (moved.count !== 1) continue;
    await giveBackRetail(row.id);
    // A coupon held by the request goes back to the customer (no-op when none).
    const { releaseRedemption } = await import("@/lib/coupons/service");
    await releaseRedemption({ retailRequestId: row.id }, "hold expired").catch(() => {});
    await prisma.retailHandoffEvent.create({
      data: {
        requestId: row.id,
        eventType: "status_changed",
        fromStatus: row.status,
        toStatus: "cancelled",
        actor: "admin",
        note: "انتهت مدة تعليق المخزون",
      },
    });
    released += 1;
  }
  for (const row of wholesale) {
    const moved = await prisma.wholesaleRequest.updateMany({
      where: { id: row.id, status: row.status, stockReleasedAt: null, paymentConfirmedAt: null },
      data: { status: "cancelled", cancelledAt: now },
    });
    if (moved.count !== 1) continue;
    await giveBackWholesale(row.id);
    await prisma.wholesaleRequestEvent.create({
      data: {
        requestId: row.id,
        eventType: "status_changed",
        fromStatus: row.status,
        toStatus: "cancelled",
        actorRole: "admin",
        note: "انتهت مدة تعليق المخزون",
      },
    });
    released += 1;
  }
  return released;
}
