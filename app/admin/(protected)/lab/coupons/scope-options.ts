import "server-only";
import { prisma } from "@/lib/db/prisma";

export async function loadScopeOptions() {
  const [categories, products] = await Promise.all([
    prisma.category.findMany({ orderBy: { sortOrder: "asc" }, select: { id: true, nameAr: true } }),
    prisma.product.findMany({
      where: { status: "published", retailPrice: { not: null } },
      orderBy: { nameAr: "asc" },
      select: { id: true, nameAr: true },
      take: 400,
    }),
  ]);
  return {
    categories: categories.map((c) => ({ id: c.id, label: c.nameAr })),
    products: products.map((p) => ({ id: p.id, label: p.nameAr })),
  };
}

/** Date → value for <input type="datetime-local"> in Damascus time (UTC+3). */
export function toLocalInput(d: Date | null): string {
  if (!d) return "";
  return new Date(d.getTime() + 3 * 3_600_000).toISOString().slice(0, 16);
}
