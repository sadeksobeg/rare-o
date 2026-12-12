"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition, type FormEvent } from "react";
import { History, PencilLine, Search, Truck, X } from "lucide-react";
import {
  shippingCreateShipmentAction,
  shippingTransitionShipmentAction,
  shippingUpdateShipmentDetailsAction,
} from "@/app/shipping-admin-actions";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui-kit/field";
import { formErrorClass } from "@/lib/ui/form-classes";
import {
  SHIPMENT_PARENT_AR,
  SHIPMENT_PARENT_EN,
  SHIPMENT_STATUS_AR,
  SHIPMENT_STATUS_EN,
  shipmentErrorText,
  type AdminShipmentRow,
  type ShippableRequest,
} from "@/lib/shipping/shipments-shared";

export type ShipmentRowView = Omit<AdminShipmentRow, "events"> & {
  createdAtLabel: string;
  events: (AdminShipmentRow["events"][number] & { atLabel: string })[];
};

type Fields = ShippableRequest["prefill"];
const EMPTY: Fields = {
  recipientName: "",
  recipientPhone: "",
  destCountry: "",
  destCity: "",
  methodCode: "",
  methodLabel: "",
  carrierLabel: "",
  trackingNumber: "",
  priceCharged: null,
  currency: "USD",
};

function useT(locale: string) {
  const ar = locale === "ar";
  return { ar, L: (a: string, e: string) => (ar ? a : e) };
}

export function ShipmentsManager({
  rows,
  counts,
  requests,
  locale,
  filter,
  query,
}: {
  rows: ShipmentRowView[];
  counts: Record<string, number>;
  requests: ShippableRequest[];
  locale: string;
  filter: string;
  query: string;
}) {
  const { ar, L } = useT(locale);
  const S = ar ? SHIPMENT_STATUS_AR : SHIPMENT_STATUS_EN;
  const statuses = ["ALL", "EXCEPTIONS", ...Object.keys(SHIPMENT_STATUS_AR)];
  const href = (status: string, q: string) => {
    const p = new URLSearchParams();
    if (status !== "ALL") p.set("status", status);
    if (q) p.set("q", q);
    const s = p.toString();
    return s ? `/admin/shipping/shipments?${s}` : "/admin/shipping/shipments";
  };
  const total = counts[filter] ?? rows.length;

  return (
    <div className="space-y-5">
      <p className="text-[13px] leading-relaxed text-[color:var(--rad-tx2)]">
        {L(
          "متابعة القطعة بعد أن تُشحن. سعر الشحن الذي رآه الطالب يُحدَّد من «الوجهات والأسعار»، ويُنقل تلقائياً عند إنشاء الشحنة.",
          "Follow a piece after it ships. The price the requester saw comes from Destinations & prices and is carried over when you create the shipment."
        )}
      </p>

      <form role="search" action="/admin/shipping/shipments" className="flex flex-wrap items-end gap-2">
        {filter !== "ALL" ? <input type="hidden" name="status" value={filter} /> : null}
        <Field label={L("بحث في الشحنات", "Search shipments")} className="min-w-0 flex-1 sm:max-w-md">
          <Input
            type="search"
            name="q"
            defaultValue={query}
            maxLength={80}
            placeholder={L("رقم الطلب، التتبع، المستلم، الهاتف، العميل…", "Order no., tracking, recipient, phone, customer…")}
          />
        </Field>
        <button type="submit" className="rad-btn rad-pri inline-flex items-center gap-1.5">
          <Search className="size-4" aria-hidden /> {L("بحث", "Search")}
        </button>
        {query ? (
          <Link href={href(filter, "")} className="rad-btn rad-gh inline-flex items-center gap-1.5">
            <X className="size-4" aria-hidden /> {L("مسح البحث", "Clear search")}
          </Link>
        ) : null}
      </form>

      <nav className="flex flex-wrap gap-2" aria-label={L("تصفية الحالة", "Status filter")}>
        {statuses.map((s) => {
          const n = counts[s] ?? 0;
          if (n === 0 && s !== "ALL" && s !== filter) return null;
          return (
            <Link
              key={s}
              href={href(s, query)}
              aria-current={filter === s ? "page" : undefined}
              className={
                "inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 text-xs font-medium " +
                (filter === s
                  ? "bg-[color:var(--rad-ac)] text-[color:var(--rad-ac-fg,white)]"
                  : "bg-[color:var(--rad-c1)] text-[color:var(--rad-tx)]")
              }
            >
              {s === "ALL" ? L("الكل", "All") : s === "EXCEPTIONS" ? L("تحتاج متابعة", "Needs attention") : S[s]}
              <span className="tabular-nums opacity-70">{n}</span>
            </Link>
          );
        })}
      </nav>

      <CreatePanel requests={requests} locale={locale} />

      {rows.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[color:var(--rad-bd)] px-6 py-12 text-center text-sm text-[color:var(--rad-tx2)]">
          <Truck className="mx-auto mb-2 size-8 opacity-60" strokeWidth={1.5} aria-hidden />
          {query ? L("لا شحنات تطابق البحث.", "No shipments match the search.") : L("لا شحنات بعد.", "No shipments yet.")}
        </div>
      ) : (
        <>
          <p className="text-xs text-[color:var(--rad-tx2)]" aria-live="polite">
            {total > rows.length
              ? L(`تُعرض أحدث ${rows.length} من ${total} — ضيّق البحث لرؤية الباقي.`, `Showing the latest ${rows.length} of ${total} — narrow the search to see the rest.`)
              : L(`${rows.length} شحنة`, `${rows.length} shipments`)}
          </p>
          <ul className="space-y-3">
            {rows.map((r) => (
              <ShipmentCard key={r.id} row={r} locale={locale} />
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

function CreatePanel({ requests, locale }: { requests: ShippableRequest[]; locale: string }) {
  const { ar, L } = useT(locale);
  const P = ar ? SHIPMENT_PARENT_AR : SHIPMENT_PARENT_EN;
  const router = useRouter();
  const [pending, start] = useTransition();
  const [open, setOpen] = useState(false);
  const [find, setFind] = useState("");
  const [picked, setPicked] = useState<ShippableRequest | null>(null);
  const [f, setF] = useState<Fields>(EMPTY);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  const matches = useMemo(() => {
    const q = find.trim().toLowerCase();
    const list = q
      ? requests.filter((r) => `${r.reference} ${r.partyName} ${r.prefill.destCountry}`.toLowerCase().includes(q))
      : requests;
    return list.slice(0, 30);
  }, [find, requests]);

  function pick(r: ShippableRequest) {
    setPicked(r);
    setF({ ...r.prefill });
    setError(null);
    setDone(null);
  }
  const set = (k: keyof Fields) => (e: { target: { value: string } }) =>
    setF((x) => ({ ...x, [k]: k === "currency" ? e.target.value.toUpperCase().slice(0, 3) : e.target.value }));

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!picked) return;
    const fd = new FormData(e.currentTarget);
    setError(null);
    start(async () => {
      const res = await shippingCreateShipmentAction(fd);
      if (!res.ok) return void setError(shipmentErrorText(res.error, ar));
      setDone(L(`أُنشئت شحنة للطلب ${picked.reference}.`, `Shipment created for ${picked.reference}.`));
      setPicked(null);
      setF(EMPTY);
      setFind("");
      router.refresh();
    });
  }

  return (
    <section className="rounded-2xl border border-[color:var(--rad-bd)]">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between gap-3 px-4 py-3 text-start text-sm font-semibold"
      >
        <span>{L("إنشاء شحنة لطلب جملة أو فحص جودة", "Create a shipment for a wholesale or inspection request")}</span>
        <span className="rounded-full bg-[color:var(--rad-c1)] px-2.5 py-0.5 text-xs tabular-nums">
          {L(`${requests.length} بانتظار الشحن`, `${requests.length} awaiting shipment`)}
        </span>
      </button>
      {done ? (
        <p role="status" className="mx-4 mb-3 text-sm font-medium text-[#2e9d6a]">
          {done}
        </p>
      ) : null}
      {open ? (
        <div className="space-y-4 border-t border-[color:var(--rad-bd)] p-4">
          <p className="text-xs text-[color:var(--rad-tx2)]">
            {L(
              "شحنات التجزئة تُنشأ من صفحة الطلب نفسها لأنها تُبلغ العميل على واتساب. الطلب الذي له شحنة قائمة لا يظهر هنا.",
              "Retail shipments are created from the order page, which also tells the customer on WhatsApp. Requests that already have a shipment are not listed."
            )}
          </p>
          {!picked ? (
            <div className="space-y-2">
              <Field label={L("ابحث عن الطلب", "Find the request")}>
                <Input
                  type="search"
                  value={find}
                  onChange={(e) => setFind(e.target.value)}
                  placeholder={L("رقم الطلب أو اسم التاجر…", "Request no. or trader name…")}
                />
              </Field>
              {requests.length === 0 ? (
                <p className="text-sm text-[color:var(--rad-tx2)]">{L("لا طلبات بانتظار الشحن.", "No requests are waiting to ship.")}</p>
              ) : (
                <ul className="max-h-72 space-y-1 overflow-y-auto rounded-xl border border-[color:var(--rad-bd)] p-1" aria-label={L("الطلبات المؤهّلة", "Eligible requests")}>
                  {matches.map((r) => (
                    <li key={r.key}>
                      <button
                        type="button"
                        onClick={() => pick(r)}
                        className="flex w-full flex-wrap items-center gap-x-3 gap-y-1 rounded-lg px-3 py-2 text-start text-sm hover:bg-[color:var(--rad-c1)] focus-visible:bg-[color:var(--rad-c1)]"
                      >
                        <bdi dir="ltr" className="font-semibold">{r.reference}</bdi>
                        <span className="rounded-full bg-[color:var(--rad-c1)] px-2 py-0.5 text-[11px]">{P[r.parentKind]}</span>
                        <span className="text-[color:var(--rad-tx2)]">{r.partyName}</span>
                        <span className="ms-auto text-xs text-[color:var(--rad-tx2)]">{r.statusLabel}</span>
                      </button>
                    </li>
                  ))}
                  {matches.length === 0 ? (
                    <li className="px-3 py-2 text-sm text-[color:var(--rad-tx2)]">{L("لا نتائج.", "No results.")}</li>
                  ) : null}
                </ul>
              )}
            </div>
          ) : (
            <form className="space-y-4" onSubmit={submit}>
              <input type="hidden" name="request" value={picked.key} />
              <input type="hidden" name="methodCode" value={f.methodCode} />
              <div className="flex flex-wrap items-center gap-2 rounded-xl bg-[color:var(--rad-c1)] px-3 py-2 text-sm">
                <bdi dir="ltr" className="font-semibold">{picked.reference}</bdi>
                <span>· {P[picked.parentKind]} · {picked.partyName}</span>
                <button type="button" className="ms-auto text-xs font-medium underline" onClick={() => setPicked(null)}>
                  {L("تغيير الطلب", "Change request")}
                </button>
              </div>
              <p className="text-xs text-[color:var(--rad-tx2)]">
                {L("عُبّئت الحقول من بيانات الطلب — راجعها قبل الإنشاء.", "Fields are filled from the order — check them before creating.")}
              </p>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label={L("المستلم *", "Recipient *")}>
                  <Input name="recipientName" required maxLength={120} value={f.recipientName} onChange={set("recipientName")} />
                </Field>
                <Field label={L("هاتف المستلم", "Recipient phone")}>
                  <Input name="recipientPhone" maxLength={40} dir="ltr" value={f.recipientPhone} onChange={set("recipientPhone")} />
                </Field>
                <Field label={L("الدولة *", "Country *")}>
                  <Input name="destCountry" required maxLength={80} value={f.destCountry} onChange={set("destCountry")} />
                </Field>
                <Field label={L("المدينة", "City")}>
                  <Input name="destCity" maxLength={80} value={f.destCity} onChange={set("destCity")} />
                </Field>
                <Field label={L("العنوان", "Address")} className="sm:col-span-2">
                  <Input name="destAddress" maxLength={300} defaultValue="" />
                </Field>
                <Field label={L("طريقة الشحن", "Method")}>
                  <Input name="methodLabel" maxLength={160} value={f.methodLabel} onChange={set("methodLabel")} />
                </Field>
                <Field label={L("الناقل", "Carrier")}>
                  <Input name="carrierLabel" maxLength={120} value={f.carrierLabel} onChange={set("carrierLabel")} />
                </Field>
                <Field label={L("رقم التتبع", "Tracking number")}>
                  <Input name="trackingNumber" maxLength={64} dir="ltr" value={f.trackingNumber} onChange={set("trackingNumber")} />
                </Field>
                <div className="grid grid-cols-[1fr_6.5rem] gap-2">
                  <Field label={L("سعر الشحن المحتسب", "Shipping price charged")}>
                    <Input
                      name="priceCharged"
                      inputMode="decimal"
                      dir="ltr"
                      value={f.priceCharged ?? ""}
                      onChange={(e) => setF((x) => ({ ...x, priceCharged: e.target.value === "" ? null : (e.target.value as unknown as number) }))}
                      placeholder="0"
                    />
                  </Field>
                  <Field label={L("العملة", "Currency")}>
                    <Input name="currency" dir="ltr" maxLength={3} required value={f.currency} onChange={set("currency")} />
                  </Field>
                </div>
              </div>
              {error ? (
                <p role="alert" className={formErrorClass}>
                  {error}
                </p>
              ) : null}
              <Button type="submit" loading={pending}>
                {L("إنشاء الشحنة", "Create shipment")}
              </Button>
            </form>
          )}
        </div>
      ) : null}
    </section>
  );
}

function ShipmentCard({ row: r, locale }: { row: ShipmentRowView; locale: string }) {
  const { ar, L } = useT(locale);
  const S = ar ? SHIPMENT_STATUS_AR : SHIPMENT_STATUS_EN;
  const P = ar ? SHIPMENT_PARENT_AR : SHIPMENT_PARENT_EN;
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);

  function run(e: FormEvent<HTMLFormElement>, action: (fd: FormData) => Promise<{ ok: boolean; error?: string }>, after?: () => void) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    fd.set("id", r.id);
    setError(null);
    start(async () => {
      const res = await action(fd);
      if (!res.ok) return void setError(shipmentErrorText(res.error ?? "", ar));
      after?.();
      router.refresh();
    });
  }

  const dest = [r.destCountry, r.destCity, r.destAddress].filter(Boolean).join(" · ");
  const via = [r.methodLabel, r.carrierLabel].filter(Boolean).join(" · ");
  const hasShipping = Boolean(via || r.trackingNumber);

  return (
    <li className="rounded-2xl border border-[color:var(--rad-bd)] bg-[color:var(--rad-surface,transparent)] p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0 space-y-0.5">
          <p className="flex flex-wrap items-center gap-2 text-sm font-semibold">
            {r.parentHref ? (
              <Link href={r.parentHref} className="underline-offset-4 hover:underline">
                <bdi dir="ltr">{r.parentLabel}</bdi>
              </Link>
            ) : (
              <bdi dir="ltr">{r.parentLabel}</bdi>
            )}
            <span className="rounded-full bg-[color:var(--rad-c1)] px-2 py-0.5 text-[11px] font-medium">{P[r.parentKind]}</span>
            {r.partyName ? <span className="font-normal text-[color:var(--rad-tx2)]">{r.partyName}</span> : null}
          </p>
          <p className="text-xs text-[color:var(--rad-tx2)]">{r.createdAtLabel}</p>
        </div>
        <span className="rounded-full bg-[color:var(--rad-c1)] px-2.5 py-1 text-xs font-semibold">{S[r.status] ?? r.status}</span>
      </div>

      <dl className="mt-3 grid gap-x-6 gap-y-1.5 text-[13px] sm:grid-cols-2">
        <div className="flex gap-2">
          <dt className="shrink-0 text-[color:var(--rad-tx2)]">{L("المستلم", "Recipient")}</dt>
          <dd className="min-w-0">
            {r.recipientName || "—"}
            {r.recipientPhone ? (
              <>
                {" · "}
                <bdi dir="ltr">{r.recipientPhone}</bdi>
              </>
            ) : null}
          </dd>
        </div>
        <div className="flex gap-2">
          <dt className="shrink-0 text-[color:var(--rad-tx2)]">{L("الوجهة", "Destination")}</dt>
          <dd className="min-w-0">{dest || "—"}</dd>
        </div>
        <div className="flex gap-2">
          <dt className="shrink-0 text-[color:var(--rad-tx2)]">{L("الشحن", "Shipping")}</dt>
          <dd className="min-w-0">
            {hasShipping ? null : "—"}
            {via}
            {r.trackingNumber ? (
              <>
                {via ? " · " : ""}
                <bdi dir="ltr">{r.trackingNumber}</bdi>
              </>
            ) : null}
          </dd>
        </div>
        <div className="flex gap-2">
          <dt className="shrink-0 text-[color:var(--rad-tx2)]">{L("السعر", "Price")}</dt>
          <dd>
            <bdi dir="ltr">
              {r.priceCharged.toLocaleString("en-US", { maximumFractionDigits: 2 })} {r.currency}
            </bdi>
          </dd>
        </div>
      </dl>

      <p className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-xs">
        {(["waybill", "packing", "invoice"] as const).map((d) => (
          <Link key={d} href={`/admin/print/${r.id}?doc=${d}`} className="underline" target="_blank">
            {d === "waybill" ? L("بوليصة", "Waybill") : d === "packing" ? L("قسيمة تعبئة", "Packing slip") : L("فاتورة", "Invoice")}
          </Link>
        ))}
        <Link href={`/track/${r.publicToken}`} className="underline" target="_blank">
          {L("صفحة التتبع", "Tracking page")}
        </Link>
      </p>

      {r.next.length ? (
        r.parentKind === "retail" && r.parentHref ? (
          <p className="mt-3 text-xs text-[color:var(--rad-tx2)]">
            {L("حدّث شحنة التجزئة من ", "Update retail shipments from ")}
            <Link href={r.parentHref} className="font-medium underline">
              {L("صفحة الطلب", "the order page")}
            </Link>
            {L(" ليصل التحديث للعميل على واتساب.", " so the customer gets the update on WhatsApp.")}
          </p>
        ) : (
          <form className="mt-3 flex flex-wrap items-end gap-2" onSubmit={(e) => run(e, shippingTransitionShipmentAction)}>
            <Field label={L("الحالة التالية", "Next status")}>
              <Select name="to" defaultValue={r.next[0]}>
                {r.next.map((s) => (
                  <option key={s} value={s}>
                    {S[s]}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label={L("ملاحظة للتاجر", "Note to the trader")}>
              <Input name="note" maxLength={500} />
            </Field>
            <Field label={L("رقم التتبع", "Tracking")}>
              <Input name="trackingNumber" maxLength={64} dir="ltr" />
            </Field>
            <Button type="submit" loading={pending}>
              {L("تحديث الحالة", "Update status")}
            </Button>
          </form>
        )
      ) : null}

      <div className="mt-3 flex flex-wrap gap-2">
        {r.editable ? (
          <button type="button" className="rad-btn rad-gh rad-sm inline-flex items-center gap-1.5" aria-expanded={editing} onClick={() => setEditing((v) => !v)}>
            <PencilLine className="size-4" aria-hidden /> {L("تعديل البيانات", "Edit details")}
          </button>
        ) : null}
      </div>

      {editing ? (
        <form
          className="mt-3 grid gap-3 rounded-xl border border-[color:var(--rad-bd)] p-3 sm:grid-cols-2"
          onSubmit={(e) => run(e, shippingUpdateShipmentDetailsAction, () => setEditing(false))}
        >
          <Field label={L("المستلم *", "Recipient *")}>
            <Input name="recipientName" required maxLength={120} defaultValue={r.recipientName} />
          </Field>
          <Field label={L("هاتف المستلم", "Recipient phone")}>
            <Input name="recipientPhone" maxLength={40} dir="ltr" defaultValue={r.recipientPhone} />
          </Field>
          <Field label={L("الدولة *", "Country *")}>
            <Input name="destCountry" required maxLength={80} defaultValue={r.destCountry} />
          </Field>
          <Field label={L("المدينة", "City")}>
            <Input name="destCity" maxLength={80} defaultValue={r.destCity} />
          </Field>
          <Field label={L("العنوان", "Address")} className="sm:col-span-2">
            <Input name="destAddress" maxLength={300} defaultValue={r.destAddress} />
          </Field>
          <Field label={L("طريقة الشحن", "Method")}>
            <Input name="methodLabel" maxLength={160} defaultValue={r.methodLabel} />
          </Field>
          <Field label={L("الناقل", "Carrier")}>
            <Input name="carrierLabel" maxLength={120} defaultValue={r.carrierLabel} />
          </Field>
          <Field label={L("رقم التتبع", "Tracking number")}>
            <Input name="trackingNumber" maxLength={64} dir="ltr" defaultValue={r.trackingNumber ?? ""} />
          </Field>
          <div className="flex items-end gap-2 sm:col-span-2">
            <Button type="submit" loading={pending}>
              {L("حفظ التعديل", "Save changes")}
            </Button>
            <button type="button" className="rad-btn rad-gh" onClick={() => setEditing(false)}>
              {L("إلغاء", "Cancel")}
            </button>
          </div>
        </form>
      ) : null}

      {r.events.length ? (
        <details className="mt-3 text-[13px]">
          <summary className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-[color:var(--rad-tx2)]">
            <History className="size-4" aria-hidden /> {L(`سجل الشحنة (${r.events.length})`, `Shipment history (${r.events.length})`)}
          </summary>
          <ol className="mt-2 space-y-1.5 border-s border-[color:var(--rad-bd)] ps-3">
            {r.events.map((e, i) => (
              <li key={i}>
                <b>{S[e.status] ?? e.status}</b>
                <span className="text-[color:var(--rad-tx2)]"> · {e.atLabel}{e.actor ? ` · ${e.actor}` : ""}</span>
                {e.note ? <p className="text-[color:var(--rad-tx2)]">{e.note}</p> : null}
              </li>
            ))}
          </ol>
        </details>
      ) : null}

      {error ? (
        <p role="alert" className={`mt-3 ${formErrorClass}`}>
          {error}
        </p>
      ) : null}
    </li>
  );
}
