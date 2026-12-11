import { History } from "lucide-react";
import { ConfirmSubmit } from "@/components/admin/support/confirm-submit";
import { restoreProductRevisionAction } from "@/app/support-restore-actions";
import { prisma } from "@/lib/db/prisma";
import { formatDate, formatRelative } from "@/lib/i18n/format";
import { listProductRevisions } from "@/lib/ops/recycle";

const FIELD: Record<string, { ar: string; en: string }> = {
  nameAr: { ar: "الاسم (ع)", en: "Name (AR)" },
  nameEn: { ar: "الاسم (EN)", en: "Name (EN)" },
  slug: { ar: "المعرّف", en: "Slug" },
  status: { ar: "الحالة", en: "Status" },
  availability: { ar: "التوفر", en: "Availability" },
  retailPrice: { ar: "السعر", en: "Price" },
  compareAtPrice: { ar: "السعر السابق", en: "Compare-at" },
  currency: { ar: "العملة", en: "Currency" },
  categoryId: { ar: "الفئة", en: "Category" },
  descriptionAr: { ar: "الوصف (ع)", en: "Description (AR)" },
  descriptionEn: { ar: "الوصف (EN)", en: "Description (EN)" },
  modelNameAr: { ar: "اسم الطراز (ع)", en: "Model (AR)" },
  modelNameEn: { ar: "اسم الطراز (EN)", en: "Model (EN)" },
  modelNumber: { ar: "رقم الطراز", en: "Model no." },
  badgeNew: { ar: "شارة جديد", en: "New badge" },
  badgeFeatured: { ar: "شارة مميز", en: "Featured badge" },
  badgeSale: { ar: "شارة تخفيض", en: "Sale badge" },
  wholesaleEligible: { ar: "متاح للجملة", en: "Wholesale" },
  lowStockThreshold: { ar: "حد التنبيه", en: "Low-stock alert" },
  returnsExcluded: { ar: "مستثنى من الإرجاع", en: "No returns" },
};

/** Earlier versions of one product, what changed after each, and a way back. */
export async function ProductVersions({ productId, locale }: { productId: string; locale: string }) {
  const ar = locale === "ar";
  const revs = await listProductRevisions(productId, 15);
  const admins = new Map(
    (await prisma.adminUser.findMany({ where: { id: { in: revs.map((r) => r.adminId).filter((x): x is string => !!x) } }, select: { id: true, name: true } })).map(
      (a) => [a.id, a.name]
    )
  );
  return (
    <details id="versions" className="rad-card p-4">
      <summary className="flex cursor-pointer items-center gap-2 text-sm font-semibold" style={{ color: "var(--rad-tx)" }}>
        <History width={16} height={16} strokeWidth={1.5} aria-hidden />
        {ar ? "النسخ السابقة" : "Earlier versions"}
        <span className="rad-num" style={{ color: "var(--rad-tx3)" }}>
          ({revs.length})
        </span>
      </summary>
      <p className="rad-con__how mt-2">
        {ar
          ? "نسخة تُحفظ تلقائياً قبل كل تعديل. الاستعادة تعيد النصوص والسعر والحالة، ولا تمس المخزون."
          : "A copy is kept automatically before each change. Restoring puts text, price and status back; stock is never touched."}
      </p>
      {revs.length === 0 ? (
        <p className="mt-3 text-sm" style={{ color: "var(--rad-tx2)" }}>
          {ar ? "لا نسخ بعد." : "No versions yet."}
        </p>
      ) : (
        <ol className="rad-revs mt-3">
          {revs.map((r) => (
            <li key={r.id}>
              <div className="rad-revs__head">
                <time dateTime={r.createdAt.toISOString()} title={formatDate(r.createdAt, locale as "ar" | "en", { dateStyle: "medium", timeStyle: "short" })}>
                  {formatRelative(r.createdAt, locale as "ar" | "en")}
                </time>
                {r.adminId ? <span>· {admins.get(r.adminId) ?? "—"}</span> : null}
                <form action={restoreProductRevisionAction}>
                  <input type="hidden" name="revisionId" value={r.id} />
                  <input type="hidden" name="back" value={`/admin/products/${productId}#versions`} />
                  <ConfirmSubmit
                    className="rad-btn rad-gh rad-sm"
                    message={ar ? "إعادة المنتج إلى هذه النسخة؟ يُحفظ الوضع الحالي نسخةً أيضاً." : "Put the product back to this version? The current state is kept too."}
                  >
                    {ar ? "استعادة هذه النسخة" : "Restore this version"}
                  </ConfirmSubmit>
                </form>
              </div>
              {r.changed.length ? (
                <ul className="rad-revs__diff">
                  {r.changed.slice(0, 8).map((c) => (
                    <li key={c.field}>
                      <b>{ar ? FIELD[c.field]?.ar ?? c.field : FIELD[c.field]?.en ?? c.field}:</b>{" "}
                      <del dir="auto">{c.before}</del> ← <ins dir="auto">{c.after}</ins>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs" style={{ color: "var(--rad-tx3)" }}>
                  {ar ? "لا فرق في الحقول الأساسية (تغيّرت حقول أخرى كالمواصفات أو الشحن)." : "No change in the main fields (other fields such as specs or shipping changed)."}
                </p>
              )}
            </li>
          ))}
        </ol>
      )}
    </details>
  );
}
