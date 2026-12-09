import { InventoryBoard } from "@/components/admin/inventory-board";
import { prisma } from "@/lib/db/prisma";
import { getHoldHours, releaseExpiredHolds } from "@/lib/inventory/hold";
import { getRequestDictionary } from "@/lib/i18n/server";

export default async function AdminInventoryPage() {
  const { locale } = await getRequestDictionary();
  await releaseExpiredHolds();
  const holdHours = await getHoldHours();
  const products = await prisma.product.findMany({
    orderBy: [{ status: "asc" }, { updatedAt: "desc" }],
    include: {
      category: { select: { nameAr: true, nameEn: true } },
      images: { orderBy: { sortOrder: "asc" }, take: 1, select: { path: true } },
      curatedOffers: {
        orderBy: { updatedAt: "desc" },
        take: 4,
        select: { id: true, titleAr: true, titleEn: true, status: true, audience: true },
      },
    },
  });

  const rows = products.map((p) => {
    const name = locale === "ar" ? p.nameAr || p.nameEn : p.nameEn || p.nameAr;
    const modelName = locale === "ar" ? p.modelNameAr || p.modelNameEn : p.modelNameEn || p.modelNameAr;
    const model = [modelName.trim(), p.modelNumber.trim()].filter(Boolean).join(" · ");
    return {
      id: p.id,
      name: name || p.slug,
      model,
      category: locale === "ar" ? p.category.nameAr : p.category.nameEn,
      status: p.status,
      imagePath: p.images[0]?.path ?? null,
      tracked: p.stockQuantity != null,
      retail: p.stockQuantity ?? 0,
      offer: p.stockOffer,
      fromOffer: p.stockQuantity != null && p.wholesaleFromOffer,
      held: p.stockHeld,
      threshold: p.lowStockThreshold,
      offers: p.curatedOffers.map((o) => ({
        id: o.id,
        title: (locale === "ar" ? o.titleAr || o.titleEn : o.titleEn || o.titleAr) || o.id,
        status: o.status,
        audience: o.audience,
      })),
    };
  });

  return <InventoryBoard rows={rows} locale={locale === "en" ? "en" : "ar"} holdHours={holdHours} />;
}
