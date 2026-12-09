import { NextResponse } from "next/server";
import { normalizeShippingClass } from "@/lib/catalog/constants";
import { prisma } from "@/lib/db/prisma";
import { releaseExpiredHolds } from "@/lib/inventory/hold";

type Body = {
  productIds?: unknown;
  /** Optional quantities so the API can report capped amounts. */
  lines?: unknown;
};

/**
 * Public cart hygiene: which product IDs are still orderable, plus live stock caps.
 * Used by cart + request pages to drop unavailable lines and clamp quantities.
 */
export async function POST(req: Request) {
  await releaseExpiredHolds();
  let body: Body;
  try {
    body = (await req.json()) as Body;
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const fromIds = Array.isArray(body.productIds)
    ? body.productIds
        .filter((id): id is string => typeof id === "string")
        .map((id) => id.trim())
        .filter(Boolean)
    : [];

  const fromLines = Array.isArray(body.lines)
    ? body.lines
        .map((line) => {
          if (!line || typeof line !== "object") return null;
          const o = line as { productId?: unknown; quantity?: unknown };
          if (typeof o.productId !== "string" || !o.productId.trim()) return null;
          return {
            productId: o.productId.trim(),
            quantity: Number(o.quantity) || 1,
          };
        })
        .filter((l): l is { productId: string; quantity: number } => Boolean(l))
    : [];

  const productIds = [
    ...new Set([...fromIds, ...fromLines.map((l) => l.productId)]),
  ];

  if (productIds.length === 0) {
    return NextResponse.json({
      available: [] as string[],
      removed: [] as string[],
      limits: {} as Record<string, number | null>,
      capped: [] as { productId: string; maxQuantity: number }[],
      hasOud: false,
    });
  }

  const products = await prisma.product.findMany({
    where: { id: { in: productIds } },
    select: {
      id: true,
      status: true,
      availability: true,
      retailPrice: true,
      currency: true,
      stockQuantity: true,
      shippingClass: true,
      category: { select: { slug: true } },
    },
  });
  const byId = new Map(products.map((p) => [p.id, p]));

  const available: string[] = [];
  const removed: string[] = [];
  const limits: Record<string, number | null> = {};
  const capped: { productId: string; maxQuantity: number }[] = [];
  let hasOud = false;

  for (const id of productIds) {
    const p = byId.get(id);
    if (
      !p ||
      p.status !== "published" ||
      p.availability !== "available" ||
      p.retailPrice == null ||
      !p.currency ||
      (p.stockQuantity != null && p.stockQuantity <= 0)
    ) {
      removed.push(id);
      limits[id] = 0;
      continue;
    }
    available.push(id);
    limits[id] = p.stockQuantity == null ? null : p.stockQuantity;
    if (
      normalizeShippingClass(p.shippingClass) === "oud" ||
      (p.category?.slug ?? "").includes("oud")
    ) {
      hasOud = true;
    }
  }

  for (const line of fromLines) {
    const max = limits[line.productId];
    if (max == null) continue;
    if (line.quantity > max) {
      capped.push({ productId: line.productId, maxQuantity: max });
    }
  }

  return NextResponse.json({ available, removed, limits, capped, hasOud });
}
