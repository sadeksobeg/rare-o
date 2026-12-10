"use client";

import { useActionState, useMemo, useState, useTransition } from "react";
import { Check, Copy, Link2, Sparkles, Wand2 } from "lucide-react";
import { CouponCard, artFromCampaign } from "@/components/coupons/coupon-art";
import {
  COUPON_CATEGORIES,
  COUPON_TEMPLATES,
  COUPON_THEMES,
  LABELS,
} from "@/lib/coupons/constants";
import { controlClass } from "@/lib/ui/form-classes";
import { cn } from "@/lib/utils";
import {
  addCodeAction,
  assignPhonesAction,
  createPreviewLinkAction,
  generateCodesAction,
  saveCampaignAction,
  seedNewYearAction,
  transitionAction,
  type LabResult,
} from "@/app/admin/(protected)/lab/coupons/actions";

const init: LabResult = { ok: false };

function Msg({ r }: { r: LabResult }) {
  if (!r.message) return null;
  return (
    <p role="status" className={cn("cl-msg", !r.ok && "is-err")}>
      {r.message}
    </p>
  );
}

export function PreviewLinkButton() {
  const [url, setUrl] = useState("");
  const [copied, setCopied] = useState(false);
  const [pending, start] = useTransition();
  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        className="rad-btn rad-gh"
        disabled={pending}
        onClick={() =>
          start(async () => {
            const r = await createPreviewLinkAction();
            if (r.ok && typeof r.data === "string") setUrl(`${window.location.origin}${r.data}`);
          })
        }
      >
        <Link2 size={16} strokeWidth={1.5} aria-hidden />
        رابط معاينة سري (7 أيام)
      </button>
      {url ? (
        <button
          type="button"
          className="rad-btn rad-pri"
          onClick={async () => {
            await navigator.clipboard.writeText(url);
            setCopied(true);
          }}
        >
          {copied ? <Check size={16} strokeWidth={1.5} aria-hidden /> : <Copy size={16} strokeWidth={1.5} aria-hidden />}
          {copied ? "نُسخ" : "انسخ الرابط"}
        </button>
      ) : null}
    </div>
  );
}

export function SeedSeasonButton() {
  const [r, act, pending] = useActionState(async () => seedNewYearAction(), init);
  return (
    <form action={act} className="space-y-2">
      <button className="rad-btn rad-pri" disabled={pending}>
        <Wand2 size={16} strokeWidth={1.5} aria-hidden />
        {pending ? "جارٍ التجهيز…" : "جهّز موسم رأس السنة"}
      </button>
      <Msg r={r} />
    </form>
  );
}

type Opt = { id: string; label: string };

export type CampaignFormValues = {
  id?: string;
  name: string;
  category: string;
  type: string;
  value: number;
  maxDiscount: number | null;
  minSubtotal: number | null;
  scope: string;
  scopeIds: string[];
  excludeSale: boolean;
  eligibility: string;
  usageLimit: number | null;
  perPhoneLimit: number;
  startsAt: string;
  endsAt: string;
  template: string;
  theme: string;
  headlineAr: string;
  headlineEn: string;
  sublineAr: string;
  sublineEn: string;
  internalNote: string;
  listed: boolean;
  code?: string;
  previewCode?: string;
};

export function CampaignForm({ initial, categories, products }: { initial: CampaignFormValues; categories: Opt[]; products: Opt[] }) {
  const [r, act, pending] = useActionState(saveCampaignAction, init);
  const [v, setV] = useState(initial);
  const [lang, setLang] = useState<"ar" | "en">("ar");
  const set = <K extends keyof CampaignFormValues>(k: K, val: CampaignFormValues[K]) => setV((s) => ({ ...s, [k]: val }));
  const art = useMemo(
    () =>
      artFromCampaign(
        {
          type: v.type,
          value: Number(v.value) || 0,
          maxDiscount: v.maxDiscount,
          currency: "USD",
          endsAt: v.endsAt ? new Date(`${v.endsAt}:00+03:00`) : null,
          template: v.template,
          theme: v.theme,
          headlineAr: v.headlineAr,
          headlineEn: v.headlineEn,
          sublineAr: v.sublineAr,
          sublineEn: v.sublineEn,
        },
        { code: (v.code || v.previewCode || "RAREOUD27").toUpperCase(), serial: 101 },
        lang,
        "https://rareoud.com"
      ),
    [v, lang]
  );
  const scopeList = v.scope === "products" ? products : v.scope === "categories" ? categories : [];

  return (
    <form action={act} className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,480px)]">
      {v.id ? <input type="hidden" name="id" value={v.id} /> : null}
      <div className="space-y-5">
        <section className="rad-card cl-sec space-y-4">
          <h2>الأساس</h2>
          <label className="cl-field">
            <span>الاسم الداخلي</span>
            <input name="name" required className={controlClass} value={v.name} onChange={(e) => set("name", e.target.value)} />
            <small>لا يراه العميل.</small>
          </label>
          <div className="cl-field">
            <span>الفئة</span>
            <div className="cl-seg">
              {COUPON_CATEGORIES.map((c) => (
                <label key={c}>
                  <input type="radio" name="category" value={c} checked={v.category === c} onChange={() => set("category", c)} />
                  {LABELS.category[c].ar}
                </label>
              ))}
            </div>
          </div>
          {!v.id ? (
            <label className="cl-field">
              <span>الكود المشترك (اختياري)</span>
              <input name="code" dir="ltr" className={cn(controlClass, "cl-code uppercase")} value={v.code ?? ""} onChange={(e) => set("code", e.target.value.toUpperCase())} placeholder="NEWYEAR27" />
              <small>اتركه فارغاً إن كانت الأكواد ستُنشأ دفعة أو شخصية لكل رقم.</small>
            </label>
          ) : null}
        </section>

        <section className="rad-card cl-sec space-y-4">
          <h2>الخصم</h2>
          <div className="cl-seg">
            {(["percent", "fixed", "free_shipping"] as const).map((t) => (
              <label key={t}>
                <input type="radio" name="type" value={t} checked={v.type === t} onChange={() => set("type", t)} />
                {LABELS.type[t].ar}
              </label>
            ))}
          </div>
          {v.type !== "free_shipping" ? (
            <div className="grid gap-4 sm:grid-cols-3">
              <label className="cl-field">
                <span>{v.type === "percent" ? "النسبة %" : "المبلغ $"}</span>
                <input name="value" inputMode="decimal" dir="ltr" required className={controlClass} value={v.value || ""} onChange={(e) => set("value", Number(e.target.value))} />
              </label>
              {v.type === "percent" ? (
                <label className="cl-field">
                  <span>أقصى خصم $</span>
                  <input name="maxDiscount" inputMode="decimal" dir="ltr" className={controlClass} value={v.maxDiscount ?? ""} onChange={(e) => set("maxDiscount", e.target.value ? Number(e.target.value) : null)} />
                </label>
              ) : null}
              <label className="cl-field">
                <span>حد أدنى للسلة $</span>
                <input name="minSubtotal" inputMode="decimal" dir="ltr" className={controlClass} value={v.minSubtotal ?? ""} onChange={(e) => set("minSubtotal", e.target.value ? Number(e.target.value) : null)} />
              </label>
            </div>
          ) : (
            <label className="cl-field max-w-xs">
              <span>حد أدنى للسلة $</span>
              <input name="minSubtotal" inputMode="decimal" dir="ltr" className={controlClass} value={v.minSubtotal ?? ""} onChange={(e) => set("minSubtotal", e.target.value ? Number(e.target.value) : null)} />
            </label>
          )}
          <div className="cl-field">
            <span>النطاق</span>
            <div className="cl-seg">
              {(["all", "categories", "products"] as const).map((s) => (
                <label key={s}>
                  <input type="radio" name="scope" value={s} checked={v.scope === s} onChange={() => set("scope", s)} />
                  {LABELS.scope[s].ar}
                </label>
              ))}
            </div>
          </div>
          {scopeList.length ? (
            <div className="max-h-56 overflow-auto rounded-xl border border-[color:var(--rad-bd)] p-2">
              {scopeList.map((o) => (
                <label key={o.id} className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm hover:bg-[color:var(--rad-surface3)]">
                  <input
                    type="checkbox"
                    name="scopeIds"
                    value={o.id}
                    checked={v.scopeIds.includes(o.id)}
                    onChange={(e) => set("scopeIds", e.target.checked ? [...v.scopeIds, o.id] : v.scopeIds.filter((x) => x !== o.id))}
                  />
                  {o.label}
                </label>
              ))}
            </div>
          ) : null}
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" name="excludeSale" checked={v.excludeSale} onChange={(e) => set("excludeSale", e.target.checked)} />
            لا يُطبَّق على القطع المخفّضة أصلاً
          </label>
        </section>

        <section className="rad-card cl-sec space-y-4">
          <h2>من يستخدمه ومتى</h2>
          <div className="cl-seg">
            <label>
              <input type="radio" name="eligibility" value="everyone" checked={v.eligibility === "everyone"} onChange={() => set("eligibility", "everyone")} />
              كل من يملك الكود
            </label>
            <label>
              <input type="radio" name="eligibility" value="assigned" checked={v.eligibility === "assigned"} onChange={() => set("eligibility", "assigned")} />
              أرقام هواتف محددة فقط
            </label>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="cl-field">
              <span>إجمالي الاستخدامات</span>
              <input name="usageLimit" inputMode="numeric" dir="ltr" className={controlClass} value={v.usageLimit ?? ""} onChange={(e) => set("usageLimit", e.target.value ? Number(e.target.value) : null)} placeholder="بلا حد" />
            </label>
            <label className="cl-field">
              <span>لكل رقم هاتف</span>
              <input name="perPhoneLimit" inputMode="numeric" dir="ltr" className={controlClass} value={v.perPhoneLimit} onChange={(e) => set("perPhoneLimit", Number(e.target.value) || 1)} />
            </label>
            <label className="cl-field">
              <span>يبدأ (توقيت دمشق)</span>
              <input type="datetime-local" name="startsAt" dir="ltr" className={controlClass} value={v.startsAt} onChange={(e) => set("startsAt", e.target.value)} />
            </label>
            <label className="cl-field">
              <span>ينتهي (توقيت دمشق)</span>
              <input type="datetime-local" name="endsAt" dir="ltr" className={controlClass} value={v.endsAt} onChange={(e) => set("endsAt", e.target.value)} />
            </label>
          </div>
        </section>

        <section className="rad-card cl-sec space-y-4">
          <h2>التصميم والنصوص</h2>
          <div className="cl-field">
            <span>القالب</span>
            <div className="cl-seg">
              {COUPON_TEMPLATES.map((t) => (
                <label key={t}>
                  <input type="radio" name="template" value={t} checked={v.template === t} onChange={() => set("template", t)} />
                  {LABELS.template[t].ar}
                </label>
              ))}
            </div>
          </div>
          <div className="cl-field">
            <span>الثيم</span>
            <div className="cl-seg">
              {COUPON_THEMES.map((t) => (
                <label key={t}>
                  <input type="radio" name="theme" value={t} checked={v.theme === t} onChange={() => set("theme", t)} />
                  {LABELS.theme[t].ar}
                </label>
              ))}
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="cl-field">
              <span>العنوان (عربي)</span>
              <input name="headlineAr" maxLength={60} className={controlClass} value={v.headlineAr} onChange={(e) => set("headlineAr", e.target.value)} />
            </label>
            <label className="cl-field">
              <span>Headline (EN)</span>
              <input name="headlineEn" dir="ltr" maxLength={60} className={controlClass} value={v.headlineEn} onChange={(e) => set("headlineEn", e.target.value)} />
            </label>
            <label className="cl-field">
              <span>سطر فرعي (عربي)</span>
              <input name="sublineAr" maxLength={80} className={controlClass} value={v.sublineAr} onChange={(e) => set("sublineAr", e.target.value)} />
            </label>
            <label className="cl-field">
              <span>Subline (EN)</span>
              <input name="sublineEn" dir="ltr" maxLength={80} className={controlClass} value={v.sublineEn} onChange={(e) => set("sublineEn", e.target.value)} />
            </label>
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" name="listed" checked={v.listed} onChange={(e) => set("listed", e.target.checked)} />
            يظهر في صفحة العروض (بعد الإطلاق)
          </label>
          <label className="cl-field">
            <span>ملاحظة داخلية</span>
            <textarea name="internalNote" rows={2} className={controlClass} value={v.internalNote} onChange={(e) => set("internalNote", e.target.value)} />
          </label>
        </section>

        <div className="flex flex-wrap items-center gap-3">
          <button className="rad-btn rad-pri" disabled={pending}>
            <Sparkles size={16} strokeWidth={1.5} aria-hidden />
            {pending ? "جارٍ الحفظ…" : v.id ? "احفظ التعديلات" : "أنشئ المسودة"}
          </button>
          <Msg r={r} />
        </div>
      </div>

      <aside className="space-y-3">
        <div className={cn("cl-stage", v.theme === "ivory" && "is-light")}>
          <CouponCard d={art} id="live" />
        </div>
        <div className="cl-seg justify-center">
          <button type="button" aria-pressed={lang === "ar"} onClick={() => setLang("ar")}>عربي</button>
          <button type="button" aria-pressed={lang === "en"} onClick={() => setLang("en")}>English</button>
        </div>
      </aside>
    </form>
  );
}

export function TransitionBar({ id, status }: { id: string; status: string }) {
  const [r, act, pending] = useActionState(transitionAction, init);
  const [rejecting, setRejecting] = useState(false);
  const buttons: Array<{ a: string; label: string; cls: string; when: string[] }> = [
    { a: "submit", label: "أرسل للاعتماد", cls: "rad-gh", when: ["draft", "rejected"] },
    { a: "approve", label: "اعتماد مختبر", cls: "rad-pri", when: ["pending", "draft"] },
    { a: "pause", label: "إيقاف مؤقت", cls: "rad-gh", when: ["active"] },
    { a: "resume", label: "استئناف", cls: "rad-pri", when: ["paused"] },
    { a: "archive", label: "أرشفة", cls: "rad-gh", when: ["draft", "pending", "active", "paused", "rejected"] },
  ];
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        {buttons
          .filter((b) => b.when.includes(status))
          .map((b) => (
            <form key={b.a} action={act}>
              <input type="hidden" name="id" value={id} />
              <input type="hidden" name="action" value={b.a} />
              <button className={cn("rad-btn rad-sm", b.cls)} disabled={pending}>
                {b.label}
              </button>
            </form>
          ))}
        {status === "pending" ? (
          <button type="button" className="rad-btn rad-sm rad-gh" onClick={() => setRejecting((x) => !x)}>
            رفض…
          </button>
        ) : null}
      </div>
      {rejecting ? (
        <form action={act} className="flex flex-wrap gap-2">
          <input type="hidden" name="id" value={id} />
          <input type="hidden" name="action" value="reject" />
          <input name="note" required minLength={3} placeholder="سبب الرفض" className={cn(controlClass, "max-w-sm")} />
          <button className="rad-btn rad-sm rad-gh">تأكيد الرفض</button>
        </form>
      ) : null}
      <Msg r={r} />
    </div>
  );
}

export function CodesPanel({ id }: { id: string }) {
  const [r, act, pending] = useActionState(generateCodesAction, init);
  const [r2, act2, pending2] = useActionState(addCodeAction, init);
  const codes = Array.isArray(r.data) ? (r.data as string[]) : [];
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <form action={act2} className="space-y-2">
        <input type="hidden" name="id" value={id} />
        <label className="cl-field">
          <span>كود مشترك جديد</span>
          <input name="code" dir="ltr" required className={cn(controlClass, "cl-code uppercase")} placeholder="VIP2027" />
        </label>
        <button className="rad-btn rad-sm rad-gh" disabled={pending2}>أضف</button>
        <Msg r={r2} />
      </form>
      <form action={act} className="space-y-2">
        <input type="hidden" name="id" value={id} />
        <div className="grid grid-cols-3 gap-2">
          <label className="cl-field">
            <span>العدد</span>
            <input name="count" inputMode="numeric" dir="ltr" defaultValue={20} className={controlClass} />
          </label>
          <label className="cl-field">
            <span>البادئة</span>
            <input name="prefix" dir="ltr" defaultValue="RO" className={cn(controlClass, "uppercase")} />
          </label>
          <label className="cl-field">
            <span>استخدام/كود</span>
            <input name="maxUses" inputMode="numeric" dir="ltr" defaultValue={1} className={controlClass} />
          </label>
        </div>
        <button className="rad-btn rad-sm rad-pri" disabled={pending}>أنشئ دفعة أكواد فريدة</button>
        <Msg r={r} />
        {codes.length ? (
          <textarea readOnly dir="ltr" rows={4} className={cn(controlClass, "cl-code")} value={codes.join("\n")} aria-label="الأكواد الجديدة" />
        ) : null}
      </form>
    </div>
  );
}

export function AssignPanel({ id }: { id: string }) {
  const [r, act, pending] = useActionState(assignPhonesAction, init);
  const [mode, setMode] = useState<"list" | "unique">("unique");
  return (
    <form action={act} className="space-y-3">
      <input type="hidden" name="id" value={id} />
      <div className="cl-seg">
        <label>
          <input type="radio" name="mode" value="unique" checked={mode === "unique"} onChange={() => setMode("unique")} />
          كود شخصي لكل رقم
        </label>
        <label>
          <input type="radio" name="mode" value="list" checked={mode === "list"} onChange={() => setMode("list")} />
          الكود المشترك لهذه الأرقام
        </label>
      </div>
      <label className="cl-field">
        <span>أرقام الهواتف</span>
        <textarea name="phones" rows={5} dir="ltr" className={controlClass} placeholder={"+963 933 123 456\n0944 111 222\n00971501234567"} />
        <small>رقم في كل سطر أو مفصولة بفواصل. أي صيغة مقبولة؛ نطابق آخر 9 أرقام مع سجل العملاء كما يفعل الـCRM.</small>
      </label>
      <div className="grid gap-3 sm:grid-cols-2">
        {mode === "unique" ? (
          <label className="cl-field">
            <span>بادئة الأكواد</span>
            <input name="prefix" dir="ltr" defaultValue="GIFT" className={cn(controlClass, "uppercase")} />
          </label>
        ) : null}
        <label className="cl-field">
          <span>ملاحظة (سبب الإسناد)</span>
          <input name="note" className={controlClass} placeholder="تعويض تأخير شحن، عميل VIP…" />
        </label>
      </div>
      <button className="rad-btn rad-pri" disabled={pending}>{pending ? "جارٍ الإسناد…" : "أسند"}</button>
      <Msg r={r} />
    </form>
  );
}
