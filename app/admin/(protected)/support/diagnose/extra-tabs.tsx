import Link from "next/link";
import { Card, Pill } from "@/components/ui-kit";
import { ConfirmSubmit } from "@/components/admin/support/confirm-submit";
import { restoreDeletedAction, restoreProductRevisionAction } from "@/app/support-restore-actions";
import { prisma } from "@/lib/db/prisma";
import { formatDate, formatRelative } from "@/lib/i18n/format";
import { PRODUCT_DIFF_FIELDS } from "@/lib/ops/recycle";
import { slowQueryReport } from "@/lib/ops/slow-queries";

/** Restore bin and slowness tabs of the diagnose bench. */
export type ExtraTab = "restore" | "perf";
export const EXTRA_TABS: readonly ExtraTab[] = ["restore", "perf"];

const RESULT: Record<string, { ar: string; en: string; ok?: boolean }> = {
  ok: { ar: "تمت الاستعادة وسُجّلت في سجل الأمان.", en: "Restored and recorded in the security log.", ok: true },
  NOT_FOUND: { ar: "العنصر غير موجود.", en: "Not found." },
  ALREADY: { ar: "استُعيد من قبل.", en: "Already restored." },
  SLUG_TAKEN: { ar: "يوجد عنصر بالمعرّف نفسه الآن. غيّر معرّفه أولاً ثم أعد المحاولة.", en: "Something with the same slug exists now. Rename it first, then retry." },
  PARENT_MISSING: { ar: "المنتج الذي كانت تتبعه الصورة لم يعد موجوداً.", en: "The product this belonged to no longer exists." },
  FILE_MISSING: { ar: "ملف الصورة لم يعد على الخادم.", en: "The picture's file is no longer on the server." },
  CATEGORY_MISSING: { ar: "فئة تلك النسخة حُذفت. استعد الفئة أولاً.", en: "That version's category was deleted. Restore the category first." },
};

const ENTITY: Record<string, { ar: string; en: string }> = {
  category: { ar: "فئة", en: "Category" },
  promo_band: { ar: "شريحة عرض", en: "Promo slide" },
  product_image: { ar: "صورة منتج", en: "Product picture" },
};

export async function DiagnoseExtraTabs({ tab, ar, locale, result }: { tab: ExtraTab; ar: boolean; locale: "ar" | "en"; result?: string }) {
  const flash = result ? RESULT[result] : undefined;
  return (
    <div className="space-y-6">
      {flash ? (
        <p role="status" className={flash.ok ? "rad-diag__flash is-ok" : "rad-diag__flash"}>
          {ar ? flash.ar : flash.en}
        </p>
      ) : null}
      {tab === "restore" ? await RestoreTab({ ar, locale }) : <PerfTab ar={ar} locale={locale} />}
    </div>
  );
}

async function RestoreTab({ ar, locale }: { ar: boolean; locale: "ar" | "en" }) {
  const [binned, revisions] = await Promise.all([
    prisma.deletedRecord.findMany({ orderBy: { deletedAt: "desc" }, take: 60 }),
    prisma.productRevision.findMany({ orderBy: { createdAt: "desc" }, take: 40, select: { id: true, productId: true, reason: true, adminId: true, createdAt: true, snapshot: true } }),
  ]);
  const adminIds = [...new Set([...binned.flatMap((b) => [b.deletedById, b.restoredById]), ...revisions.map((r) => r.adminId)].filter((x): x is string => !!x))];
  const products = [...new Set(revisions.map((r) => r.productId))];
  const [admins, productRows] = await Promise.all([
    prisma.adminUser.findMany({ where: { id: { in: adminIds } }, select: { id: true, name: true } }),
    prisma.product.findMany({ where: { id: { in: products } }, select: { id: true, nameAr: true, nameEn: true, slug: true } }),
  ]);
  const who = new Map(admins.map((a) => [a.id, a.name]));
  const pname = new Map(productRows.map((p) => [p.id, (ar ? p.nameAr || p.nameEn : p.nameEn || p.nameAr) || p.slug]));
  const reason = (r: string) =>
    r === "status" ? (ar ? "قبل تغيير الحالة" : "Before a status change") : r === "restore" ? (ar ? "قبل استعادة" : "Before a restore") : ar ? "قبل تعديل" : "Before an edit";

  return (
    <>
      <section aria-labelledby="bin-h" className="space-y-3">
        <header className="rad-con__sec-head">
          <h2 id="bin-h" className="text-base font-semibold" style={{ color: "var(--rad-tx)" }}>
            {ar ? "المحذوفات" : "Deleted items"}
          </h2>
          <p className="rad-con__how">
            {ar
              ? "كل فئة أو شريحة عرض أو صورة منتج تُحذف من اللوحة تُحفظ هنا كاملة. الاستعادة تعيدها كما كانت (الشريحة تعود مسودة لتُراجع قبل ظهورها)."
              : "Every category, promo slide or product picture deleted in the admin is kept here in full. Restoring brings it back as it was (a slide returns as a draft to be checked first)."}
          </p>
        </header>
        {binned.length === 0 ? (
          <Card>
            <p className="text-sm" style={{ color: "var(--rad-tx2)" }}>
              {ar ? "لا شيء محذوف بعد." : "Nothing deleted yet."}
            </p>
          </Card>
        ) : (
          <Card padded={false} className="overflow-hidden">
            <ul className="rad-diag__list">
              {binned.map((b) => {
                const snap = b.snapshot as Record<string, unknown>;
                return (
                  <li key={b.id}>
                    <Pill tone="no">{ar ? ENTITY[b.entity]?.ar : ENTITY[b.entity]?.en}</Pill>
                    <b dir="auto">{b.label || b.entityId}</b>
                    {b.entity === "product_image" && typeof snap.productId === "string" ? (
                      <Link href={`/admin/products/${snap.productId}`} className="rad-diag__ref">
                        {ar ? "المنتج" : "Product"}
                      </Link>
                    ) : null}
                    <span className="rad-diag__muted" title={formatDate(b.deletedAt, locale, { dateStyle: "medium", timeStyle: "short" })}>
                      {ar ? "حُذف" : "Deleted"} {formatRelative(b.deletedAt, locale)}
                      {b.deletedById ? ` · ${who.get(b.deletedById) ?? "—"}` : ""}
                    </span>
                    {b.restoredAt ? (
                      <Pill tone="ok">
                        {ar ? "استُعيد" : "Restored"} · {who.get(b.restoredById ?? "") ?? "—"}
                      </Pill>
                    ) : (
                      <form action={restoreDeletedAction} className="ms-auto">
                        <input type="hidden" name="id" value={b.id} />
                        <ConfirmSubmit
                          className="rad-btn rad-gh rad-sm"
                          message={ar ? `استعادة «${b.label}»؟` : `Restore "${b.label}"?`}
                        >
                          {ar ? "استعادة" : "Restore"}
                        </ConfirmSubmit>
                      </form>
                    )}
                  </li>
                );
              })}
            </ul>
          </Card>
        )}
      </section>

      <section aria-labelledby="rev-h" className="space-y-3">
        <header className="rad-con__sec-head">
          <h2 id="rev-h" className="text-base font-semibold" style={{ color: "var(--rad-tx)" }}>
            {ar ? "آخر نسخ المنتجات" : "Latest product versions"}
          </h2>
          <p className="rad-con__how">
            {ar
              ? "تُحفظ نسخة من المنتج قبل كل تعديل أو تغيير حالة. «استعادة» تعيد النصوص والسعر والحالة كما كانت، وتحفظ الوضع الحالي نسخةً أيضاً. المخزون لا يتغير بالاستعادة."
              : "A copy of the product is kept before each edit or status change. Restore puts text, price and status back and keeps the current state as a version too. Stock never changes on restore."}
          </p>
        </header>
        {revisions.length === 0 ? (
          <Card>
            <p className="text-sm" style={{ color: "var(--rad-tx2)" }}>
              {ar ? "لا نسخ بعد: تبدأ مع أول تعديل لمنتج." : "No versions yet: they start with the next product edit."}
            </p>
          </Card>
        ) : (
          <Card padded={false} className="overflow-hidden">
            <ul className="rad-diag__list">
              {revisions.map((r) => {
                const snap = r.snapshot as Record<string, unknown>;
                const price = snap.retailPrice ? `${String(snap.retailPrice)} ${String(snap.currency ?? "")}` : "—";
                return (
                  <li key={r.id}>
                    <Link href={`/admin/products/${r.productId}#versions`} className="rad-diag__ref">
                      {pname.get(r.productId) ?? (ar ? "منتج محذوف" : "Deleted product")}
                    </Link>
                    <span className="rad-diag__muted">{reason(r.reason)}</span>
                    <span className="rad-diag__muted">
                      {ar ? "السعر" : "Price"}: <bdi dir="ltr">{price}</bdi> · {ar ? "الحالة" : "Status"}: {String(snap.status ?? "—")}
                    </span>
                    <span className="rad-diag__muted" title={formatDate(r.createdAt, locale, { dateStyle: "medium", timeStyle: "short" })}>
                      {formatRelative(r.createdAt, locale)}
                      {r.adminId ? ` · ${who.get(r.adminId) ?? "—"}` : ""}
                    </span>
                    {pname.has(r.productId) ? (
                      <form action={restoreProductRevisionAction} className="ms-auto">
                        <input type="hidden" name="revisionId" value={r.id} />
                        <ConfirmSubmit
                          className="rad-btn rad-gh rad-sm"
                          message={ar ? "إعادة المنتج إلى هذه النسخة؟ (يُحفظ الوضع الحالي نسخةً)" : "Put the product back to this version? (The current state is kept as a version.)"}
                        >
                          {ar ? "استعادة" : "Restore"}
                        </ConfirmSubmit>
                      </form>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          </Card>
        )}
        <p className="rad-con__how">
          {ar ? "الحقول المقارنة: " : "Fields compared: "}
          <bdi dir="ltr" className="rad-diag__mono">
            {PRODUCT_DIFF_FIELDS.join(", ")}
          </bdi>
        </p>
      </section>
    </>
  );
}

function PerfTab({ ar, locale }: { ar: boolean; locale: "ar" | "en" }) {
  const r = slowQueryReport();
  return (
    <>
      <Card>
        <p className="text-sm" style={{ color: "var(--rad-tx)" }}>
          {ar
            ? `استعلامات أبطأ من ${r.thresholdMs} م.ث منذ آخر تشغيل للخادم (${formatRelative(new Date(r.since), locale)}): ${r.total}`
            : `Queries slower than ${r.thresholdMs} ms since the server last started (${formatRelative(new Date(r.since), locale)}): ${r.total}`}
        </p>
        <p className="rad-con__how mt-1">
          {ar
            ? "يُحفظ شكل الاستعلام فقط دون أي قيم أو بيانات عملاء. القائمة في الذاكرة وتُمسح عند إعادة التشغيل. العتبة قابلة للضبط بالمتغير SLOW_QUERY_MS."
            : "Only the query shape is kept, never values or customer data. It lives in memory and clears on restart. Set the threshold with SLOW_QUERY_MS."}
        </p>
      </Card>

      <section aria-labelledby="top-h" className="space-y-3">
        <h2 id="top-h" className="text-base font-semibold" style={{ color: "var(--rad-tx)" }}>
          {ar ? "الأكثر كلفة" : "Costliest"}
        </h2>
        {r.top.length === 0 ? (
          <Card>
            <p className="text-sm" style={{ color: "var(--rad-tx2)" }}>
              {ar ? "لا استعلامات بطيئة. القاعدة بصحة جيدة." : "No slow queries. The database is healthy."}
            </p>
          </Card>
        ) : (
          <Card padded={false} className="overflow-x-auto">
            <table className="rad-diag__table">
              <thead>
                <tr>
                  <th scope="col">{ar ? "المرات" : "Count"}</th>
                  <th scope="col">{ar ? "المتوسط" : "Avg"}</th>
                  <th scope="col">{ar ? "الأقصى" : "Max"}</th>
                  <th scope="col">{ar ? "آخر مرة" : "Last"}</th>
                  <th scope="col">SQL</th>
                </tr>
              </thead>
              <tbody>
                {r.top.map((q) => (
                  <tr key={q.sql}>
                    <td className="rad-num">{q.count}</td>
                    <td className="rad-num">{q.avgMs} ms</td>
                    <td className="rad-num">{q.maxMs} ms</td>
                    <td>{formatRelative(new Date(q.lastAt), locale)}</td>
                    <td>
                      <code dir="ltr" className="rad-diag__sql">
                        {q.sql}
                      </code>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        )}
      </section>
    </>
  );
}
