"use client";

import { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, Clock, Package, Plane, Search, Ship, Truck, Weight } from "lucide-react";
import { shippingSaveDestinationAction } from "@/app/shipping-admin-actions";
import type { BoardCountry, BoardMethod, DestinationPlan } from "@/lib/shipping/destination-board";

const CURRENCY_NAMES: Record<string, { ar: string; en: string }> = {
  USD: { ar: "دولار أمريكي", en: "US dollar" },
  AED: { ar: "درهم إماراتي", en: "UAE dirham" },
  SAR: { ar: "ريال سعودي", en: "Saudi riyal" },
  KWD: { ar: "دينار كويتي", en: "Kuwaiti dinar" },
  QAR: { ar: "ريال قطري", en: "Qatari riyal" },
  OMR: { ar: "ريال عُماني", en: "Omani rial" },
  BHD: { ar: "دينار بحريني", en: "Bahraini dinar" },
  JOD: { ar: "دينار أردني", en: "Jordanian dinar" },
  EUR: { ar: "يورو", en: "Euro" },
  TRY: { ar: "ليرة تركية", en: "Turkish lira" },
  SYP: { ar: "ليرة سورية", en: "Syrian pound" },
};

const MODE_ICON = { AIR: Plane, SEA: Ship, LAND: Truck, OTHER: Package } as const;

type Row = DestinationPlan["methods"][number];

function money(v: number, cur: string, ar: boolean) {
  try {
    return new Intl.NumberFormat(ar ? "ar" : "en", { style: "currency", currency: cur, maximumFractionDigits: 2 }).format(v);
  } catch {
    return `${v} ${cur}`;
  }
}

/** What a parcel of `kg` costs under one method's simple price. */
function priceFor(r: Row, kg: number) {
  if (r.basis === "PER_PARCEL") return r.amount;
  if (r.firstKgAmount != null && r.additionalKgAmount != null) return r.firstKgAmount + Math.max(0, kg - 1) * r.additionalKgAmount;
  return r.amount * kg;
}

/**
 * Shipping, simply: pick a destination, choose the one currency it pays in,
 * switch shipping methods on and give each a price — per parcel, or first kilo
 * and each kilo after. The customer's price is shown as it is typed.
 */
export function DestinationBoard({
  countries,
  methods,
  locale,
  initial,
}: {
  countries: BoardCountry[];
  methods: BoardMethod[];
  locale: "ar" | "en";
  initial: string | null;
}) {
  const ar = locale === "ar";
  const L = (a: string, e: string) => (ar ? a : e);
  const router = useRouter();
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<"all" | "on" | "none">("all");
  const [code, setCode] = useState<string | null>(initial ?? countries.find((c) => c.active)?.code ?? countries[0]?.code ?? null);
  const country = countries.find((c) => c.code === code) ?? null;

  const name = (c: { nameAr: string; nameEn: string }) => (ar ? c.nameAr || c.nameEn : c.nameEn || c.nameAr);
  const shown = countries.filter((c) => {
    if (filter === "on" && !c.active) return false;
    if (filter === "none" && c.rates.some((r) => r.active)) return false;
    if (!q.trim()) return true;
    const s = q.trim().toLowerCase();
    return `${c.nameAr} ${c.nameEn} ${c.code}`.toLowerCase().includes(s);
  });

  return (
    <div className="rad-dboard">
      <aside className="rad-dboard__list" aria-label={L("الوجهات", "Destinations")}>
        <label className="rad-dboard__search">
          <Search width={16} height={16} strokeWidth={1.5} aria-hidden />
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={L("ابحث عن دولة أو محافظة…", "Search a country or governorate…")}
            aria-label={L("بحث في الوجهات", "Search destinations")}
          />
        </label>
        <div className="rad-dboard__filters" role="group" aria-label={L("تصفية", "Filter")}>
          {(
            [
              ["all", L("الكل", "All")],
              ["on", L("متاحة", "Open")],
              ["none", L("بلا سعر", "No price")],
            ] as const
          ).map(([k, l]) => (
            <button key={k} type="button" aria-pressed={filter === k} onClick={() => setFilter(k)}>
              {l}
            </button>
          ))}
        </div>
        <ul>
          {shown.map((c) => {
            const live = c.rates.filter((r) => r.active).length;
            return (
              <li key={c.code}>
                <button
                  type="button"
                  aria-current={c.code === code || undefined}
                  onClick={() => {
                    setCode(c.code);
                    router.replace(`/admin/shipping?c=${encodeURIComponent(c.code)}`, { scroll: false });
                    // on a phone the settings sit under the list: take the admin there
                    if (window.innerWidth < 1100) {
                      const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
                      requestAnimationFrame(() =>
                        document.querySelector(".rad-dedit")?.scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "start" })
                      );
                    }
                  }}
                >
                  <span className="rad-dboard__dot" data-on={c.active && live > 0 ? "yes" : c.active ? "half" : undefined} aria-hidden />
                  <span className="rad-dboard__name">
                    <b>{name(c)}</b>
                    <small>
                      {live
                        ? L(`${live} ${live === 1 ? "طريقة" : "طرق"}`, `${live} method${live === 1 ? "" : "s"}`)
                        : L("لا سعر بعد", "No price yet")}
                    </small>
                  </span>
                  {c.currency && c.currency !== "MIX" ? <bdi className="rad-dboard__cur">{c.currency}</bdi> : null}
                </button>
              </li>
            );
          })}
          {!shown.length ? <li className="rad-dboard__none">{L("لا نتائج", "No results")}</li> : null}
        </ul>
      </aside>

      {country ? (
        <DestinationEditor key={country.code} country={country} methods={methods} ar={ar} name={name(country)} />
      ) : (
        <div className="rad-card rad-empty">{L("اختر وجهة", "Pick a destination")}</div>
      )}
    </div>
  );
}

function DestinationEditor({ country, methods, ar, name }: { country: BoardCountry; methods: BoardMethod[]; ar: boolean; name: string }) {
  const L = (a: string, e: string) => (ar ? a : e);
  const router = useRouter();
  const [pending, start] = useTransition();
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);
  const firstCur = country.currency && country.currency !== "MIX" ? country.currency : "USD";
  const [currency, setCurrency] = useState(firstCur);
  const [active, setActive] = useState(country.active);
  const rateOf = (id: string) => country.rates.find((r) => r.methodId === id);
  // methods to show: the house's active ones, plus any this destination already uses
  const usable = methods.filter((m) => m.active || rateOf(m.id));
  const [rows, setRows] = useState<Row[]>(() =>
    usable.map((m) => {
      const r = rateOf(m.id);
      const perKg = r?.basis === "PER_KG";
      return {
        methodId: m.id,
        on: Boolean(r?.active),
        basis: perKg ? "PER_KG" : "PER_PARCEL",
        amount: r && !r.tiered ? r.amount : 0,
        firstKgAmount: perKg ? (r?.firstKgAmount ?? r?.amount ?? null) : null,
        additionalKgAmount: perKg ? (r?.additionalKgAmount ?? r?.amount ?? null) : null,
        approve: false,
      };
    })
  );
  const [dirty, setDirty] = useState(false);
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
  const edit = (id: string, patch: Partial<Row>) => {
    setRows((rs) => rs.map((r) => (r.methodId === id ? { ...r, ...patch } : r)));
    setDirty(true);
    setNote(null);
  };
  const on = rows.filter((r) => r.on);
  const tieredOn = (id: string) => rateOf(id)?.tiered ?? false;
  const problems = on.filter(
    (r) =>
      !tieredOn(r.methodId) &&
      (r.basis === "PER_PARCEL" ? !(r.amount > 0) : !(r.firstKgAmount != null && r.firstKgAmount > 0 && r.additionalKgAmount != null && r.additionalKgAmount >= 0))
  );
  const samples = [1, 3, 5];
  const methodName = (m: BoardMethod) => (ar ? m.labelAr || m.labelEn : m.labelEn || m.labelAr);

  // what this destination already uses first; the house's other methods on request
  const used = usable.filter((m) => rateOf(m.id));
  const others = usable.filter((m) => !rateOf(m.id));
  const currencyMoved = currency !== firstCur && rows.some((r) => r.on && !tieredOn(r.methodId) && (r.amount || r.firstKgAmount || r.additionalKgAmount));
  const card = (m: BoardMethod) => {
            const r = rows.find((x) => x.methodId === m.id)!;
            const rate = rateOf(m.id);
            const Icon = MODE_ICON[(m.mode as keyof typeof MODE_ICON) ?? "OTHER"] ?? Package;
            const eta =
              m.etaMinDays != null || m.etaMaxDays != null
                ? L(`${m.etaMinDays ?? "؟"}–${m.etaMaxDays ?? "؟"} يوماً`, `${m.etaMinDays ?? "?"}–${m.etaMaxDays ?? "?"} days`)
                : null;
            return (
              <article key={m.id} className="rad-dmeth" data-on={r.on || undefined}>
                <label className="rad-dmeth__top">
                  <span className="rad-chip rad-c-ac">
                    <Icon width={16} height={16} strokeWidth={1.5} aria-hidden />
                  </span>
                  <span className="rad-dmeth__name">
                    <b>{methodName(m)}</b>
                    {eta ? (
                      <small>
                        <Clock width={12} height={12} strokeWidth={1.5} aria-hidden /> {eta}
                      </small>
                    ) : null}
                  </span>
                  <span className="rad-switch">
                    <input type="checkbox" checked={r.on} onChange={(e) => edit(m.id, { on: e.target.checked })} aria-label={methodName(m)} />
                    <span aria-hidden />
                  </span>
                </label>
                {r.on && rate?.tiered ? (
                  <p className="rad-dmeth__tiered">
                    <Weight width={14} height={14} strokeWidth={1.5} aria-hidden />
                    {L(`جدول أوزان مستورد (${rate.tierCount} شريحة) بعملة ${rate.currency}. يبقى كما هو.`, `Imported weight table (${rate.tierCount} bands) in ${rate.currency}. Kept as it is.`)}{" "}
                    <Link href="/admin/shipping/rates" prefetch={false}>
                      {L("تعديله", "Edit it")}
                    </Link>
                  </p>
                ) : r.on ? (
                  <div className="rad-dmeth__price">
                    <div className="rad-pse__seg" role="radiogroup" aria-label={L("طريقة الحساب", "How it is priced")}>
                      {(
                        [
                          ["PER_PARCEL", L("سعر ثابت للطرد", "Flat per parcel")],
                          ["PER_KG", L("حسب الوزن", "By weight")],
                        ] as const
                      ).map(([b, l]) => (
                        <label key={b} data-on={r.basis === b || undefined}>
                          <input
                            type="radio"
                            name={`basis-${m.id}`}
                            checked={r.basis === b}
                            onChange={() =>
                              edit(m.id, {
                                basis: b,
                                firstKgAmount: b === "PER_KG" ? (r.firstKgAmount ?? (r.amount || null)) : r.firstKgAmount,
                                additionalKgAmount: b === "PER_KG" ? (r.additionalKgAmount ?? (r.amount || null)) : r.additionalKgAmount,
                              })
                            }
                          />
                          {l}
                        </label>
                      ))}
                    </div>
                    {rate && !rate.verified ? (
                      <label className="rad-dmeth__approve">
                        <input type="checkbox" checked={Boolean(r.approve)} onChange={(e) => edit(m.id, { approve: e.target.checked })} />
                        <span>
                          <b>{L("غير معتمد — مخفي عن العملاء", "Not approved — hidden from customers")}</b>
                          {L("اعتمده كما هو، أو اكتب سعراً جديداً فيُعتمد.", "Approve it as it is, or type a new price to approve it.")}
                        </span>
                      </label>
                    ) : null}
                    {r.basis === "PER_PARCEL" ? (
                      <MoneyField review={currencyMoved} label={L("سعر الطرد", "Per parcel")} value={r.amount} cur={currency} onChange={(v) => edit(m.id, { amount: v ?? 0 })} />
                    ) : (
                      <div className="rad-dmeth__two">
                        <MoneyField review={currencyMoved} label={L("أول كيلو", "First kilo")} value={r.firstKgAmount} cur={currency} onChange={(v) => edit(m.id, { firstKgAmount: v })} />
                        <MoneyField review={currencyMoved} label={L("كل كيلو بعده", "Each kilo after")} value={r.additionalKgAmount} cur={currency} onChange={(v) => edit(m.id, { additionalKgAmount: v })} />
                      </div>
                    )}
                  </div>
                ) : null}
              </article>
            );
  };

  const save = () =>
    start(async () => {
      const res = await shippingSaveDestinationAction({ countryCode: country.code, active, currency, methods: rows });
      if (res && "ok" in res && res.ok && "changed" in res) {
        setDirty(false);
        setNote({ ok: true, text: L("حُفظ. الأسعار معتمدة وتظهر للعملاء والتجار الآن.", "Saved. The prices are approved and live for customers and traders.") });
        router.refresh();
      } else {
        const err = res && "error" in res ? String(res.error) : "";
        setNote({
          ok: false,
          text:
            err === "DUPLICATE"
              ? L("يوجد سعر آخر بنفس الطريقة والأساس. عدّله من الخيارات المتقدمة.", "Another rate already uses this method and basis. Edit it under advanced options.")
              : err === "VALIDATION"
                ? L("تحقّق من الأسعار: يجب أن تكون أرقاماً أكبر من صفر.", "Check the prices: they must be numbers above zero.")
                : L("تعذّر الحفظ. حاول مرة أخرى.", "Could not save. Try again."),
        });
      }
    });

  return (
    <section className="rad-dedit" aria-label={name}>
      <header className="rad-dedit__head">
        <div>
          <h2>{name}</h2>
          <p>
            <bdi dir="ltr">{country.code}</bdi>
            {country.currency === "MIX" ? <> · {L("أسعارها بأكثر من عملة؛ اختر واحدة لتوحيدها", "Its prices use several currencies; pick one to unify them")}</> : null}
          </p>
        </div>
        <label className="rad-switch">
          <input type="checkbox" checked={active} onChange={(e) => { setActive(e.target.checked); setDirty(true); }} />
          <span aria-hidden />
          {active ? L("متاحة للشحن", "Open for shipping") : L("مغلقة", "Closed")}
        </label>
      </header>

      <div className="rad-dedit__block">
        <h3>{L("العملة", "Currency")}</h3>
        <p className="rad-dedit__hint">{L("كل أسعار هذه الوجهة بهذه العملة فقط، وهكذا يراها العميل.", "Every price for this destination is in this currency only, as the customer sees it.")}</p>
        <div className="rad-dedit__curs" role="radiogroup" aria-label={L("العملة", "Currency")}>
          {Object.keys(CURRENCY_NAMES).map((c) => (
            <label key={c} data-on={currency === c || undefined}>
              <input type="radio" name={`cur-${country.code}`} checked={currency === c} onChange={() => { setCurrency(c); setDirty(true); setNote(null); }} />
              <b dir="ltr">{c}</b>
              <small>{ar ? CURRENCY_NAMES[c]!.ar : CURRENCY_NAMES[c]!.en}</small>
            </label>
          ))}
        </div>
        {currencyMoved ? (
          <p className="rad-dedit__warn" role="alert">
            {L(
              `غيّرت العملة من ${firstCur} إلى ${currency}. الأرقام لا تُحوَّل تلقائياً: راجع كل سعر أدناه واكتبه بالـ${currency}.`,
              `You changed the currency from ${firstCur} to ${currency}. Amounts are not converted: check every price below and enter it in ${currency}.`
            )}
          </p>
        ) : null}
      </div>

      <div className="rad-dedit__block">
        <h3>{L("طرق الشحن المتاحة", "Shipping methods offered")}</h3>
        <div className="rad-dedit__methods">
          {used.map(card)}
          {others.length ? (
            <details className="rad-dmore" open={used.length === 0 || undefined}>
              <summary>
                {L(`إضافة طريقة شحن أخرى (${others.length})`, `Add another shipping method (${others.length})`)}
              </summary>
              <div className="rad-dedit__methods">{others.map(card)}</div>
            </details>
          ) : null}
          {!usable.length ? (
            <p className="rad-dedit__hint">
              {L("لا طرق شحن بعد. ", "No shipping methods yet. ")}
              <Link href="/admin/shipping/methods" prefetch={false}>
                {L("أضف طريقة", "Add a method")}
              </Link>
            </p>
          ) : null}
        </div>
      </div>

      <div className="rad-dedit__block rad-dedit__see">
        <h3>{L("ما يدفعه العميل", "What the customer pays")}</h3>
        {on.length ? (
          <table>
            <thead>
              <tr>
                <th scope="col">{L("الطريقة", "Method")}</th>
                {samples.map((kg) => (
                  <th key={kg} scope="col">
                    {L(`طرد ${kg} كغ`, `${kg} kg parcel`)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {on.map((r) => {
                const m = usable.find((x) => x.id === r.methodId)!;
                return (
                  <tr key={r.methodId}>
                    <th scope="row">{methodName(m)}</th>
                    {samples.map((kg) => (
                      <td key={kg}>{tieredOn(r.methodId) ? "—" : <bdi dir="ltr">{money(priceFor(r, kg), currency, ar)}</bdi>}</td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
          </table>
        ) : (
          <p className="rad-dedit__hint">{L("فعّل طريقة واحدة على الأقل ليظهر سعر للعميل.", "Switch on at least one method for a price to show.")}</p>
        )}
      </div>

      <footer className="rad-dedit__save">
        {note ? (
          <p role="status" data-ok={note.ok || undefined}>
            {note.ok ? <Check width={15} height={15} strokeWidth={1.75} aria-hidden /> : null}
            {note.text}
          </p>
        ) : problems.length ? (
          <p role="status">{L("أكمل سعر كل طريقة مفعّلة.", "Fill in a price for every method switched on.")}</p>
        ) : dirty ? (
          <p role="status">{L("تغييرات غير محفوظة", "Unsaved changes")}</p>
        ) : null}
        <Link href="/admin/shipping/rates" prefetch={false} className="rad-btn rad-gh">
          {L("خيارات متقدمة", "Advanced options")}
        </Link>
        <button type="button" className="rad-btn rad-pri" onClick={save} disabled={pending || !dirty || problems.length > 0}>
          {pending ? L("جارٍ الحفظ…", "Saving…") : L("حفظ الوجهة", "Save destination")}
        </button>
      </footer>
    </section>
  );
}

function MoneyField({ label, value, cur, onChange, review }: { label: string; value: number | null; cur: string; onChange: (v: number | null) => void; review?: boolean }) {
  const [text, setText] = useState(value == null || value === 0 ? "" : String(value));
  return (
    <label className="rad-pse__f rad-money" data-review={review || undefined}>
      <span>{label}</span>
      <span className="rad-money__in">
        <input
          inputMode="decimal"
          dir="ltr"
          value={text}
          onChange={(e) => {
            const t = e.target.value.replace(/[^\d.]/g, "");
            setText(t);
            const v = t === "" ? null : Number(t);
            onChange(v != null && Number.isFinite(v) ? v : null);
          }}
        />
        <bdi dir="ltr">{cur}</bdi>
      </span>
    </label>
  );
}
