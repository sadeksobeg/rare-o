"use client";

import { useActionState, useMemo, useState } from "react";
import Link from "next/link";
import { setProductAllocationAction } from "@/app/inventory-actions";
import type { ActionResult } from "@/app/actions";
import { houseTotal, retailAlert } from "@/lib/inventory/allocation";
import { controlClass } from "@/lib/ui/form-classes";
import { cn } from "@/lib/utils";

export type InventoryOffer = {
  id: string;
  title: string;
  status: string;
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
                    <span className="ms-1 text-[color:var(--rad-tx3)]">{copy.offerStatus[o.status] ?? o.status}</span>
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
            alert === "out" && "bg-[color:var(--rad-danger,rgba(220,80,80,.16))] text-[color:var(--rad-tx)]",
            alert === "low" && "bg-[rgba(224,160,48,.16)] text-[color:var(--rad-tx)]",
            alert === "ok" && "text-[color:var(--rad-tx3)]",
            alert === "untracked" && "text-[color:var(--rad-tx3)]"
          )}
        >
          {copy.alert[alert]}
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
  empty: string;
  rule: string;
  lowCount: string;
  outCount: string;
  status: Record<string, string>;
  offerStatus: Record<string, string>;
  alert: Record<"untracked" | "out" | "low" | "ok", string>;
};

export function InventoryBoard({
  rows,
  locale,
}: {
  rows: InventoryRow[];
  locale: "ar" | "en";
}) {
  const copy: Copy =
    locale === "ar"
      ? {
          title: "المخزون",
          lead: "المنتجات تُنشأ من الكتالوج. هنا تُوزَّع كميتها فقط.",
          search: "ابحث بالاسم أو الموديل",
          track: "تتبّع مخزون هذه القطعة",
          retail: "التجزئة",
          retailHint: "ما يظهر ويُطلب من المتجر.",
          offer: "العرض",
          offerHint: "محجوزة لعرض، ولا تُباع في المتجر.",
          held: "مجمّد",
          heldHint: "يبقى في البيت، بلا عرض وبلا بيع.",
          threshold: "تنبيه عند",
          thresholdHint: "عندما تصل التجزئة إلى هذا العدد.",
          total: "الإجمالي في البيت",
          save: "حفظ التوزيع",
          saving: "جارٍ الحفظ…",
          saved: "تم حفظ التوزيع.",
          noOffer: "لا عرض مرتبط بعد.",
          offerHidden: "كمية العرض مخفية عن المتجر إلى أن يُنشر عرض مرتبط.",
          empty: "لا منتجات بعد. أضفها من صفحة المنتجات.",
          rule: "طلب التجزئة وطلب الجملة يسحبان من كمية التجزئة. العرض والمجمد لا يظهران في المتجر.",
          lowCount: "تجزئة تقترب من النفاد",
          outCount: "تجزئة نفدت",
          status: { draft: "مسودة", published: "منشور", archived: "مؤرشف" },
          offerStatus: { draft: "مسودة", published: "منشور", unpublished: "موقوف" },
          alert: {
            untracked: "بلا تتبّع",
            out: "نفدت التجزئة",
            low: "التجزئة قاربت النفاد",
            ok: "التجزئة متاحة",
          },
        }
      : {
          title: "Inventory",
          lead: "Products are created in the catalog. This page only splits their quantity.",
          search: "Search by name or model",
          track: "Track stock for this piece",
          retail: "Retail",
          retailHint: "What the shop can show and sell.",
          offer: "Offer",
          offerHint: "Kept for an offer. Not sold in the shop.",
          held: "Held",
          heldHint: "Stays in the house, neither shown nor sold.",
          threshold: "Warn at",
          thresholdHint: "When retail reaches this number.",
          total: "In the house",
          save: "Save split",
          saving: "Saving…",
          saved: "Split saved.",
          noOffer: "No linked offer yet.",
          offerHidden: "The offer quantity stays hidden until a linked offer is published.",
          empty: "No products yet. Add them from the products page.",
          rule: "Retail and wholesale orders draw from the retail quantity. Offer and held stock stay off the shop.",
          lowCount: "Retail running low",
          outCount: "Retail sold out",
          status: { draft: "Draft", published: "Published", archived: "Archived" },
          offerStatus: { draft: "Draft", published: "Published", unpublished: "Unpublished" },
          alert: {
            untracked: "Not tracked",
            out: "Retail is out",
            low: "Retail is low",
            ok: "Retail is open",
          },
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

  return (
    <section className="space-y-5 pb-8">
      <header className="rad-phead">
        <h1>{copy.title}</h1>
        <p>{copy.lead}</p>
      </header>
      <p className="text-sm text-[color:var(--rad-tx2)]">{copy.rule}</p>
      <div className="flex flex-wrap gap-2 text-sm">
        <span className="rad-card px-3 py-2">{copy.lowCount}: <bdi dir="ltr">{low}</bdi></span>
        <span className="rad-card px-3 py-2">{copy.outCount}: <bdi dir="ltr">{out}</bdi></span>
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
