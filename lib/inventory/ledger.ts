import { prisma } from "@/lib/db/prisma";

export type StockPool = "retail" | "offer" | "held";
export type StockRef = { type: "retail" | "wholesale"; id: string };

/**
 * Appends one stock movement. Best effort: a failed write is logged and never
 * blocks the sale or the edit that caused it.
 */
export async function recordStockMovement(m: {
  productId: string;
  pool: StockPool;
  delta: number;
  reason: "reserve" | "release" | "manual" | "product_edit" | "support_give_back";
  ref?: StockRef;
  adminId?: string | null;
  after?: number | null;
}): Promise<void> {
  if (!m.delta) return;
  try {
    await prisma.stockMovement.create({
      data: {
        productId: m.productId,
        pool: m.pool,
        delta: m.delta,
        reason: m.reason,
        refType: m.ref?.type ?? "",
        refId: m.ref?.id ?? "",
        adminId: m.adminId ?? null,
        after: m.after ?? null,
      },
    });
  } catch (e) {
    console.error("stock_movement_failed", e);
  }
}

/** Records the difference between two snapshots of a product's piles (manual edits). */
export async function recordPileChanges(
  productId: string,
  before: { retail: number | null; offer: number; held: number },
  after: { retail: number | null; offer: number; held: number },
  reason: "manual" | "product_edit",
  adminId?: string | null
): Promise<void> {
  const pairs: [StockPool, number | null, number | null][] = [
    ["retail", before.retail, after.retail],
    ["offer", before.offer, after.offer],
    ["held", before.held, after.held],
  ];
  for (const [pool, b, a] of pairs) {
    if (a == null && b == null) continue;
    const delta = (a ?? 0) - (b ?? 0);
    if (delta) await recordStockMovement({ productId, pool, delta, reason, adminId, after: a });
  }
}
