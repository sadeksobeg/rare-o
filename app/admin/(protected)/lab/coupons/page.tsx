import Link from "next/link";
import { Gift, Plus, Sparkles } from "lucide-react";
import { CouponCard, artFromCampaign } from "@/components/coupons/coupon-art";
import { PreviewLinkButton, SeedSeasonButton } from "@/components/coupons/lab/forms";
import { LABELS, type CouponLiveState } from "@/lib/coupons/constants";
import { centerOverview } from "@/lib/coupons/service";

const PILL: Record<CouponLiveState, string> = {
  draft: "rad-p-no",
  pending: "rad-p-warn",
  active: "rad-p-ok",
  paused: "rad-p-info",
  rejected: "rad-p-err",
  archived: "rad-p-no",
  scheduled: "rad-p-new",
  expired: "rad-p-no",
  exhausted: "rad-p-warn",
};

function valueLine(c: { type: string; value: unknown; maxDiscount: unknown }) {
  if (c.type === "free_shipping") return "شحن مجاني";
  if (c.type === "percent") return `${Number(c.value)}%${c.maxDiscount ? ` حتى ${Number(c.maxDiscount)}$` : ""}`;
  return `${Number(c.value)}$`;
}

export default async function CouponsLabPage() {
  const { rows, kpi } = await centerOverview();
  return (
    <>
      <header className="cl-hero">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <span className="cl-badge">مخفي · مختبر الدعم فقط</span>
            <h1 className="mt-3">مركز الكوبونات والهدايا</h1>
            <p>
              حملات بقواعد واضحة، أكواد مشتركة أو شخصية لكل رقم هاتف، وخزائن رأس السنة. كل شيء هنا يعمل فعلياً لكنه
              لا يظهر للمالك ولا للإدارة ولا للعملاء حتى الاعتماد.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link href="/admin/lab/coupons/new" className="rad-btn rad-pri">
              <Plus size={16} strokeWidth={1.5} aria-hidden />
              حملة جديدة
            </Link>
            <Link href="/admin/lab/coupons/drops" className="rad-btn rad-gh">
              <Gift size={16} strokeWidth={1.5} aria-hidden />
              الخزائن والدروبات
            </Link>
          </div>
        </div>
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <PreviewLinkButton />
        </div>
      </header>

      <div className="cl-kpis">
        {[
          ["حملات نشطة", kpi.active],
          ["استخدامات هذا الشهر", kpi.monthUses],
          ["تنتهي خلال 7 أيام", kpi.endingSoon],
          ["بانتظار الاعتماد", kpi.pending],
          ["خصومات مؤكدة $", kpi.granted.toLocaleString("en", { maximumFractionDigits: 0 })],
        ].map(([label, value]) => (
          <div key={String(label)} className="rad-card cl-kpi">
            <span>{label}</span>
            <b dir="ltr">{value}</b>
          </div>
        ))}
      </div>

      {rows.length === 0 ? (
        <section className="rad-card cl-sec flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="flex items-center gap-2">
              <Sparkles size={18} strokeWidth={1.5} aria-hidden /> ابدأ بموسم رأس السنة
            </h2>
            <p className="text-sm text-[color:var(--rad-tx2)]">
              ينشئ كوبون NEWYEAR27 العام، وأربع جوائز للخزائن، وأربعة دروبات (ليلة الميلاد، وداع 2026، منتصف الليل، أيام 2027
              الأولى) — كلها داخل المختبر.
            </p>
          </div>
          <SeedSeasonButton />
        </section>
      ) : (
        <div className="cl-grid">
          {rows.map((c) => {
            const code = c.codes[0];
            const art = artFromCampaign(
              { ...c, value: Number(c.value), maxDiscount: c.maxDiscount == null ? null : Number(c.maxDiscount) },
              { code: code?.code ?? "— — —", serial: code?.serial },
              "ar",
              null
            );
            const pct = c.usageLimit ? Math.min(100, Math.round((c.usedCount / c.usageLimit) * 100)) : null;
            return (
              <Link key={c.id} href={`/admin/lab/coupons/${c.id}`} className="rad-card cl-camp">
                <div className="cl-thumb">
                  <CouponCard d={art} id={`t-${c.id}`} />
                </div>
                <div className="space-y-3 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-semibold">{c.name}</h3>
                      <p className="text-xs text-[color:var(--rad-tx2)]">
                        {LABELS.category[c.category as keyof typeof LABELS.category]?.ar ?? c.category} · {valueLine(c)}
                      </p>
                    </div>
                    <span className={`rad-pill ${PILL[c.state]}`}>{LABELS.state[c.state].ar}</span>
                  </div>
                  <div className="flex items-center justify-between text-xs text-[color:var(--rad-tx2)]">
                    <span>
                      {c._count.codes} كود · {c._count.assignments} رقم مُسنَد
                    </span>
                    <span dir="ltr">
                      {c.usedCount}
                      {c.usageLimit ? ` / ${c.usageLimit}` : ""}
                    </span>
                  </div>
                  {pct != null ? (
                    <div className="cl-meter" aria-hidden>
                      <i style={{ width: `${pct}%` }} />
                    </div>
                  ) : null}
                </div>
              </Link>
            );
          })}
        </div>
      )}
      {rows.length ? (
        <section className="rad-card cl-sec flex flex-wrap items-center justify-between gap-4">
          <p className="text-sm text-[color:var(--rad-tx2)]">تجهيز موسم رأس السنة آمن للتكرار — لا يكرر ما أُنشئ مسبقاً.</p>
          <SeedSeasonButton />
        </section>
      ) : null}
    </>
  );
}
