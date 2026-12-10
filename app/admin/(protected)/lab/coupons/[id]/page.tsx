import Link from "next/link";
import { notFound } from "next/navigation";
import { Palette, Printer } from "lucide-react";
import { CouponCard, artFromCampaign } from "@/components/coupons/coupon-art";
import { AssignPanel, CampaignForm, CodesPanel, TransitionBar } from "@/components/coupons/lab/forms";
import { revokeAssignmentAction } from "@/app/admin/(protected)/lab/coupons/actions";
import { loadScopeOptions, toLocalInput } from "@/app/admin/(protected)/lab/coupons/scope-options";
import { prisma } from "@/lib/db/prisma";
import { LABELS } from "@/lib/coupons/constants";
import { maskPhone } from "@/lib/coupons/phone";
import { campaignState } from "@/lib/coupons/service";

const EVENT: Record<string, string> = {
  created: "أُنشئت",
  edited: "عُدّلت",
  submitted: "أُرسلت للاعتماد",
  approved: "اعتُمدت",
  rejected: "رُفضت",
  paused: "أُوقفت",
  resumed: "استُؤنفت",
  archived: "أُرشفت",
  codes: "أكواد جديدة",
  assigned: "إسناد أرقام",
  unassigned: "سحب إسناد",
  redeemed: "استُخدمت في طلب",
  confirmed: "تأكد الاستخدام",
  released: "أُعيد الاستخدام",
};

const dt = (d: Date) =>
  new Intl.DateTimeFormat("ar-SY-u-nu-latn", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Damascus" }).format(d);

export default async function CouponDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const c = await prisma.couponCampaign.findUnique({
    where: { id },
    include: {
      codes: { orderBy: { serial: "asc" }, take: 60 },
      assignments: { orderBy: { createdAt: "desc" }, take: 100 },
      redemptions: { orderBy: { createdAt: "desc" }, take: 50 },
      events: { orderBy: { createdAt: "desc" }, take: 40 },
      _count: { select: { codes: true, assignments: true } },
    },
  });
  if (!c) notFound();
  const state = campaignState(c);
  const shared = c.codes.find((k) => !k.phoneKey) ?? c.codes[0];
  const value = Number(c.value);
  const maxDiscount = c.maxDiscount == null ? null : Number(c.maxDiscount);
  const art = artFromCampaign({ ...c, value, maxDiscount }, { code: shared?.code ?? "RAREOUD27", serial: shared?.serial }, "ar", "https://rareoud.com");
  const { categories, products } = await loadScopeOptions();
  const codeById = new Map(c.codes.map((k) => [k.id, k.code]));
  const confirmed = c.redemptions.filter((r) => r.status === "confirmed");
  const held = c.redemptions.filter((r) => r.status === "held");

  return (
    <>
      <header className="rad-phead flex-wrap">
        <div>
          <Link href="/admin/lab/coupons" className="text-sm text-[color:var(--rad-tx2)]">
            ← مركز الكوبونات
          </Link>
          <h1 className="flex flex-wrap items-center gap-3">
            {c.name}
            <span className="rad-pill rad-p-new">{LABELS.state[state].ar}</span>
          </h1>
          {c.rejectReason && c.status === "rejected" ? <p>سبب الرفض: {c.rejectReason}</p> : null}
        </div>
        <TransitionBar id={c.id} status={c.status} />
      </header>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,560px)_minmax(0,1fr)]">
        <div className="space-y-3">
          <div className={`cl-stage ${c.theme === "ivory" ? "is-light" : ""}`}>
            <CouponCard d={art} id="detail" />
          </div>
          <div className="flex flex-wrap gap-2">
            <Link href={`/admin/lab/coupons/${c.id}/studio`} className="rad-btn rad-pri">
              <Palette size={16} strokeWidth={1.5} aria-hidden />
              استوديو التصدير
            </Link>
            <Link href={`/admin/lab/coupons/${c.id}/studio?print=1`} className="rad-btn rad-gh">
              <Printer size={16} strokeWidth={1.5} aria-hidden />
              ورقة طباعة
            </Link>
          </div>
        </div>
        <section className="rad-card cl-sec">
          <h2>الأرقام</h2>
          <div className="cl-kpis !grid-cols-2 sm:!grid-cols-4 mt-3">
            {[
              ["استخدامات", `${c.usedCount}${c.usageLimit ? ` / ${c.usageLimit}` : ""}`],
              ["مؤكدة", confirmed.length],
              ["محجوزة بطلبات مفتوحة", held.length],
              ["خصم مؤكد $", confirmed.reduce((s, r) => s + Number(r.discountAmount), 0).toFixed(0)],
            ].map(([l, v]) => (
              <div key={String(l)} className="rad-card cl-kpi">
                <span>{l}</span>
                <b dir="ltr">{v}</b>
              </div>
            ))}
          </div>
          <dl className="mt-4 grid grid-cols-2 gap-x-6 gap-y-2 text-sm">
            <dt className="text-[color:var(--rad-tx2)]">النوع</dt>
            <dd>{LABELS.type[c.type as keyof typeof LABELS.type]?.ar} {c.type !== "free_shipping" ? <bdi dir="ltr">{c.type === "percent" ? `${value}%` : `$${value}`}</bdi> : null}</dd>
            <dt className="text-[color:var(--rad-tx2)]">من يستخدمه</dt>
            <dd>{c.eligibility === "assigned" ? "أرقام محددة فقط" : "كل من يملك الكود"} · {c.perPhoneLimit} لكل رقم</dd>
            <dt className="text-[color:var(--rad-tx2)]">النطاق</dt>
            <dd>{LABELS.scope[c.scope as keyof typeof LABELS.scope]?.ar}{c.excludeSale ? " · بلا المخفّض" : ""}</dd>
            <dt className="text-[color:var(--rad-tx2)]">الفترة</dt>
            <dd>{c.startsAt ? dt(c.startsAt) : "فوراً"} ← {c.endsAt ? dt(c.endsAt) : "بلا نهاية"}</dd>
            {c.approvedAt ? (
              <>
                <dt className="text-[color:var(--rad-tx2)]">الاعتماد</dt>
                <dd>{dt(c.approvedAt)} · اعتماد مختبر</dd>
              </>
            ) : null}
          </dl>
        </section>
      </div>

      <section className="rad-card cl-sec">
        <h2>إسناد الكوبون لأرقام الهواتف</h2>
        <p>الرقم هو هوية العميل. كود شخصي يعمل لصاحب الرقم وحده؛ أو اجعل الكود المشترك محصوراً بهذه الأرقام.</p>
        <div className="grid gap-6 xl:grid-cols-2">
          <AssignPanel id={c.id} />
          <div className="overflow-x-auto">
            <table className="cl-table">
              <thead>
                <tr>
                  <th>الرقم</th>
                  <th>الكود</th>
                  <th>المصدر</th>
                  <th>ملاحظة</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {c.assignments.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="text-[color:var(--rad-tx2)]">لا أرقام بعد.</td>
                  </tr>
                ) : (
                  c.assignments.map((a) => (
                    <tr key={a.id} className={a.revokedAt ? "opacity-50" : ""}>
                      <td dir="ltr">{maskPhone(a.phoneDisplay)}</td>
                      <td className="cl-code" dir="ltr">{a.codeId ? codeById.get(a.codeId) ?? "…" : "مشترك"}</td>
                      <td>{a.source === "drop" ? "صندوق" : a.source === "bulk" ? "دفعة" : "يدوي"}{a.customerId ? " · عميل معروف" : ""}</td>
                      <td>{a.note}</td>
                      <td>
                        {a.revokedAt ? (
                          "مسحوب"
                        ) : (
                          <form action={revokeAssignmentAction}>
                            <input type="hidden" name="id" value={c.id} />
                            <input type="hidden" name="assignmentId" value={a.id} />
                            <button className="rad-btn rad-sm rad-gh">سحب</button>
                          </form>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
            <p className="mt-2 text-xs text-[color:var(--rad-tx3)]">تظهر الأرقام مقنّعة. المجموع: {c._count.assignments}.</p>
          </div>
        </div>
      </section>

      <section className="rad-card cl-sec">
        <h2>الأكواد</h2>
        <p>كود مشترك واحد للحملات العامة، أو دفعة أكواد فريدة للطباعة والتوزيع.</p>
        <CodesPanel id={c.id} />
        <div className="mt-4 flex flex-wrap gap-2">
          {c.codes.map((k) => (
            <span key={k.id} className={`rad-pill ${k.revokedAt ? "rad-p-no line-through" : k.maxUses != null && k.usedCount >= k.maxUses ? "rad-p-no" : "rad-p-new"}`}>
              <bdi dir="ltr" className="cl-code">{k.code}</bdi>
              {k.phoneKey ? " · شخصي" : ""}
            </span>
          ))}
          {c._count.codes > c.codes.length ? <span className="text-xs text-[color:var(--rad-tx2)]">و{c._count.codes - c.codes.length} أخرى</span> : null}
        </div>
      </section>

      <div className="grid gap-6 xl:grid-cols-2">
        <section className="rad-card cl-sec">
          <h2>الاستخدام في الطلبات</h2>
          <table className="cl-table mt-3">
            <thead>
              <tr>
                <th>التاريخ</th>
                <th>الرقم</th>
                <th>الخصم</th>
                <th>الحالة</th>
              </tr>
            </thead>
            <tbody>
              {c.redemptions.length === 0 ? (
                <tr>
                  <td colSpan={4} className="text-[color:var(--rad-tx2)]">لم يُستخدم بعد.</td>
                </tr>
              ) : (
                c.redemptions.map((r) => (
                  <tr key={r.id}>
                    <td>{dt(r.createdAt)}</td>
                    <td dir="ltr">…{r.phoneKey.slice(-3)}</td>
                    <td dir="ltr">{Number(r.discountAmount).toFixed(2)} {r.currency}</td>
                    <td>
                      <span className={`rad-pill ${r.status === "confirmed" ? "rad-p-ok" : r.status === "held" ? "rad-p-warn" : "rad-p-no"}`}>
                        {r.status === "confirmed" ? "مؤكد" : r.status === "held" ? "محجوز" : "أُعيد"}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </section>
        <section className="rad-card cl-sec">
          <h2>السجل</h2>
          <ol className="cl-timeline mt-3">
            {c.events.map((e) => (
              <li key={e.id}>
                <b>{EVENT[e.type] ?? e.type}</b>
                {e.note ? <span className="text-[color:var(--rad-tx2)]"> — {e.note}</span> : null}
                <div className="text-xs text-[color:var(--rad-tx3)]">{dt(e.createdAt)}</div>
              </li>
            ))}
          </ol>
        </section>
      </div>

      {c.status !== "archived" ? (
        <details className="rad-card cl-sec">
          <summary className="cursor-pointer font-semibold">تعديل الحملة</summary>
          <div className="mt-5">
            <CampaignForm
              categories={categories}
              products={products}
              initial={{
                id: c.id,
                name: c.name,
                category: c.category,
                type: c.type,
                value,
                maxDiscount,
                minSubtotal: c.minSubtotal == null ? null : Number(c.minSubtotal),
                scope: c.scope,
                scopeIds: c.scopeIds,
                excludeSale: c.excludeSale,
                eligibility: c.eligibility,
                usageLimit: c.usageLimit,
                perPhoneLimit: c.perPhoneLimit,
                startsAt: toLocalInput(c.startsAt),
                endsAt: toLocalInput(c.endsAt),
                template: c.template,
                theme: c.theme,
                headlineAr: c.headlineAr,
                headlineEn: c.headlineEn,
                sublineAr: c.sublineAr,
                sublineEn: c.sublineEn,
                internalNote: c.internalNote,
                listed: c.listed,
                previewCode: shared?.code,
              }}
            />
          </div>
        </details>
      ) : null}
    </>
  );
}
