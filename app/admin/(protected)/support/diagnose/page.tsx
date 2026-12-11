import Link from "next/link";
import { Lock } from "lucide-react";
import { Card, Pill } from "@/components/ui-kit";
import { ConfirmSubmit } from "@/components/admin/support/confirm-submit";
import { giveBackCancelledOrderAction, releaseExpiredHoldsNowAction, rescanMediaAction } from "@/app/support-diagnose-actions";
import { requireAdminSessionOrRedirect } from "@/lib/auth/admin-session";
import { prisma } from "@/lib/db/prisma";
import { formatDate, formatRelative } from "@/lib/i18n/format";
import { getRequestDictionary } from "@/lib/i18n/server";
import { backupStatus, expiredHolds, mediaReport, productStock, stockAnomalies, stuckOrders, unreleasedCancelled } from "@/lib/ops/diagnostics";
import { bytes } from "@/lib/ops/system";
import { getAdminRole } from "@/lib/staff/roles";
import { cn } from "@/lib/utils";
import { DiagnoseExtraTabs, EXTRA_TABS, type ExtraTab } from "./extra-tabs";

export const dynamic = "force-dynamic";

const BASE_TABS = ["stuck", "stock", "media", "backups"] as const;
type BaseTab = (typeof BASE_TABS)[number];
type Tab = BaseTab | ExtraTab;

function Section({ id, title, how, children }: { id: string; title: string; how?: string; children: React.ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-h`} className="space-y-3">
      <header className="rad-con__sec-head">
        <h2 id={`${id}-h`} className="text-base font-semibold" style={{ color: "var(--rad-tx)" }}>
          {title}
        </h2>
        {how ? <p className="rad-con__how">{how}</p> : null}
      </header>
      {children}
    </section>
  );
}

function Empty({ children }: { children: React.ReactNode }) {
  return (
    <Card>
      <p className="text-sm" style={{ color: "var(--rad-tx2)" }}>
        {children}
      </p>
    </Card>
  );
}

/**
 * Support's diagnosis bench: what is stuck, why a stock number is what it is,
 * broken or heavy media, the real state of backups, plus the restore bin and
 * slow queries. Reads first; every fix is one record at a time and audited.
 */
export default async function SupportDiagnosePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const session = await requireAdminSessionOrRedirect();
  const { locale } = await getRequestDictionary();
  const ar = locale === "ar";
  if ((await getAdminRole(session.sub)) !== "support") {
    return (
      <Card>
        <p className="flex items-center gap-2 text-sm" style={{ color: "var(--rad-tx2)" }}>
          <Lock className="size-4" strokeWidth={1.5} aria-hidden />
          {ar ? "هذه الصفحة للدعم الفني فقط." : "Support only."}
        </p>
      </Card>
    );
  }
  const sp = await searchParams;
  const str = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : "");
  const allTabs: readonly Tab[] = [...BASE_TABS, ...EXTRA_TABS];
  const tab: Tab = (allTabs as readonly string[]).includes(str("tab")) ? (str("tab") as Tab) : "stuck";
  const now = new Date();

  const labels: Record<Tab, string> = {
    stuck: ar ? "العالق" : "Stuck",
    stock: ar ? "المخزون" : "Stock",
    media: ar ? "الصور" : "Media",
    backups: ar ? "النسخ الاحتياطي" : "Backups",
    restore: ar ? "سلة الاستعادة" : "Restore bin",
    perf: ar ? "البطء" : "Slowness",
  };

  return (
    <section className="space-y-5 pb-16" data-support-diagnose="">
      <header className="rad-phead">
        <div className="min-w-0">
          <p className="text-xs" style={{ color: "var(--rad-tx3)" }}>
            <Link href="/admin/support" style={{ color: "var(--rad-ac)" }}>
              {ar ? "لوحة الدعم" : "Support console"}
            </Link>
          </p>
          <h1>{ar ? "التشخيص" : "Diagnose"}</h1>
          <p>
            {ar
              ? "افحص قبل أن تصلح. كل إصلاح هنا لسجل واحد، ويُكتب في سجل الأمان."
              : "Look before you fix. Every fix here touches one record and is written to the security log."}
          </p>
        </div>
      </header>

      <nav className="rad-seg inline-flex max-w-full flex-wrap" aria-label={ar ? "أقسام التشخيص" : "Diagnose sections"}>
        {allTabs.map((t) => (
          <Link key={t} href={`?tab=${t}`} aria-current={tab === t ? "page" : undefined} className={cn(tab === t && "rad-on")} prefetch={false}>
            {labels[t]}
          </Link>
        ))}
      </nav>

      {tab === "stuck" ? await StuckTab({ ar, locale, now }) : null}
      {tab === "stock" ? await StockTab({ ar, locale, q: str("q") }) : null}
      {tab === "media" ? await MediaTab({ ar }) : null}
      {tab === "backups" ? await BackupsTab({ ar, locale, now }) : null}
      {tab === "restore" || tab === "perf" ? <DiagnoseExtraTabs tab={tab} ar={ar} locale={locale} result={str("r") || undefined} /> : null}
    </section>
  );
}

async function StuckTab({ ar, locale, now }: { ar: boolean; locale: "ar" | "en"; now: Date }) {
  const [rows, holds] = await Promise.all([stuckOrders(now), expiredHolds(now)]);
  const kind = { retail: ar ? "تجزئة" : "Retail", wholesale: ar ? "جملة" : "Wholesale", deal: ar ? "صفقة" : "Deal" };
  const pendingHolds = holds.retail + holds.wholesale;
  return (
    <div className="space-y-6">
      <Section
        id="holds"
        title={ar ? "حجوزات انتهت ولم تُحرَّر" : "Expired holds not released"}
        how={
          ar
            ? "طلبات تجاوزت مدة تعليق المخزون ولم تُدفع. المتجر يحرّرها حين يفتح أحدٌ الكتالوج؛ هذا الزر يشغّل التحرير الآن."
            : "Orders past their hold hour and unpaid. The shop releases them when someone opens the catalog; this runs it now."
        }
      >
        <Card className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm" style={{ color: "var(--rad-tx)" }}>
            {pendingHolds === 0
              ? ar
                ? "لا شيء معلّق."
                : "Nothing waiting."
              : ar
                ? `${holds.retail} تجزئة · ${holds.wholesale} جملة`
                : `${holds.retail} retail · ${holds.wholesale} wholesale`}
          </p>
          {pendingHolds > 0 ? (
            <form action={releaseExpiredHoldsNowAction}>
              <ConfirmSubmit
                className="rad-btn rad-pri rad-sm"
                message={ar ? "ستُلغى هذه الطلبات وتعود قطعها للمخزون. متابعة؟" : "These orders will be cancelled and their pieces returned. Continue?"}
              >
                {ar ? "حرّر الآن" : "Release now"}
              </ConfirmSubmit>
            </form>
          ) : null}
        </Card>
      </Section>

      <Section
        id="stuck"
        title={ar ? "طلبات لم يلمسها أحد" : "Orders nobody has touched"}
        how={ar ? "تجزئة وجملة مفتوحة منذ ٣ أيام بلا تغيير، وصفقات منذ ٧ أيام. الأقدم أولاً." : "Retail and wholesale open with no change for 3 days, deals for 7. Oldest first."}
      >
        {rows.length === 0 ? (
          <Empty>{ar ? "لا طلبات عالقة." : "Nothing is stuck."}</Empty>
        ) : (
          <Card padded={false} className="overflow-hidden">
            <ul className="rad-diag__list">
              {rows.map((r) => (
                <li key={`${r.kind}-${r.id}`}>
                  <Pill tone={r.kind === "deal" ? "info" : "warn"}>{kind[r.kind]}</Pill>
                  <Link href={r.href} prefetch={false} className="rad-diag__ref">
                    <bdi dir="ltr">{r.reference}</bdi>
                  </Link>
                  <span className="rad-diag__muted">{r.who}</span>
                  <bdi dir="ltr" className="rad-diag__mono">
                    {r.status}
                  </bdi>
                  <span className="rad-diag__muted">{formatRelative(r.updatedAt, locale)}</span>
                </li>
              ))}
            </ul>
          </Card>
        )}
      </Section>
    </div>
  );
}

async function StockTab({ ar, locale, q }: { ar: boolean; locale: "ar" | "en"; q: string }) {
  const [view, leaks, anomalies] = await Promise.all([productStock(q), unreleasedCancelled(), stockAnomalies()]);
  const admins = view?.movements.some((m) => m.adminId)
    ? new Map((await prisma.adminUser.findMany({ select: { id: true, name: true } })).map((a) => [a.id, a.name]))
    : new Map<string, string>();
  const reason: Record<string, string> = ar
    ? { reserve: "حجز لطلب", release: "إرجاع للمخزون", manual: "تعديل يدوي (المخزون)", product_edit: "تعديل من نموذج المنتج", support_give_back: "إرجاع بواسطة الدعم" }
    : { reserve: "Reserved", release: "Given back", manual: "Manual (inventory)", product_edit: "Product form edit", support_give_back: "Given back by support" };
  const pool: Record<string, string> = ar ? { retail: "تجزئة", offer: "عرض الجملة", held: "محجوز يدوياً" } : { retail: "Retail", offer: "Wholesale offer", held: "Held" };
  return (
    <div className="space-y-6">
      <Section
        id="lookup"
        title={ar ? "لماذا هذا الرقم؟" : "Why this number?"}
        how={
          ar
            ? "ابحث بالاسم أو رقم الموديل أو الرابط. ترى الأكوام الثلاثة، وما تحجزه الطلبات المفتوحة، وكل حركة سُجّلت (السجل يبدأ من تاريخ هذا التحديث)."
            : "Search by name, model number or slug. See the three piles, what open orders hold, and every recorded movement (the ledger starts with this update)."
        }
      >
        <form className="flex flex-wrap gap-2" role="search">
          <input type="hidden" name="tab" value="stock" />
          <input name="q" defaultValue={q} className="rad-inp h-10 min-w-0 flex-1" placeholder={ar ? "اسم المنتج أو رقم الموديل" : "Product name or model number"} />
          <button type="submit" className="rad-btn rad-pri rad-sm">
            {ar ? "افحص" : "Check"}
          </button>
        </form>
        {q && !view ? <Empty>{ar ? "لا منتج بهذا الاسم." : "No product matches."}</Empty> : null}
        {view ? (
          <Card className="space-y-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <Link href={`/admin/products/${view.id}`} className="font-semibold" style={{ color: "var(--rad-ac)" }}>
                {view.nameAr}
              </Link>
              <Link href={`/admin/inventory`} className="text-xs" style={{ color: "var(--rad-ac)" }}>
                {ar ? "فتح المخزون" : "Open inventory"}
              </Link>
            </div>
            <dl className="rad-diag__stats">
              <div>
                <dt>{ar ? "متاح للتجزئة" : "Retail available"}</dt>
                <dd>{view.retail == null ? (ar ? "غير متتبَّع" : "untracked") : view.retail}</dd>
              </div>
              <div>
                <dt>{ar ? "عرض الجملة" : "Wholesale offer"}</dt>
                <dd>{view.offer}</dd>
              </div>
              <div>
                <dt>{ar ? "محجوز يدوياً" : "Held"}</dt>
                <dd>{view.held}</dd>
              </div>
              <div>
                <dt>{ar ? "في طلبات مفتوحة" : "In open orders"}</dt>
                <dd>{view.reservedRetail + view.reservedOffer}</dd>
              </div>
            </dl>
            {view.openOrders.length ? (
              <ul className="rad-diag__chips">
                {view.openOrders.map((o) => (
                  <li key={`${o.kind}-${o.id}`}>
                    <Link href={o.kind === "retail" ? `/admin/requests/${o.id}` : `/admin/wholesale/${o.id}`} prefetch={false}>
                      <bdi dir="ltr">{o.reference}</bdi> × {o.quantity}
                    </Link>
                  </li>
                ))}
              </ul>
            ) : null}
            <div>
              <h3 className="mb-2 text-sm font-semibold" style={{ color: "var(--rad-tx)" }}>
                {ar ? "الحركات" : "Movements"}
              </h3>
              {view.movements.length === 0 ? (
                <p className="text-sm" style={{ color: "var(--rad-tx3)" }}>
                  {ar ? "لا حركات مسجّلة بعد لهذا المنتج." : "No movements recorded for this product yet."}
                </p>
              ) : (
                <ol className="rad-diag__moves">
                  {view.movements.map((m) => (
                    <li key={m.id}>
                      <span className={cn("rad-diag__delta", m.delta > 0 ? "is-up" : "is-down")} dir="ltr">
                        {m.delta > 0 ? `+${m.delta}` : m.delta}
                      </span>
                      <span>{pool[m.pool] ?? m.pool}</span>
                      <span>{reason[m.reason] ?? m.reason}</span>
                      <span className="rad-diag__muted">
                        {m.refId ? (
                          <Link href={m.refType === "wholesale" ? `/admin/wholesale/${m.refId}` : `/admin/requests/${m.refId}`} prefetch={false}>
                            {ar ? "الطلب" : "order"}
                          </Link>
                        ) : m.adminId ? (
                          admins.get(m.adminId) ?? "—"
                        ) : (
                          ""
                        )}
                      </span>
                      <span className="rad-diag__muted">{m.after != null ? `→ ${m.after}` : ""}</span>
                      <time className="rad-diag__muted" dateTime={m.createdAt.toISOString()}>
                        {formatDate(m.createdAt, locale, { dateStyle: "short", timeStyle: "short" })}
                      </time>
                    </li>
                  ))}
                </ol>
              )}
            </div>
          </Card>
        ) : null}
      </Section>

      <Section
        id="leaks"
        title={ar ? "طلبات ملغاة لم تُرجع قطعها" : "Cancelled orders that kept their pieces"}
        how={
          ar
            ? "طلب أُلغي بعد بدء تتبّع المخزون ولم تعد قطعه. قبل الإرجاع تأكد أن المنتج كان متتبَّعاً وقت الطلب، فالإرجاع يزيد المخزون."
            : "Cancelled after stock tracking began, but the pieces never came back. Before giving back, check the product was tracked when ordered: it raises stock."
        }
      >
        {leaks.length === 0 ? (
          <Empty>{ar ? "لا شيء. كل طلب ملغى أرجع قطعه." : "None. Every cancelled order gave its pieces back."}</Empty>
        ) : (
          <Card padded={false} className="overflow-hidden">
            <ul className="rad-diag__list">
              {leaks.map((l) => (
                <li key={`${l.kind}-${l.id}`}>
                  <Link href={l.kind === "retail" ? `/admin/requests/${l.id}` : `/admin/wholesale/${l.id}`} prefetch={false} className="rad-diag__ref">
                    <bdi dir="ltr">{l.reference}</bdi>
                  </Link>
                  <span className="rad-diag__muted">{l.units.map((u) => `${u.name} × ${u.quantity}`).join("، ")}</span>
                  <span className="rad-diag__muted">{formatRelative(l.createdAt, locale)}</span>
                  <form action={giveBackCancelledOrderAction}>
                    <input type="hidden" name="kind" value={l.kind} />
                    <input type="hidden" name="id" value={l.id} />
                    <ConfirmSubmit
                      className="rad-btn rad-gh rad-sm"
                      message={ar ? `إرجاع قطع ${l.reference} للمخزون؟` : `Give the pieces of ${l.reference} back to stock?`}
                    >
                      {ar ? "أرجِع القطع" : "Give back"}
                    </ConfirmSubmit>
                  </form>
                </li>
              ))}
            </ul>
          </Card>
        )}
      </Section>

      {anomalies.length ? (
        <Section id="anomalies" title={ar ? "قيم مستحيلة" : "Impossible values"}>
          <Card padded={false} className="overflow-hidden">
            <ul className="rad-diag__list">
              {anomalies.map((p) => (
                <li key={p.id}>
                  <Link href={`/admin/products/${p.id}`} className="rad-diag__ref">
                    {p.nameAr}
                  </Link>
                  <span dir="ltr" className="rad-diag__mono">
                    retail {p.stockQuantity ?? "—"} · offer {p.stockOffer} · held {p.stockHeld}
                  </span>
                </li>
              ))}
            </ul>
          </Card>
        </Section>
      ) : null}
    </div>
  );
}

async function MediaTab({ ar }: { ar: boolean }) {
  const r = await mediaReport();
  return (
    <div className="space-y-6">
      <Card className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm" style={{ color: "var(--rad-tx)" }}>
          {ar
            ? `فُحص ${r.checked} ملفاً مرتبطاً بالمنتجات · ${r.missing.length} مفقود · ${r.heavy.length} ثقيل · ${r.orphans.length} غير مستخدم`
            : `${r.checked} product media checked · ${r.missing.length} missing · ${r.heavy.length} heavy · ${r.orphans.length} unused`}
        </p>
        <form action={rescanMediaAction}>
          <button type="submit" className="rad-btn rad-gh rad-sm">
            {ar ? "أعد الفحص" : "Re-scan"}
          </button>
        </form>
      </Card>
      <Section
        id="missing"
        title={ar ? "ملفات مفقودة" : "Missing files"}
        how={ar ? "صورة مسجّلة للمنتج لكن ملفها غير موجود، فتظهر مكسورة في المتجر. افتح المنتج وارفعها من جديد." : "A product image whose file is gone shows broken in the shop. Open the product and upload it again."}
      >
        {r.missing.length === 0 ? (
          <Empty>{ar ? "كل الصور موجودة." : "Every file is there."}</Empty>
        ) : (
          <Card padded={false} className="overflow-hidden">
            <ul className="rad-diag__list">
              {r.missing.map((m) => (
                <li key={`${m.imageId}-${m.field}`}>
                  <Link href={`/admin/products/${m.productId}`} className="rad-diag__ref">
                    {m.productName}
                  </Link>
                  <bdi dir="ltr" className="rad-diag__mono">
                    {m.path}
                  </bdi>
                  {m.field !== "path" ? <Pill tone="no">{m.field}</Pill> : null}
                </li>
              ))}
            </ul>
          </Card>
        )}
      </Section>
      <Section id="heavy" title={ar ? "ملفات ثقيلة (أكبر من ٢ م.ب)" : "Heavy files (over 2 MB)"} how={ar ? "تبطّئ المتجر على الجوال. أعد رفعها بحجم أصغر." : "They slow the shop on phones. Re-upload smaller."}>
        {r.heavy.length === 0 ? (
          <Empty>{ar ? "لا ملفات ثقيلة." : "No heavy files."}</Empty>
        ) : (
          <Card padded={false} className="overflow-hidden">
            <ul className="rad-diag__list">
              {r.heavy.map((h) => (
                <li key={h.path}>
                  <bdi dir="ltr" className="rad-diag__mono">
                    {h.path}
                  </bdi>
                  <span className="rad-diag__muted">{bytes(h.bytes, ar)}</span>
                </li>
              ))}
            </ul>
          </Card>
        )}
      </Section>
      <Section
        id="orphans"
        title={ar ? "ملفات منتجات غير مستخدمة" : "Unused product files"}
        how={
          ar
            ? `ملفات في مجلدات المنتجات لا يشير إليها أي سجل (${bytes(r.orphanBytes, ar)}). لا تُحذف من هنا؛ تُراجع وتُحذف على الخادم بعد نسخة احتياطية.`
            : `Files in product folders that no record points to (${bytes(r.orphanBytes, ar)}). Not deleted from here; review and remove on the server after a backup.`
        }
      >
        {r.orphans.length === 0 ? (
          <Empty>{ar ? "لا ملفات يتيمة." : "No unused files."}</Empty>
        ) : (
          <Card padded={false} className="overflow-hidden">
            <ul className="rad-diag__list">
              {r.orphans.map((o) => (
                <li key={o.path}>
                  <bdi dir="ltr" className="rad-diag__mono">
                    {o.path}
                  </bdi>
                  <span className="rad-diag__muted">{bytes(o.bytes, ar)}</span>
                </li>
              ))}
            </ul>
          </Card>
        )}
      </Section>
    </div>
  );
}

async function BackupsTab({ ar, locale, now }: { ar: boolean; locale: "ar" | "en"; now: Date }) {
  const b = await backupStatus();
  const latest = b.entries[0];
  const ageH = latest ? (now.getTime() - latest.at.getTime()) / 3_600_000 : null;
  const tone = !b.visible || ageH == null ? "warn" : ageH > 30 || (latest?.dbBytes ?? 0) < 10_000 ? "err" : "ok";
  return (
    <div className="space-y-6">
      <Card className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <Pill tone={tone}>
            {tone === "ok" ? (ar ? "سليمة" : "Healthy") : tone === "err" ? (ar ? "تحتاج تدخلاً" : "Needs attention") : ar ? "غير مرئية" : "Not visible"}
          </Pill>
          {latest ? (
            <span className="text-sm" style={{ color: "var(--rad-tx)" }}>
              {ar ? "آخر نسخة" : "Latest"} {formatRelative(latest.at, locale)} · {ar ? "قاعدة البيانات" : "database"} {bytes(latest.dbBytes, ar)}
              {latest.hasUploads ? (ar ? " · مع الصور" : " · with media") : ar ? " · بلا صور" : " · no media"}
            </span>
          ) : null}
        </div>
        {b.lastRun ? (
          <p className="text-sm" style={{ color: b.lastRun.ok ? "var(--rad-tx2)" : "var(--rad-err)" }}>
            {ar ? "آخر تشغيل لخدمة النسخ:" : "Last backup run:"} <bdi dir="ltr">{b.lastRun.at}</bdi> ·{" "}
            {b.lastRun.ok ? (ar ? "نجح" : "succeeded") : ar ? `فشل: ${b.lastRun.message ?? ""}` : `failed: ${b.lastRun.message ?? ""}`}
          </p>
        ) : null}
        <p className="text-sm" style={{ color: "var(--rad-tx2)" }}>
          {b.offsiteConfigured
            ? ar
              ? "النسخ خارج الخادم: مضبوطة (تحقق من آخر مزامنة على الخادم)."
              : "Off-site copy: configured (check the last sync on the server)."
            : ar
              ? "النسخ خارج الخادم غير مضبوطة: كل النسخ على نفس الخادم. إن تعطّل القرص تضيع معه."
              : "No off-site copy: every backup sits on the same server. A dead disk takes them too."}
        </p>
        <p className="rad-con__how">
          {ar
            ? "الاستعادة لا تتم من المتصفح عمداً. اتبع docs/handover/RUNBOOKS/backup-restore.md على الخادم، وجرّب الاستعادة شهرياً بـ npm run test:d2-restore."
            : "Restores are deliberately not done from the browser. Follow docs/handover/RUNBOOKS/backup-restore.md on the server, and rehearse monthly with npm run test:d2-restore."}
        </p>
      </Card>
      {b.entries.length ? (
        <Card padded={false} className="overflow-hidden">
          <ul className="rad-diag__list">
            {b.entries.map((e) => (
              <li key={e.name}>
                <bdi dir="ltr" className="rad-diag__mono">
                  {e.name}
                </bdi>
                <span className="rad-diag__muted">{formatDate(e.at, locale, { dateStyle: "medium", timeStyle: "short" })}</span>
                <span className={cn("rad-diag__muted", (e.dbBytes ?? 0) < 10_000 && "is-bad")}>{bytes(e.dbBytes, ar)}</span>
                {e.hasUploads ? null : <Pill tone="warn">{ar ? "بلا صور" : "no media"}</Pill>}
              </li>
            ))}
          </ul>
        </Card>
      ) : null}
    </div>
  );
}
