import { ProductVersions } from "@/components/admin/support/product-versions";
import { ChannelRecordLink } from "@/components/admin/staff/channel-record-link";
import { TriangleAlert as WarnIcon } from "lucide-react";
import { notFound } from "next/navigation";
import { MediaBoard } from "@/components/admin/media-board";
import { ProductForm } from "@/components/admin/product-form";
import {
  Card,
  CardHeader,
  DetailBack,
  Pill,
} from "@/components/ui-kit";
import { oudSpecsFormDefaults, parseOudSpecs } from "@/lib/catalog/oud-specs";
import { getProductById, listAllCategories } from "@/lib/catalog/service";
import { formatAdminMoney } from "@/lib/i18n/admin-format";
import { getRequestDictionary } from "@/lib/i18n/server";
import { statusToneToPill } from "@/lib/ui/pill-tone";
import type { StatusTone } from "@/lib/ui/status";

function productStatusPillTone(status: string) {
  const tone: StatusTone =
    status === "published"
      ? "success"
      : status === "archived"
        ? "closed"
        : status === "draft"
          ? "neutral"
          : "info";
  return statusToneToPill(tone);
}

export default async function EditProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { locale, dict } = await getRequestDictionary();
  const ar = locale === "ar";
  const a = dict.admin;
  const u = dict.adminUi;
  const [product, categories] = await Promise.all([
    getProductById(id),
    listAllCategories(),
  ]);
  if (!product) notFound();

  const displayName =
    locale === "ar"
      ? product.nameAr || product.nameEn || product.slug
      : product.nameEn || product.nameAr || product.slug;
  const categoryName =
    locale === "ar"
      ? product.category.nameAr || product.category.nameEn
      : product.category.nameEn || product.category.nameAr;
  const statusLabel = u.productStatus[product.status] ?? product.status;
  const priceMeta =
    product.retailPrice == null || !product.currency
      ? dict.product.priceOnRequest
      : formatAdminMoney(
          Number(product.retailPrice),
          product.currency,
          locale
        );

  const cover = product.images.find((i) => i.kind === "image")?.path ?? null;

  const nav = [
    { href: "#sec-media", label: ar ? "الوسائط" : "Media" },
    { href: "#sec-details", label: ar ? "البيانات" : "Details" },
    { href: "#sec-specs", label: ar ? "المواصفات" : "Specs" },
    { href: "#sec-pricing", label: ar ? "التسعير" : "Pricing" },
    { href: "#sec-shipping", label: ar ? "الشحن" : "Shipping" },
  ];

  return (
    <section data-admin-product-detail="" className="pb-8">
      <DetailBack href="/admin/products">{a.products}</DetailBack>
      <ChannelRecordLink type="product" id={product.id} label={displayName} locale={locale} />

      <header className="rad-prodh">
        {cover ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={cover} alt="" aria-hidden />
        ) : null}
        <div>
          <p>
            <Pill tone={productStatusPillTone(product.status)}>{statusLabel}</Pill>
            {categoryName ? <span>{categoryName}</span> : null}
            <bdi dir="ltr">{product.slug}</bdi>
          </p>
          <h1>{displayName}</h1>
          <div>
            {priceMeta ? <bdi dir="ltr">{priceMeta}</bdi> : null}
            {product.status === "published" ? (
              <a href={`/product/${product.slug}`} target="_blank" rel="noopener noreferrer" className="rad-btn rad-sm">
                {ar ? "افتح صفحتها في المتجر" : "Open in the store"}
              </a>
            ) : null}
          </div>
        </div>
      </header>

      <div className="rad-peditor mt-5">
        <nav
          className="rad-snav"
          aria-label={ar ? "أقسام المنتج" : "Product sections"}
        >
          {nav.map((item) => (
            <a key={item.href} href={item.href}>
              {item.label}
            </a>
          ))}
        </nav>

        <div className="rad-stack min-w-0">
          {product.stockQuantity != null && product.stockQuantity <= product.lowStockThreshold ? (
            <div
              role="alert"
              className="flex items-start gap-3 rounded-2xl border p-4"
              style={{
                borderColor: product.stockQuantity <= 0 ? "rgba(220,80,80,.6)" : "rgba(224,160,48,.6)",
                background: product.stockQuantity <= 0 ? "rgba(220,80,80,.12)" : "rgba(224,160,48,.14)",
              }}
            >
              <WarnIcon className="size-6 shrink-0" aria-hidden />
              <div>
                <p className="font-bold">
                  {product.stockQuantity <= 0 ? "نفد مخزون هذه القطعة" : `المخزون يوشك على النفاد — المتبقي ${product.stockQuantity} قطعة فقط`}
                </p>
                <p className="mt-0.5 text-sm opacity-80">
                  {product.stockQuantity <= 0
                    ? "تحوّلت حالتها تلقائياً إلى «غير متاح» ولا يمكن لأحد طلبها. أضف كمية جديدة من حقل «الكمية المتاحة» أدناه لإعادة فتح الطلب."
                    : "عند نفاد الكمية يُغلق الطلب تلقائياً. حدّث «الكمية المتاحة» أدناه عند وصول بضاعة جديدة."}
                </p>
              </div>
            </div>
          ) : null}
          <div id="sec-media" className="scroll-mt-28">
            <Card padded={false} aria-label={a.imagesTitle}>
              <CardHeader title={a.imagesTitle} />
              <div className="px-4 pb-5 sm:px-5 sm:pb-6">
                <MediaBoard
                  locale={locale}
                  productId={product.id}
                  images={product.images.map((img) => ({
                    id: img.id,
                    path: img.path,
                    altAr: img.altAr,
                    altEn: img.altEn,
                    sortOrder: img.sortOrder,
                    kind: img.kind,
                    slot: img.slot,
                    focalX: img.focalX,
                    focalY: img.focalY,
                    stageScale: img.stageScale,
                    focusRx: img.focusRx,
                    focusRy: img.focusRy,
                    focusRot: img.focusRot,
                    feather: img.feather,
                    blurPath: img.blurPath,
                  }))}
                  dict={dict.admin}
                  translate={{
                    translateSuggest: u.form.translateSuggest,
                    translatePending: u.form.translatePending,
                    translateFailed: u.form.translateFailed,
                  }}
                />
              </div>
            </Card>
          </div>

          
              <ProductForm
                labels={dict.adminUi}
                locale={locale}
                categories={categories}
                showCompareAtPrice
                imageCount={product.images.filter((i) => i.kind === "image").length}
                media={{
                  images: product.images.filter((i) => i.kind === "image").length,
                  video: product.images.some((i) => i.kind === "video"),
                  audio: product.images.some((i) => i.kind === "audio"),
                }}
                previewImagePath={product.images.find((i) => i.kind === "image")?.path ?? null}
                product={{
                  id: product.id,
                  slug: product.slug,
                  nameAr: product.nameAr,
                  nameEn: product.nameEn,
                  modelNameAr: product.modelNameAr,
                  modelNameEn: product.modelNameEn,
                  modelNumber: product.modelNumber,
                  descriptionAr: product.descriptionAr,
                  descriptionEn: product.descriptionEn,
                  specsTextAr: product.specsTextAr,
                  specsTextEn: product.specsTextEn,
                  categoryId: product.categoryId,
                  retailPrice:
                    product.retailPrice != null
                      ? String(product.retailPrice)
                      : "",
                  compareAtPrice:
                    product.compareAtPrice != null
                      ? String(product.compareAtPrice)
                      : "",
                  currency: product.currency ?? "",
                  status: product.status,
                  availability: product.availability,
                  stockQuantity: product.stockQuantity != null ? String(product.stockQuantity) : "",
                  lowStockThreshold: String(product.lowStockThreshold),
                  wholesaleEligible: product.wholesaleEligible,
                  returnsExcluded: product.returnsExcluded,
                  returnCustomWindowDays: product.returnCustomWindowDays,
                  badgeNew: product.badgeNew,
                  badgeFeatured: product.badgeFeatured,
                  badgeSale: product.badgeSale,
                  weightKg:
                    product.weightKg != null ? String(product.weightKg) : "",
                  shippingClass: product.shippingClass ?? "other",
                  mediaPresentation: product.mediaPresentation ?? "",
                  showOudAnatomy: product.showOudAnatomy,
                  oudSpecs: oudSpecsFormDefaults(
                    parseOudSpecs(product.oudSpecs)
                  ),
                }}
              />

        </div>
      </div>
      <div className="mt-6">
        <ProductVersions productId={product.id} locale={locale} />
      </div>
    </section>
  );
}
