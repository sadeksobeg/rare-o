"use client";

import { useActionState, useMemo, useState } from "react";
import Link from "next/link";
import { setProductAllocationAction, setStockHoldAction } from "@/app/inventory-actions";
import type { ActionResult } from "@/app/actions";
import { houseTotal, offerChannel, retailAlert } from "@/lib/inventory/allocation";
import { controlClass } from "@/lib/ui/form-classes";
import { cn } from "@/lib/utils";

export type InventoryOffer = {
  id: string;
  title: string;
  status: string;
  audience: string;
};

export type InventoryRow = {
  id: string;
  name: string;
  model: string;
  category: string;
  status: string;
  imagePath: string | null;
  tracked: boolean;
  retail: number;
  offer: number;
  /** Trader orders take the offer pile (true) or, as before the split, retail (false). */
  fromOffer: boolean;
  held: number;
  threshold: number;
  offers: InventoryOffer[];
};

const initial: ActionResult | null = null;

function RowEditor({
  row,
  locale,
  copy,
}: {
  row: InventoryRow;
  locale: "ar" | "en";
  copy: Copy;
}) {
  const [state, action, pending] = useActionState(setProductAllocationAction, initial);
  const [tracked, setTracked] = useState(row.tracked);
  const [retail, setRetail] = useState(row.retail);
  const [offer, setOffer] = useState(row.offer);
  const [held, setHeld] = useState(row.held);
  const [threshold, setThreshold] = useState(row.threshold);
  const total = houseTotal({ tracked, retail, offer, held });
  const alert = retailAlert(tracked ? retail : null, threshold);
  // Saved mode, or the mode a save would set once the offer quantity is edited.
  const fromOffer = tracked && (offer !== row.offer ? offer > 0 : row.fromOffer);
  const offerState = retailAlert(fromOffer ? offer : null, threshold);
  const tone =
    alert === "out" || offerState === "out"
      ? "out"
      : alert === "low" || offerState === "low"
        ? "low"
        : alert;
  const publishedOffer = row.offers.some((o) => o.status === "published");

  return (
    <form action={action} className="rad-card space-y-4 p-4">
      <input type="hidden" name="productId" value={row.id} />
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="tracked" value={tracked ? "1" : "0"} />
      <div className="flex flex-wrap items-start gap-3">
        <div className="relative size-14 shrink-0 overflow-hidden rounded-[12px] bg-[color:var(--rad-surface3)]">
          {row.imagePath ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={row.imagePath} alt="" className="size-full object-cover" />
          ) : null}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <Link href={`/admin/products/${row.id}`} className="font-semibold text-[color:var(--rad-tx)]">
              {row.name}
            </Link>
            <span className="text-xs text-[color:var(--rad-tx3)]">{copy.status[row.status] ?? row.status}</span>
          </div>
          {row.model ? <p className="mt-1 text-sm text-[color:var(--rad-ac)]">{row.model}</p> : null}
          {row.category ? <p className="text-xs text-[color:var(--rad-tx3)]">{row.category}</p> : null}
          {row.offers.length > 0 ? (
            <ul className="mt-2 flex flex-wrap gap-1.5">
              {row.offers.map((o) => (
                <li key={o.id}>
                  <Link
                    href={`/admin/offers/${o.id}`}
                    className="inline-flex min-h-8 items-center rounded-full border border-[color:var(--rad-bd)] px-2 text-xs text-[color:var(--rad-tx2)]"
                  >
                    {o.title}
                    <span className="ms-1 text-[color:var(--rad-tx3)]">
                      {copy.audience[offerChannel(o.audience)]}
                      {" · "}
                      {copy.offerStatus[o.status] ?? o.status}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-1 text-xs text-[color:var(--rad-tx3)]">{copy.noOffer}</p>
          )}
        </div>
        <p
          className={cn(
            "rounded-full px-2.5 py-1 text-xs",
            tone === "out" && "bg-[color:var(--rad-danger,rgba(220,80,80,.16))] text-[color:var(--rad-tx)]",
            tone === "low" && "bg-[rgba(224,160,48,.16)] text-[color:var(--rad-tx)]",
            tone === "ok" && "text-[color:var(--rad-tx3)]",
            tone === "untracked" && "text-[color:var(--rad-tx3)]"
          )}
        >
          {copy.alert[alert]}
          {fromOffer ? <span className="mx-1">· {copy.offerAlert[offerState === "untracked" ? "ok" : offerState]}</span> : null}
        </p>
      </div>

      <label className="flex min-h-11 items-center gap-2 text-sm text-[color:var(--rad-tx2)]">
        <input
          type="checkbox"
          checked={tracked}
          onChange={(e) => {
            const on = e.target.checked;
            setTracked(on);
            if (!on) {
              setRetail(0);
              setOffer(0);
              setHeld(0);
            }
          }}
        />
        {copy.track}
      </label>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Qty label={copy.retail} hint={copy.retailHint} name="retail" value={tracked ? retail : 0} readOnly={!tracked} onChange={setRetail} />
        <Qty label={copy.offer} hint={copy.offerHint} name="offer" value={tracked ? offer : 0} readOnly={!tracked} onChange={setOffer} />
        <Qty label={copy.held} hint={copy.heldHint} name="held" value={tracked ? held : 0} readOnly={!tracked} onChange={setHeld} />
        <Qty label={copy.threshold} hint={copy.thresholdHint} name="threshold" value={threshold} readOnly={false} onChange={setThreshold} />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-[color:var(--rad-tx2)]">
          {copy.total}{" "}
          <bdi dir="ltr" className="text-lg font-semibold text-[color:var(--rad-tx)]">
            {total == null ? "—" : total}
          </bdi>
        </p>
        <button type="submit" className="rad-btn rad-pri rad-sm min-h-11" disabled={pending}>
          {pending ? copy.saving : copy.save}
        </button>
      </div>
      {tracked && !fromOffer ? (
        <p className="text-xs text-[color:var(--rad-tx2)]">{copy.offerLegacy}</p>
      ) : null}
      {tracked && offer > 0 && !publishedOffer ? (
        <p className="text-xs text-[color:var(--rad-tx2)]">{copy.offerHidden}</p>
      ) : null}
      {state && !state.ok ? (
        <p role="alert" className="text-sm text-[color:var(--rad-danger,#e07070)]">
          {state.error}
        </p>
      ) : null}
      {state?.ok ? <p className="text-sm text-[color:var(--rad-tx2)]">{copy.saved}</p> : null}
    </form>
  );
}

function Qty({
  label,
  hint,
  name,
  value,
  readOnly,
  onChange,
}: {
  label: string;
  hint: string;
  name: string;
  value: number;
  readOnly: boolean;
  onChange: (n: number) => void;
}) {
  return (
    <label className="block space-y-1">
      <span className="text-sm text-[color:var(--rad-tx)]">{label}</span>
      <input
        name={name}
        type="number"
        min={0}
        step={1}
        inputMode="numeric"
        dir="ltr"
        readOnly={readOnly}
        value={value}
        onChange={(e) => onChange(Math.max(0, Math.trunc(Number(e.target.value) || 0)))}
        className={cn(controlClass, "min-h-11 read-only:opacity-50")}
      />
      <span className="block text-xs text-[color:var(--rad-tx3)]">{hint}</span>
    </label>
  );
}

type Copy = {
  title: string;
  lead: string;
  search: string;
  track: string;
  retail: string;
  retailHint: string;
  offer: string;
  offerHint: string;
  held: string;
  heldHint: string;
  threshold: string;
  thresholdHint: string;
  total: string;
  save: string;
  saving: string;
  saved: string;
  noOffer: string;
  offerHidden: string;
  offerLegacy: string;
  empty: string;
  rule: string;
  lowCount: string;
  outCount: string;
  offerLowCount: string;
  offerOutCount: string;
  status: Record<string, string>;
  offerStatus: Record<string, string>;
  alert: Record<"untracked" | "out" | "low" | "ok", string>;
  offerAlert: Record<"out" | "low" | "ok", string>;
  guideTitle: string;
  guideRetail: string;
  guideWholesale: string;
  guideHeld: string;
  guideHold: string;
  holdLabel: string;
  holdHint: string;
  holdSave: string;
  holdSaved: string;
  audience: Record<"retail" | "wholesale" | "both", string>;
};

function HoldControl({
  hours,
  locale,
  copy,
}: {
  hours: number;
  locale: "ar" | "en";
  copy: Copy;
}) {
  const [state, action, pending] = useActionState(setStockHoldAction, initial);
  return (
    <form action={action} className="mt-4 flex flex-wrap items-end gap-3">
      <input type="hidden" name="locale" value={locale} />
      <label className="block space-y-1">
        <span className="text-sm text-[color:var(--rad-tx)]">{copy.holdLabel}</span>
        <input
          name="holdHours"
          type="number"
          min={0}
          max={720}
          step={1}
          dir="ltr"
          defaultValue={hours}
          className={cn(controlClass, "min-h-11 w-28")}
        />
      </label>
      <button type="submit" className="rad-btn rad-pri rad-sm min-h-11" disabled={pending}>
        {pending ? copy.saving : copy.holdSave}
      </button>
      <p className="text-xs text-[color:var(--rad-tx3)]">{copy.holdHint}</p>
      {state && !state.ok ? <p role="alert" className="text-sm text-[color:var(--rad-danger,#e07070)]">{state.error}</p> : null}
      {state?.ok ? <p className="text-sm text-[color:var(--rad-tx2)]">{copy.holdSaved}</p> : null}
    </form>
  );
}

export function InventoryBoard({
  rows,
  locale,
  holdHours,
}: {
  rows: InventoryRow[];
  locale: "ar" | "en";
  holdHours: number;
}) {
  const copy: Copy =
    locale === "ar"
      ? {
          title: "المخزون",
          lead: "المخزون الشامل هو كل ما في البيت. من هنا يُخصَّص بين التجزئة وعروض الجملة، والباقي يبقى مجمّداً.",
          search: "ابحث بالاسم أو الموديل",
          track: "تتبّع مخزون هذه القطعة",
          retail: "التجزئة",
          retailHint: "طلبات المتجر تسحب من هنا فقط.",
          offer: "عروض الجملة",
          offerHint: "عند تخصيص كمية هنا تسحب طلبات الجملة منها، ولا تظهر في المتجر.",
          held: "مجمّد",
          heldHint: "يبقى ضمن المخزون الشامل، بلا بيع.",
          threshold: "تنبيه عند",
          thresholdHint: "عندما تصل التجزئة أو عروض الجملة إلى هذا العدد.",
          total: "المخزون الشامل",
          save: "حفظ التوزيع",
          saving: "جارٍ الحفظ…",
          saved: "تم حفظ التوزيع.",
          noOffer: "لا عرض مرتبط بعد.",
          offerHidden: "لا عرض منشور مرتبط. الكمية تبقى لطلبات الجملة ولا تظهر في المتجر.",
          offerLegacy: "لا كمية مخصصة لعروض الجملة، فطلبات التجار تسحب من التجزئة كما كانت. خصّص كمية هنا ليصبح للجملة مخزونها المستقل.",
          empty: "لا منتجات بعد. أضفها من صفحة المنتجات.",
          rule: "طلب المتجر يسحب من التجزئة فقط. طلب الجملة يسحب من عروض الجملة إذا خُصّصت لها كمية، وإلا من التجزئة كما كان. المجمّد لا يُباع.",
          lowCount: "تجزئة تقترب من النفاد",
          outCount: "تجزئة نفدت",
          offerLowCount: "عروض جملة تقترب من النفاد",
          offerOutCount: "عروض جملة نفدت",
          status: { draft: "مسودة", published: "منشور", archived: "مؤرشف" },
          offerStatus: { draft: "مسودة", published: "منشور", unpublished: "موقوف" },
          alert: {
            untracked: "بلا تتبّع",
            out: "نفدت التجزئة",
            low: "التجزئة قاربت النفاد",
            ok: "التجزئة متاحة",
          },
          offerAlert: {
            out: "نفدت عروض الجملة",
            low: "عروض الجملة قاربت النفاد",
            ok: "عروض الجملة متاحة",
          },
          guideTitle: "كيف يُوزَّع المخزون",
          guideRetail: "عرض المتجر كميته تجزئة، وطلب الزبون يسحب منها.",
          guideWholesale: "عرض التجار كميته جملة، وطلب التاجر يسحب منها. القطعة التي لم تُخصَّص لها كمية جملة يبقى التاجر يطلبها من التجزئة كما كان.",
          guideHeld: "المجمّد يبقى في المخزون الشامل ولا يُباع.",
          guideHold: "الطلب غير المكتمل يعلّق قطعه حتى تنتهي المدة، ثم يُلغى وتعود القطع. البيع المكتمل أو المؤكَّد دفعه يبقى. طلب الجملة بعد تأكيده لا يُلغى تلقائياً.",
          holdLabel: "مدة التعليق بالساعات",
          holdHint: "صفر يعني أن القطع تبقى معلقة حتى إتمام البيع أو الإلغاء يدوياً.",
          holdSave: "حفظ المدة",
          holdSaved: "حُفظت مدة التعليق.",
          audience: { retail: "للمتجر · تجزئة", wholesale: "للتجار · جملة", both: "للطرفين · الخانتان" },
        }
      : {
          title: "Inventory",
          lead: "The house total is everything you hold. Split it between retail and wholesale offers. The rest stays held.",
          search: "Search by name or model",
          track: "Track stock for this piece",
          retail: "Retail",
          retailHint: "Shop orders take only this pile.",
          offer: "Wholesale offers",
          offerHint: "Once set, wholesale orders take this pile. It stays off the shop.",
          held: "Held",
          heldHint: "Stays inside the house total and is not sold.",
          threshold: "Warn at",
          thresholdHint: "When retail or wholesale offers reach this number.",
          total: "House total",
          save: "Save split",
          saving: "Saving…",
          saved: "Split saved.",
          noOffer: "No linked offer yet.",
          offerHidden: "No published offer is linked. This quantity still serves wholesale orders and stays off the shop.",
          offerLegacy: "No wholesale quantity is set, so trader orders take retail, as before. Set one here to give wholesale its own stock.",
          empty: "No products yet. Add them from the products page.",
          rule: "Shop orders take retail only. Wholesale orders take the wholesale-offer pile once it is set, and retail until then, as before. Held stock is not sold.",
          lowCount: "Retail running low",
          outCount: "Retail sold out",
          offerLowCount: "Wholesale offers running low",
          offerOutCount: "Wholesale offers sold out",
          status: { draft: "Draft", published: "Published", archived: "Archived" },
          offerStatus: { draft: "Draft", published: "Published", unpublished: "Unpublished" },
          alert: {
            untracked: "Not tracked",
            out: "Retail is out",
            low: "Retail is low",
            ok: "Retail is open",
          },
          offerAlert: {
            out: "Wholesale offers are out",
            low: "Wholesale offers are low",
            ok: "Wholesale offers are open",
          },
          guideTitle: "How stock is split",
          guideRetail: "A shop offer takes its quantity from retail, and a customer order draws from there.",
          guideWholesale: "A trader offer takes its quantity from wholesale, and a trader order draws from there. A piece with no wholesale quantity set still sells to traders from retail, as before.",
          guideHeld: "Held units stay in the house total and are not sold.",
          guideHold: "An unfinished order holds its pieces until the hour ends, then it is cancelled and the pieces return. A completed or paid sale stays. A confirmed wholesale order is not cancelled on its own.",
          holdLabel: "Hold, in hours",
          holdHint: "Zero keeps the pieces held until the sale is completed or someone cancels the order.",
          holdSave: "Save hold",
          holdSaved: "Hold saved.",
          audience: { retail: "Shop · retail", wholesale: "Traders · wholesale", both: "Both · two piles" },
        };

  const [q, setQ] = useState("");
  const shown = useMemo(() => {
    const needle = q.trim().toLowerCase();
    if (!needle) return rows;
    return rows.filter((r) =>
      [r.name, r.model, r.category].join(" ").toLowerCase().includes(needle)
    );
  }, [q, rows]);
  const low = rows.filter((r) => retailAlert(r.tracked ? r.retail : null, r.threshold) === "low").length;
  const out = rows.filter((r) => retailAlert(r.tracked ? r.retail : null, r.threshold) === "out").length;
  const offerLow = rows.filter((r) => r.tracked && r.fromOffer && retailAlert(r.offer, r.threshold) === "low").length;
  const offerOut = rows.filter((r) => r.tracked && r.fromOffer && retailAlert(r.offer, r.threshold) === "out").length;

  return (
    <section className="space-y-5 pb-8">
      <header className="rad-phead">
        <h1>{copy.title}</h1>
        <p>{copy.lead}</p>
      </header>
      <aside className="rad-card space-y-2 p-4 text-sm text-[color:var(--rad-tx2)]">
        <h2 className="text-base font-semibold text-[color:var(--rad-tx)]">{copy.guideTitle}</h2>
        <p>{copy.guideRetail}</p>
        <p>{copy.guideWholesale}</p>
        <p>{copy.guideHeld}</p>
        <p>{copy.guideHold}</p>
        <HoldControl hours={holdHours} locale={locale} copy={copy} />
      </aside>
      <p className="text-sm text-[color:var(--rad-tx2)]">{copy.rule}</p>
      <div className="flex flex-wrap gap-2 text-sm">
        <span className="rad-card px-3 py-2">{copy.lowCount}: <bdi dir="ltr">{low}</bdi></span>
        <span className="rad-card px-3 py-2">{copy.outCount}: <bdi dir="ltr">{out}</bdi></span>
        <span className="rad-card px-3 py-2">{copy.offerLowCount}: <bdi dir="ltr">{offerLow}</bdi></span>
        <span className="rad-card px-3 py-2">{copy.offerOutCount}: <bdi dir="ltr">{offerOut}</bdi></span>
      </div>
      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder={copy.search}
        aria-label={copy.search}
        className={cn(controlClass, "min-h-11 max-w-md")}
      />
      {shown.length === 0 ? (
        <p className="rad-card p-5 text-sm text-[color:var(--rad-tx2)]">{copy.empty}</p>
      ) : (
        <div className="space-y-3">
          {shown.map((row) => (
            <RowEditor key={row.id} row={row} locale={locale} copy={copy} />
          ))}
        </div>
      )}
    </section>
  );
}
