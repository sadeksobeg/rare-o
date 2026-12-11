/**
 * Per-product stock. `stockQuantity = null` means "not tracked" (unlimited, the previous behaviour).
 * The house total is retail + wholesale-offer + held. Retail requests take `stockQuantity`.
 * Wholesale requests take `stockOffer` when `wholesaleFromOffer` is on, otherwise `stockQuantity`.
 * Held is never sold.
 * Each reservation is a single conditional UPDATE so two buyers can never take the same last unit.
 */
import { prisma } from "@/lib/db/prisma";
import { publishInboxEvent } from "@/lib/whatsapp/messaging/inbox-events";
import { recordStockMovement, type StockRef } from "@/lib/inventory/ledger";

export type StockLine = { productId: string; quantity: number };

export class InsufficientStockError extends Error {
  constructor(
    public productId: string,
    public productName: string,
    public available: number
  ) {
    super(`INSUFFICIENT_STOCK:${productName}:${available}`);
    this.name = "InsufficientStockError";
  }
}

function merge(lines: StockLine[]): StockLine[] {
  const m = new Map<string, number>();
  for (const l of lines) m.set(l.productId, (m.get(l.productId) ?? 0) + l.quantity);
  return [...m].map(([productId, quantity]) => ({ productId, quantity }));
}

/** Reserve retail units. Throws InsufficientStockError (nothing stays reserved). */
export async function reserveStock(lines: StockLine[]): Promise<StockLine[]> {
  const reserved: StockLine[] = [];
  for (const l of merge(lines)) {
    const p = await prisma.product.findUnique({
      where: { id: l.productId },
      select: { stockQuantity: true, nameAr: true },
    });
    if (!p || p.stockQuantity == null) continue; // untracked
    const res = await prisma.product.updateMany({
      where: { id: l.productId, stockQuantity: { gte: l.quantity } },
      data: { stockQuantity: { decrement: l.quantity } },
    });
    if (res.count === 0) {
      await releaseStock(reserved);
      const fresh = await prisma.product.findUnique({ where: { id: l.productId }, select: { stockQuantity: true } });
      throw new InsufficientStockError(l.productId, p.nameAr, Math.max(0, fresh?.stockQuantity ?? 0));
    }
    await recordStockMovement({ productId: l.productId, pool: "retail", delta: -l.quantity, reason: "reserve" });
    reserved.push(l);
  }
  for (const r of reserved) await afterStockChange(r.productId);
  return reserved;
}

/** Reserve wholesale-offer units. Untracked pieces stay unlimited. */
export async function reserveOfferStock(lines: StockLine[]): Promise<StockLine[]> {
  const reserved: StockLine[] = [];
  for (const l of merge(lines)) {
    const p = await prisma.product.findUnique({
      where: { id: l.productId },
      select: { stockQuantity: true, nameAr: true },
    });
    if (!p || p.stockQuantity == null) continue;
    const res = await prisma.product.updateMany({
      where: { id: l.productId, stockOffer: { gte: l.quantity } },
      data: { stockOffer: { decrement: l.quantity } },
    });
    if (res.count === 0) {
      await releaseOfferStock(reserved);
      const fresh = await prisma.product.findUnique({ where: { id: l.productId }, select: { stockOffer: true } });
      throw new InsufficientStockError(l.productId, p.nameAr, Math.max(0, fresh?.stockOffer ?? 0));
    }
    await recordStockMovement({ productId: l.productId, pool: "offer", delta: -l.quantity, reason: "reserve" });
    reserved.push(l);
  }
  for (const r of reserved) await afterOfferStockChange(r.productId);
  return reserved;
}

/** Give reserved retail units back (request cancelled / creation failed). */
export async function releaseStock(lines: StockLine[], ref?: StockRef): Promise<void> {
  for (const l of merge(lines)) {
    const p = await prisma.product.findUnique({ where: { id: l.productId }, select: { stockQuantity: true } });
    if (!p || p.stockQuantity == null) continue;
    await prisma.product.update({
      where: { id: l.productId },
      data: { stockQuantity: { increment: l.quantity } },
    });
    await recordStockMovement({ productId: l.productId, pool: "retail", delta: l.quantity, reason: "release", ref, after: p.stockQuantity + l.quantity });
    if (p.stockQuantity === 0) {
      // Back in stock after being sold out → reopen the public availability flag.
      await prisma.product.update({ where: { id: l.productId }, data: { availability: "available" } });
    }
  }
}

/** Give reserved wholesale-offer units back. Does not reopen the shop. */
export async function releaseOfferStock(lines: StockLine[], ref?: StockRef): Promise<void> {
  for (const l of merge(lines)) {
    const p = await prisma.product.findUnique({ where: { id: l.productId }, select: { stockQuantity: true } });
    if (!p || p.stockQuantity == null) continue;
    await prisma.product.update({
      where: { id: l.productId },
      data: { stockOffer: { increment: l.quantity } },
    });
    await recordStockMovement({ productId: l.productId, pool: "offer", delta: l.quantity, reason: "release", ref });
  }
}

/** Sold out → mark unavailable; low or out → warn the admin team live. */
export async function afterStockChange(productId: string): Promise<void> {
  const p = await prisma.product.findUnique({
    where: { id: productId },
    select: { id: true, nameAr: true, stockQuantity: true, lowStockThreshold: true, availability: true },
  });
  if (!p || p.stockQuantity == null) return;
  if (p.stockQuantity <= 0 && p.availability !== "unavailable") {
    await prisma.product.update({ where: { id: p.id }, data: { availability: "unavailable" } });
  }
  if (p.stockQuantity <= p.lowStockThreshold) {
    void publishInboxEvent("conversation.updated", {
      kind: p.stockQuantity <= 0 ? "stock_out" : "stock_low",
      domain: "product",
      requestId: p.id,
      title: `${p.nameAr} (${Math.max(0, p.stockQuantity)})`,
    });
  }
}

/** Low or empty wholesale-offer pile. The shop flag stays on the retail pile. */
export async function afterOfferStockChange(productId: string): Promise<void> {
  const p = await prisma.product.findUnique({
    where: { id: productId },
    select: { id: true, nameAr: true, stockQuantity: true, stockOffer: true, lowStockThreshold: true },
  });
  if (!p || p.stockQuantity == null || p.stockOffer > p.lowStockThreshold) return;
  void publishInboxEvent("conversation.updated", {
    kind: p.stockOffer <= 0 ? "offer_stock_out" : "offer_stock_low",
    domain: "product",
    requestId: p.id,
    title: `${p.nameAr} (${Math.max(0, p.stockOffer)})`,
  });
}

/** Tracked products at or below their warning threshold, on either sellable pile. */
export async function listLowStockProducts(limit = 20) {
  const rows = await prisma.product.findMany({
    where: { stockQuantity: { not: null }, status: "published" },
    select: {
      id: true,
      nameAr: true,
      nameEn: true,
      stockQuantity: true,
      stockOffer: true,
      wholesaleFromOffer: true,
      lowStockThreshold: true,
    },
    take: 200,
  });
  return rows
    .flatMap((r) => {
      const alerts: Array<{
        id: string;
        nameAr: string;
        nameEn: string;
        stockQuantity: number;
        lowStockThreshold: number;
        pool: "retail" | "offer";
      }> = [];
      const retail = r.stockQuantity ?? 0;
      if (retail <= r.lowStockThreshold) {
        alerts.push({
          id: r.id,
          nameAr: r.nameAr,
          nameEn: r.nameEn,
          stockQuantity: retail,
          lowStockThreshold: r.lowStockThreshold,
          pool: "retail",
        });
      }
      // The offer pile only warns once the admin has put it to use for wholesale.
      if (r.wholesaleFromOffer && r.stockOffer <= r.lowStockThreshold) {
        alerts.push({
          id: r.id,
          nameAr: r.nameAr,
          nameEn: r.nameEn,
          stockQuantity: r.stockOffer,
          lowStockThreshold: r.lowStockThreshold,
          pool: "offer",
        });
      }
      return alerts;
    })
    .sort((a, b) => a.stockQuantity - b.stockQuantity)
    .slice(0, limit);
}

export { stockShortMessage } from "@/lib/inventory/stock-copy";
