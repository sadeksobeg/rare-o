import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { DropForm, PrizeForm } from "@/components/coupons/lab/drops-forms";
import { SeedSeasonButton } from "@/components/coupons/lab/forms";
import { rehearseDropAction, setDropStatusAction, updatePrizeAction } from "@/app/admin/(protected)/lab/coupons/actions";
import { prisma } from "@/lib/db/prisma";
import { LABELS, type DropRarity } from "@/lib/coupons/constants";
import { dropState } from "@/lib/coupons/drops";

const dt = (d: Date) =>
  new Intl.DateTimeFormat("ar-SY-u-nu-latn", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Damascus" }).format(d);

const STATE = { live: ["مفتوح الآن", "rad-p-ok"], upcoming: ["قادم", "rad-p-new"], ended: ["انتهى", "rad-p-no"], soldout: ["نفدت", "rad-p-warn"] } as const;

export default async function DropsLabPage() {
  const [drops, campaigns] = await Promise.all([
    prisma.dropCampaign.findMany({
      where: { status: { not: "archived" } },
      orderBy: [{ startsAt: "asc" }],
      include: { prizes: { orderBy: { sortOrder: "asc" }, include: { campaign: { select: { name: true } } } }, _count: { select: { claims: true } } },
    }),
    prisma.couponCampaign.findMany({ where: { status: { in: ["active", "draft", "pending"] } }, select: { id: true, name: true }, orderBy: { createdAt: "desc" } }),
  ]);
  return (
    <>
      <header className="cl-hero">
        <Link href="/admin/lab/coupons" className="text-sm text-[color:var(--plum-200)]">← مركز الكوبونات</Link>
        <h1 className="mt-2">الخزائن والدروبات</h1>
        <p>
          كل دروب نافذة زمنية بجوائز موزونة وكمية لكل جائزة. يفتح كل رقم هاتف صندوقاً واحداً في كل دروب، والسحب يتم على الخادم.
          النِّسب المعلنة في الصفحة تُحسب من الأوزان هنا.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link href="/lab/newyear" target="_blank" className="rad-btn rad-pri">
            <ExternalLink size={16} strokeWidth={1.5} aria-hidden />
            افتح صفحة رأس السنة المخفية
          </Link>
        </div>
      </header>

      {drops.length === 0 ? (
        <section className="rad-card cl-sec flex flex-wrap items-center justify-between gap-4">
          <p className="text-sm text-[color:var(--rad-tx2)]">لا دروبات بعد. جهّز الموسم بنقرة، أو أضف دروباً يدوياً بالأسفل.</p>
          <SeedSeasonButton />
        </section>
      ) : null}

      {drops.map((d) => {
        const total = d.prizes.reduce((s, p) => s + p.stock, 0);
        const claimed = d.prizes.reduce((s, p) => s + p.claimed, 0);
        const weights = d.prizes.reduce((s, p) => s + p.weight, 0) || 1;
        const st = dropState(d, total - claimed);
        return (
          <section key={d.id} className="rad-card cl-sec space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="flex flex-wrap items-center gap-2">
                  {d.titleAr}
                  <span className={`rad-pill ${STATE[st][1]}`}>{STATE[st][0]}</span>
                  {d.status === "draft" ? <span className="rad-pill rad-p-no">مسودة</span> : null}
                </h2>
                <p className="text-sm text-[color:var(--rad-tx2)]">
                  {dt(d.startsAt)} ← {dt(d.endsAt)} · <bdi dir="ltr">{d.slug}</bdi> · فُتح <bdi dir="ltr">{d._count.claims}</bdi> صندوقاً من{" "}
                  <bdi dir="ltr">{total}</bdi>
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <form action={setDropStatusAction}>
                  <input type="hidden" name="dropId" value={d.id} />
                  <input type="hidden" name="status" value={d.status === "live" ? "draft" : "live"} />
                  <button className="rad-btn rad-sm rad-gh">{d.status === "live" ? "اجعله مسودة" : "فعّله في موعده"}</button>
                </form>
                <form action={rehearseDropAction}>
                  <input type="hidden" name="dropId" value={d.id} />
                  <button className="rad-btn rad-sm rad-pri" title="يفتح الدروب الآن لساعة واحدة للتجربة داخل المختبر">بروفة الآن (ساعة)</button>
                </form>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="cl-table">
                <thead>
                  <tr>
                    <th>الندرة</th>
                    <th>الجائزة</th>
                    <th>الكوبون</th>
                    <th>الاحتمال</th>
                    <th>الوزن · الكمية</th>
                    <th>فُتح</th>
                  </tr>
                </thead>
                <tbody>
                  {d.prizes.map((p) => (
                    <tr key={p.id}>
                      <td><span className={`cl-rarity cl-r-${p.rarity}`}>{LABELS.rarity[p.rarity as DropRarity]?.ar ?? p.rarity}</span></td>
                      <td>{p.labelAr}</td>
                      <td className="text-[color:var(--rad-tx2)]">{p.campaign.name}</td>
                      <td dir="ltr">{((p.weight / weights) * 100).toFixed(1)}%</td>
                      <td>
                        <form action={updatePrizeAction} className="flex items-center gap-1.5">
                          <input type="hidden" name="prizeId" value={p.id} />
                          <input name="weight" defaultValue={p.weight} dir="ltr" aria-label="الوزن" className="h-8 w-16 rounded-md border border-[color:var(--rad-bd2)] bg-transparent px-2" />
                          <input name="stock" defaultValue={p.stock} dir="ltr" aria-label="الكمية" className="h-8 w-16 rounded-md border border-[color:var(--rad-bd2)] bg-transparent px-2" />
                          <button className="rad-btn rad-sm rad-gh">حفظ</button>
                        </form>
                      </td>
                      <td dir="ltr">{p.claimed}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <PrizeForm dropId={d.id} campaigns={campaigns} />
          </section>
        );
      })}

      <section className="rad-card cl-sec">
        <h2>دروب جديد</h2>
        <p>للمواسم القادمة (العيد، الذكرى السنوية…). يُضاف مسودة، ثم أضف جوائزه.</p>
        <DropForm />
      </section>
    </>
  );
}
