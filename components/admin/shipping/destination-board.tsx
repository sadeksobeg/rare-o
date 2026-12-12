"use client";

import { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, ChevronDown, Clock, Package, Plane, Plus, Search, Ship, Trash2, Truck, Weight, X } from "lucide-react";
import {
  shippingCreateBoardMethodAction,
  shippingRemoveDestinationMethodAction,
  shippingSaveDestinationAction,
} from "@/app/shipping-admin-actions";
import type { Band, BoardCountry, BoardMethod, DestinationPlan } from "@/lib/shipping/destination-board";
import { badgeLabel, computeMethodBadges, type QuoteMethodUi } from "@/lib/shipping/quote-ui";

const CURRENCIES: [string, string, string][] = [
  ["USD", "دولار", "Dollar"],
  ["AED", "درهم", "Dirham"],
  ["SAR", "ريال سعودي", "Saudi riyal"],
  ["KWD", "دينار كويتي", "Kuwaiti dinar"],
  ["QAR", "ريال قطري", "Qatari riyal"],
  ["OMR", "ريال عُماني", "Omani rial"],
  ["BHD", "دينار بحريني", "Bahraini dinar"],
  ["JOD", "دينار أردني", "Jordanian dinar"],
  ["EUR", "يورو", "Euro"],
  ["TRY", "ليرة تركية", "Turkish lira"],
  ["SYP", "ليرة سورية", "Syrian pound"],
];

const MODE_ICON = { AIR: Plane, SEA: Ship, LAND: Truck, OTHER: Package } as const;

type Row = DestinationPlan["methods"][number] & { bands: Band[] };

/** "60.00 USD", isolated left-to-right so Arabic pages don't flip it into "$US 60.00". */
function money(v: number, cur: string, ar?: boolean) {
  void ar; // kept for callers; digits stay Latin on both locales
  const n = v.toLocaleString("en-US", { minimumFractionDigits: v % 1 ? 2 : 0, maximumFractionDigits: 2 });
  return `\u2066${n}\u00A0${cur}\u2069`;
}

/** What a parcel of `kg` costs under one method's price. */
function priceFor(r: Row, kg: number): number | null {
  if (r.basis === "PER_PARCEL") return r.amount;
  if (r.basis === "TIERED_PER_PARCEL") {
    const sorted = [...r.bands].sort((a, b) => (a.upTo ?? Infinity) - (b.upTo ?? Infinity));
    return sorted.find((b) => b.upTo == null || kg <= b.upTo)?.amount ?? null;
  }
  if (r.firstKgAmount != null && r.additionalKgAmount != null) return r.firstKgAmount + Math.max(0, kg - 1) * r.additionalKgAmount;
  return r.amount * kg;
}

function bandsOk(b: Band[]) {
  if (!b.length || b.some((x) => !(x.amount > 0))) return false;
  const closed = b.filter((x) => x.upTo != null).map((x) => x.upTo!);
  return closed.every((v) => v > 0) && new Set(closed).size === closed.length && b.filter((x) => x.upTo == null).length <= 1;
}

/**
 * Shipping, simply. The destinations in use on one side; on the other, the
 * chosen one: its currency, its shipping methods and what each costs — flat,
 * by the kilo, or in weight bands — with the customer's price as it is typed.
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
  const inUse = (c: BoardCountry) => c.rates.some((r) => r.active);
  const used = countries.filter(inUse);
  const [code, setCode] = useState<string | null>(initial ?? used[0]?.code ?? null);
  const [adding, setAdding] = useState(false);
  const [q, setQ] = useState("");
  const country = countries.find((c) => c.code === code) ?? null;
  const name = (c: { nameAr: string; nameEn: string }) => (ar ? c.nameAr || c.nameEn : c.nameEn || c.nameAr);
  // the destination being opened shows in the list even before it has a price
  const listed = country && !inUse(country) ? [...used, country] : used;
  const others = countries.filter((c) => !listed.includes(c) && `${c.nameAr} ${c.nameEn} ${c.code}`.toLowerCase().includes(q.trim().toLowerCase()));

  const pick = (c: string) => {
    setCode(c);
    setAdding(false);
    setQ("");
    router.replace(`/admin/shipping?c=${encodeURIComponent(c)}`, { scroll: false });
    if (window.innerWidth < 1100) {
      const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      requestAnimationFrame(() => document.querySelector(".sb-edit")?.scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "start" }));
    }
  };

  return (
    <div className="sb">
      <aside className="sb-side" aria-label={L("الوجهات", "Destinations")}>
        <div className="sb-side__head">
          <b>{L("الوجهات المفعّلة", "Destinations in use")}</b>
          <span>{used.length}</span>
        </div>
        <ul className="sb-list">
          {listed.map((c) => {
            const live = c.rates.filter((r) => r.active).length;
            return (
              <li key={c.code}>
                <button type="button" aria-current={c.code === code || undefined} onClick={() => pick(c.code)}>
                  <span className="sb-list__name">
                    <b>{name(c)}</b>
                    <small>
                      {live ? L(`${live} ${live === 1 ? "طريقة شحن" : "طرق شحن"}`, `${live} method${live === 1 ? "" : "s"}`) : L("جديدة · بلا سعر", "New · no price")}
                      {!c.active ? L(" · مغلقة", " · closed") : ""}
                    </small>
                  </span>
                  {c.currency && c.currency !== "MIX" ? <bdi className="sb-cur">{c.currency}</bdi> : null}
                </button>
              </li>
            );
          })}
          {!listed.length ? <li className="sb-empty">{L("لا وجهات بعد", "No destinations yet")}</li> : null}
        </ul>
        {adding ? (
          <div className="sb-add">
            <label className="sb-search">
              <Search width={15} height={15} strokeWidth={1.5} aria-hidden />
              <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder={L("ابحث عن دولة أو محافظة…", "Search a country or governorate…")} aria-label={L("بحث", "Search")} />
              <button type="button" onClick={() => setAdding(false)} aria-label={L("إغلاق", "Close")}>
                <X width={15} height={15} strokeWidth={1.5} aria-hidden />
              </button>
            </label>
            <ul className="sb-list sb-list--pick">
              {others.slice(0, 60).map((c) => (
                <li key={c.code}>
                  <button type="button" onClick={() => pick(c.code)}>
                    <span className="sb-list__name">
                      <b>{name(c)}</b>
                      <small dir="ltr">{c.code}</small>
                    </span>
                    <Plus width={15} height={15} strokeWidth={1.5} aria-hidden />
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <button type="button" className="sb-addbtn" onClick={() => setAdding(true)}>
            <Plus width={16} height={16} strokeWidth={1.5} aria-hidden />
            {L("إضافة وجهة", "Add a destination")}
          </button>
        )}
      </aside>

      {country ? (
        <Editor key={country.code} country={country} methods={methods} ar={ar} name={name(country)} />
      ) : (
        <div className="sb-edit sb-blank">{L("اختر وجهة أو أضف واحدة", "Pick a destination or add one")}</div>
      )}
    </div>
  );
}

function Editor({ country, methods, ar, name }: { country: BoardCountry; methods: BoardMethod[]; ar: boolean; name: string }) {
  const L = (a: string, e: string) => (ar ? a : e);
  const router = useRouter();
  const [pending, start] = useTransition();
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);
  const firstCur = country.currency && country.currency !== "MIX" ? country.currency : "USD";
  const [currency, setCurrency] = useState(firstCur);
  const [active, setActive] = useState(country.active);
  /** Any rate row for the method (incl. soft-disabled) — reused when re-adding. */
  const rateOf = (id: string) => country.rates.find((r) => r.methodId === id);
  /** Active assignment only — soft-deleted rates stay out of the destination list. */
  const activeRateOf = (id: string) => country.rates.find((r) => r.methodId === id && r.active);
  const [extra, setExtra] = useState<BoardMethod[]>([]);
  const all = [...methods, ...extra.filter((x) => !methods.some((m) => m.id === x.id))];
  const usable = all.filter((m) => m.active || activeRateOf(m.id) || rateOf(m.id));
  const initRow = (m: BoardMethod, on = false): Row => {
    const r = rateOf(m.id);
    const basis = r?.basis === "PER_KG" ? "PER_KG" : r?.basis === "TIERED_PER_PARCEL" ? "TIERED_PER_PARCEL" : "PER_PARCEL";
    return {
      methodId: m.id,
      on: on || Boolean(r?.active),
      basis,
      amount: r && !r.tiered && basis === "PER_PARCEL" ? r.amount : 0,
      firstKgAmount: basis === "PER_KG" ? (r?.firstKgAmount ?? r?.amount ?? null) : null,
      additionalKgAmount: basis === "PER_KG" ? (r?.additionalKgAmount ?? r?.amount ?? null) : null,
      bands: r?.bands ?? [
        { upTo: 1, amount: 0 },
        { upTo: null, amount: 0 },
      ],
      approve: false,
    };
  };
  const [rows, setRows] = useState<Row[]>(() => usable.filter((m) => activeRateOf(m.id)).map((m) => initRow(m)));
  const [open, setOpen] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);
  const [making, setMaking] = useState(false);
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
  const touch = () => {
    setDirty(true);
    setNote(null);
  };
  const edit = (id: string, patch: Partial<Row>) => {
    setRows((rs) => rs.map((r) => (r.methodId === id ? { ...r, ...patch } : r)));
    touch();
  };
  const imported = (id: string) => rateOf(id)?.tiered ?? false;
  const valid = (r: Row) =>
    imported(r.methodId) ||
    (r.basis === "PER_PARCEL"
      ? r.amount > 0
      : r.basis === "PER_KG"
        ? r.firstKgAmount != null && r.firstKgAmount > 0 && r.additionalKgAmount != null && r.additionalKgAmount >= 0
        : bandsOk(r.bands));
  const onRows = rows.filter((r) => r.on);
  const problems = onRows.filter((r) => !valid(r));
  const moved = currency !== firstCur && onRows.some((r) => !imported(r.methodId) && (r.amount || r.firstKgAmount || r.bands.some((b) => b.amount)));
  const mName = (m: BoardMethod) => (ar ? m.labelAr || m.labelEn : m.labelEn || m.labelAr);
  const eta = (m: BoardMethod) =>
    m.etaMinDays != null || m.etaMaxDays != null ? L(`${m.etaMinDays ?? "؟"}–${m.etaMaxDays ?? "؟"} يوماً`, `${m.etaMinDays ?? "?"}–${m.etaMaxDays ?? "?"} days`) : null;
  const summary = (r: Row) => {
    if (imported(r.methodId)) return L("جدول أوزان مستورد", "Imported weight table");
    if (!valid(r)) return L("أكمل السعر", "Add a price");
    if (r.basis === "PER_PARCEL") return `${money(r.amount, currency, ar)} ${L("للطرد", "per parcel")}`;
    if (r.basis === "PER_KG") return `${money(r.firstKgAmount ?? 0, currency, ar)} ${L("أول كيلو", "first kilo")} · +${money(r.additionalKgAmount ?? 0, currency, ar)}`;
    return L(`${r.bands.length} شرائح وزن`, `${r.bands.length} weight bands`);
  };

  const removeMethod = (methodId: string) => {
    const m = all.find((x) => x.id === methodId);
    const label = m ? mName(m) : methodId;
    const hasRate = Boolean(rateOf(methodId));
    const msg = hasRate
      ? L(
          `إزالة «${label}» من هذه الوجهة؟ تُعطَّل أسعارها هنا فقط — كتالوج الطرق العام يبقى.`,
          `Remove “${label}” from this destination? Its rates here are deactivated only — the global method catalog stays.`
        )
      : L(`إزالة «${label}» من هذه الوجهة؟`, `Remove “${label}” from this destination?`);
    if (!window.confirm(msg)) return;
    start(async () => {
      if (hasRate) {
        const res = await shippingRemoveDestinationMethodAction({ countryCode: country.code, methodId });
        if (!res || !("ok" in res) || !res.ok) {
          setNote({ ok: false, text: L("تعذّر إزالة الطريقة من الوجهة.", "Could not remove the method from this destination.") });
          return;
        }
      }
      setRows((rs) => rs.filter((r) => r.methodId !== methodId));
      if (open === methodId) setOpen(null);
      setNote({
        ok: true,
        text: L("أُزيلت الطريقة من هذه الوجهة.", "Method removed from this destination."),
      });
      router.refresh();
    });
  };

  /** Customer-pays preview badges at 1 kg (system-computed; no invented ETAs). */
  const payBadges = (() => {
    const quoteRows: QuoteMethodUi[] = [];
    for (const r of onRows) {
      if (imported(r.methodId) || !valid(r)) continue;
      const m = all.find((x) => x.id === r.methodId);
      if (!m) continue;
      const amount = priceFor(r, 1);
      if (amount == null) continue;
      quoteRows.push({
        code: m.id,
        labelAr: m.labelAr,
        labelEn: m.labelEn,
        mode: m.mode ?? null,
        speed: null,
        security: null,
        consolidation: false,
        note: null,
        amount,
        currency,
        alternate: null,
        etaMinDays: m.etaMinDays,
        etaMaxDays: m.etaMaxDays,
      });
    }
    return computeMethodBadges(quoteRows);
  })();

  const save = () =>
    start(async () => {
      const res = await shippingSaveDestinationAction({ countryCode: country.code, active, currency, methods: rows });
      if (res && "ok" in res && res.ok && "changed" in res) {
        setDirty(false);
        setNote({ ok: true, text: L("حُفظت الوجهة. الأسعار تظهر للعملاء والتجار الآن.", "Saved. The prices are live for customers and traders.") });
        router.refresh();
      } else {
        const err = res && "error" in res ? String(res.error) : "";
        setNote({
          ok: false,
          text:
            err === "DUPLICATE"
              ? L("يوجد سعر آخر لنفس الطريقة بنفس طريقة الحساب. عدّله من الخيارات المتقدمة.", "Another rate already uses this method and basis. Edit it under advanced options.")
              : err === "VALIDATION"
                ? L("تحقّق من الأسعار والشرائح: أرقام أكبر من صفر، وحدود وزن مختلفة.", "Check prices and bands: numbers above zero, distinct weight limits.")
                : L("تعذّر الحفظ. حاول مرة أخرى.", "Could not save. Try again."),
        });
      }
    });

  return (
    <section className="sb-edit" aria-label={name}>
      <header className="sb-head">
        <div>
          <h2>{name}</h2>
          <p>
            <bdi dir="ltr">{country.code}</bdi>
            <span aria-hidden> · </span>
            <label className="sb-cursel">
              <span>{L("العملة", "Currency")}</span>
              <span className="sb-cursel__ctrl">
                <select
                  value={currency}
                  onChange={(e) => {
                    setCurrency(e.target.value);
                    touch();
                  }}
                >
                  {CURRENCIES.map(([c, a, e]) => (
                    <option key={c} value={c}>
                      {c} — {ar ? a : e}
                    </option>
                  ))}
                </select>
                <ChevronDown width={14} height={14} strokeWidth={1.75} aria-hidden />
              </span>
            </label>
          </p>
        </div>
        <label className="rad-switch">
          <input
            type="checkbox"
            checked={active}
            onChange={(e) => {
              setActive(e.target.checked);
              touch();
            }}
          />
          <span aria-hidden />
          {active ? L("متاحة للشحن", "Open for shipping") : L("مغلقة", "Closed")}
        </label>
      </header>
      {moved ? (
        <p className="sb-warn" role="alert">
          {L(
            `غيّرت العملة من ${firstCur} إلى ${currency}. الأرقام لا تُحوَّل تلقائياً: راجع كل سعر واكتبه بالـ${currency}.`,
            `Currency changed from ${firstCur} to ${currency}. Amounts are not converted: re-enter each price in ${currency}.`
          )}
        </p>
      ) : null}
      {country.currency === "MIX" ? (
        <p className="sb-warn">{L("أسعار هذه الوجهة بأكثر من عملة؛ الحفظ يوحّدها على العملة المختارة.", "This destination's prices use several currencies; saving unifies them.")}</p>
      ) : null}

      <ol className="sb-methods">
        {rows.map((r) => {
          const m = all.find((x) => x.id === r.methodId);
          if (!m) return null;
          const rate = activeRateOf(m.id) ?? (r.on ? rateOf(m.id) : undefined);
          const Icon = MODE_ICON[(m.mode as keyof typeof MODE_ICON) ?? "OTHER"] ?? Package;
          const isOpen = open === m.id;
          // Soft-deleted / never-assigned methods are offered under "add a method"
          if (!r.on && !activeRateOf(m.id) && !isOpen) return null;
          return (
            <li key={m.id} className="sb-m" data-on={r.on || undefined} data-open={isOpen || undefined}>
              <div className="sb-m__top">
                <span className="sb-m__icon">
                  <Icon width={17} height={17} strokeWidth={1.5} aria-hidden />
                </span>
                <button type="button" className="sb-m__title" onClick={() => setOpen(isOpen ? null : m.id)} aria-expanded={isOpen}>
                  <b>{mName(m)}</b>
                  <small>
                    {r.on ? summary(r) : L("متوقفة لهذه الوجهة", "Off for this destination")}
                    {eta(m) ? (
                      <>
                        {" · "}
                        <Clock width={11} height={11} strokeWidth={1.75} aria-hidden /> {eta(m)}
                      </>
                    ) : null}
                  </small>
                </button>
                {rate && !rate.verified && r.on ? <span className="sb-tag">{L("غير معتمد", "Not approved")}</span> : null}
                <button
                  type="button"
                  className="sb-m__del"
                  onClick={() => removeMethod(m.id)}
                  disabled={pending}
                  aria-label={L(`إزالة ${mName(m)} من الوجهة`, `Remove ${mName(m)} from destination`)}
                  title={L("إزالة من هذه الوجهة", "Remove from this destination")}
                >
                  <Trash2 width={15} height={15} strokeWidth={1.5} aria-hidden />
                </button>
                <label className="rad-switch">
                  <input
                    type="checkbox"
                    checked={r.on}
                    onChange={(e) => {
                      edit(m.id, { on: e.target.checked });
                      if (e.target.checked) setOpen(m.id);
                    }}
                    aria-label={mName(m)}
                  />
                  <span aria-hidden />
                </label>
              </div>
              {isOpen && r.on ? (
                imported(m.id) ? (
                  <p className="sb-m__note">
                    <Weight width={14} height={14} strokeWidth={1.5} aria-hidden />
                    {L(`جدول أوزان مستورد (${rate?.tierCount} شريحة) بعملة ${rate?.currency}. يبقى كما هو.`, `Imported weight table (${rate?.tierCount} bands) in ${rate?.currency}. Kept as is.`)}{" "}
                    <Link href="/admin/shipping/rates" prefetch={false}>
                      {L("تعديله", "Edit it")}
                    </Link>
                  </p>
                ) : (
                  <div className="sb-m__body">
                    <div className="sb-seg" role="radiogroup" aria-label={L("طريقة الحساب", "How it is priced")}>
                      {(
                        [
                          ["PER_PARCEL", L("سعر ثابت للطرد", "Flat per parcel")],
                          ["PER_KG", L("حسب الكيلو", "By the kilo")],
                          ["TIERED_PER_PARCEL", L("شرائح وزن", "Weight bands")],
                        ] as const
                      ).map(([b, l]) => (
                        <label key={b} data-on={r.basis === b || undefined}>
                          <input type="radio" name={`b-${m.id}`} checked={r.basis === b} onChange={() => edit(m.id, { basis: b })} />
                          {l}
                        </label>
                      ))}
                    </div>
                    {r.basis === "PER_PARCEL" ? (
                      <Money label={L("سعر الطرد", "Per parcel")} value={r.amount} cur={currency} review={moved} onChange={(v) => edit(m.id, { amount: v ?? 0 })} />
                    ) : r.basis === "PER_KG" ? (
                      <div className="sb-two">
                        <Money label={L("أول كيلو", "First kilo")} value={r.firstKgAmount} cur={currency} review={moved} onChange={(v) => edit(m.id, { firstKgAmount: v })} />
                        <Money label={L("كل كيلو بعده", "Each kilo after")} value={r.additionalKgAmount} cur={currency} review={moved} onChange={(v) => edit(m.id, { additionalKgAmount: v })} />
                      </div>
                    ) : (
                      <Bands bands={r.bands} cur={currency} ar={ar} review={moved} onChange={(bands) => edit(m.id, { bands })} />
                    )}
                    {rate && !rate.verified ? (
                      <label className="sb-approve">
                        <input type="checkbox" checked={Boolean(r.approve)} onChange={(e) => edit(m.id, { approve: e.target.checked })} />
                        <span>{L("غير معتمد — مخفي عن العملاء. اعتمده كما هو، أو اكتب سعراً جديداً فيُعتمد.", "Not approved — hidden from customers. Approve as is, or type a new price.")}</span>
                      </label>
                    ) : null}
                  </div>
                )
              ) : null}
            </li>
          );
        })}
      </ol>

      <AddMethod
        ar={ar}
        offered={usable.filter((m) => {
          const row = rows.find((r) => r.methodId === m.id);
          if (row?.on) return false;
          if (row && activeRateOf(m.id)) return false;
          if (!row && activeRateOf(m.id)) return false;
          return true;
        })}
        mName={mName}
        open={making}
        setOpen={setMaking}
        onPick={(id) => {
          setRows((rs) => {
            if (rs.some((r) => r.methodId === id)) {
              return rs.map((r) => (r.methodId === id ? { ...r, on: true } : r));
            }
            const m = all.find((x) => x.id === id);
            return m ? [...rs, initRow(m, true)] : rs;
          });
          setOpen(id);
          touch();
        }}
        onCreated={(m) => {
          setExtra((x) => [...x, m]);
          setRows((rs) => [...rs, initRow(m, true)]);
          setOpen(m.id);
          touch();
        }}
      />

      <div className="sb-see">
        <h3>{L("ما يدفعه العميل", "What the customer pays")}</h3>
        {onRows.length ? (
          <table>
            <thead>
              <tr>
                <th scope="col">{L("الطريقة", "Method")}</th>
                {[1, 3, 10].map((kg) => (
                  <th key={kg} scope="col">
                    {L(`${kg} كغ`, `${kg} kg`)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {onRows.map((r) => {
                const m = all.find((x) => x.id === r.methodId)!;
                const badges = payBadges.get(m.id) ?? [];
                return (
                  <tr key={r.methodId} data-cheapest={badges.includes("cheapest") || undefined} data-fastest={badges.includes("fastest") || undefined}>
                    <th scope="row">
                      <span className="sb-see__name">{mName(m)}</span>
                      {badges.length ? (
                        <span className="sb-see__badges">
                          {badges.map((b) => (
                            <span key={b} className="sb-see__badge" data-kind={b}>
                              {badgeLabel(b, ar ? "ar" : "en")}
                            </span>
                          ))}
                        </span>
                      ) : null}
                    </th>
                    {[1, 3, 10].map((kg) => {
                      const v = imported(r.methodId) || !valid(r) ? null : priceFor(r, kg);
                      return <td key={kg}>{v == null ? "—" : <bdi dir="ltr">{money(v, currency, ar)}</bdi>}</td>;
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        ) : (
          <p>{L("فعّل طريقة شحن ليظهر سعر للعميل.", "Switch a method on for a price to show.")}</p>
        )}
      </div>

      <footer className="sb-save">
        {note ? (
          <p role="status" data-ok={note.ok || undefined}>
            {note.ok ? <Check width={15} height={15} strokeWidth={1.75} aria-hidden /> : null}
            {note.text}
          </p>
        ) : problems.length ? (
          <p role="status">{L("أكمل سعر كل طريقة مفعّلة.", "Fill in a price for every method switched on.")}</p>
        ) : dirty ? (
          <p role="status">{L("تغييرات غير محفوظة", "Unsaved changes")}</p>
        ) : (
          <p />
        )}
        <Link href="/admin/shipping/rates" prefetch={false} className="rad-btn rad-gh">
          {L("متقدم", "Advanced")}
        </Link>
        <button type="button" className="rad-btn rad-pri" onClick={save} disabled={pending || !dirty || problems.length > 0}>
          {pending ? L("جارٍ الحفظ…", "Saving…") : L("حفظ الوجهة", "Save destination")}
        </button>
      </footer>
    </section>
  );
}

function AddMethod({
  ar,
  offered,
  mName,
  open,
  setOpen,
  onPick,
  onCreated,
}: {
  ar: boolean;
  offered: BoardMethod[];
  mName: (m: BoardMethod) => string;
  open: boolean;
  setOpen: (v: boolean) => void;
  onPick: (id: string) => void;
  onCreated: (m: BoardMethod) => void;
}) {
  const L = (a: string, e: string) => (ar ? a : e);
  const [pending, start] = useTransition();
  const [f, setF] = useState({ labelAr: "", labelEn: "", mode: "AIR", min: "", max: "" });
  const [err, setErr] = useState("");
  if (!open) {
    return (
      <button type="button" className="sb-addm" onClick={() => setOpen(true)}>
        <Plus width={16} height={16} strokeWidth={1.75} aria-hidden />
        {L("إضافة طريقة شحن", "Add a shipping method")}
      </button>
    );
  }
  const num = (s: string) => (s.trim() === "" ? null : Math.max(0, Math.round(Number(s))) || null);
  return (
    <div className="sb-addbox">
      <div className="sb-addbox__head">
        <b>{L("إضافة طريقة شحن", "Add a shipping method")}</b>
        <button type="button" onClick={() => setOpen(false)} aria-label={L("إغلاق", "Close")}>
          <X width={16} height={16} strokeWidth={1.5} aria-hidden />
        </button>
      </div>
      {offered.length ? (
        <>
          <p className="sb-addbox__lab">{L("من طرقك الحالية", "From your methods")}</p>
          <div className="sb-chips">
            {offered.slice(0, 30).map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => {
                  onPick(m.id);
                  setOpen(false);
                }}
              >
                <Plus width={13} height={13} strokeWidth={1.75} aria-hidden />
                {mName(m)}
              </button>
            ))}
          </div>
        </>
      ) : null}
      <p className="sb-addbox__lab">{L("أو طريقة جديدة", "Or a new one")}</p>
      <div className="sb-new">
        <label className="sb-f">
          <span>{L("الاسم بالعربية", "Name (Arabic)")}</span>
          <input value={f.labelAr} onChange={(e) => setF({ ...f, labelAr: e.target.value })} dir="rtl" placeholder={L("مثال: شحن جوي سريع", "e.g. شحن جوي سريع")} />
        </label>
        <label className="sb-f">
          <span>{L("الاسم بالإنجليزية (اختياري)", "Name (English, optional)")}</span>
          <input value={f.labelEn} onChange={(e) => setF({ ...f, labelEn: e.target.value })} dir="ltr" placeholder="Express air" />
        </label>
        <div className="sb-seg" role="radiogroup" aria-label={L("النوع", "Kind")}>
          {(
            [
              ["AIR", L("جوي", "Air")],
              ["LAND", L("بري", "Land")],
              ["SEA", L("بحري", "Sea")],
              ["OTHER", L("مندوب/آخر", "Courier/other")],
            ] as const
          ).map(([k, l]) => (
            <label key={k} data-on={f.mode === k || undefined}>
              <input type="radio" name="new-mode" checked={f.mode === k} onChange={() => setF({ ...f, mode: k })} />
              {l}
            </label>
          ))}
        </div>
        <div className="sb-two">
          <label className="sb-f">
            <span>{L("مدة التوصيل من (يوم)", "Delivery from (days)")}</span>
            <input inputMode="numeric" dir="ltr" value={f.min} onChange={(e) => setF({ ...f, min: e.target.value.replace(/\D/g, "") })} />
          </label>
          <label className="sb-f">
            <span>{L("إلى (يوم)", "to (days)")}</span>
            <input inputMode="numeric" dir="ltr" value={f.max} onChange={(e) => setF({ ...f, max: e.target.value.replace(/\D/g, "") })} />
          </label>
        </div>
        {err ? (
          <p className="sb-err" role="alert">
            {err}
          </p>
        ) : null}
        <button
          type="button"
          className="rad-btn rad-pri"
          disabled={pending || !f.labelAr.trim()}
          onClick={() =>
            start(async () => {
              setErr("");
              const res = await shippingCreateBoardMethodAction({ labelAr: f.labelAr, labelEn: f.labelEn, mode: f.mode, etaMinDays: num(f.min), etaMaxDays: num(f.max) });
              if (res && "ok" in res && res.ok && "id" in res) {
                onCreated({ id: res.id, code: "", labelAr: f.labelAr.trim(), labelEn: f.labelEn.trim(), mode: f.mode, etaMinDays: num(f.min), etaMaxDays: num(f.max), active: true });
                setF({ labelAr: "", labelEn: "", mode: "AIR", min: "", max: "" });
                setOpen(false);
              } else {
                setErr(L("تعذّر إنشاء الطريقة.", "Could not create the method."));
              }
            })
          }
        >
          {pending ? L("جارٍ الإنشاء…", "Creating…") : L("أنشئها وفعّلها هنا", "Create and switch it on here")}
        </button>
      </div>
    </div>
  );
}

function Bands({ bands, cur, ar, review, onChange }: { bands: Band[]; cur: string; ar: boolean; review: boolean; onChange: (b: Band[]) => void }) {
  const L = (a: string, e: string) => (ar ? a : e);
  const set = (i: number, patch: Partial<Band>) => onChange(bands.map((b, k) => (k === i ? { ...b, ...patch } : b)));
  return (
    <div className="sb-bands">
      <div className="sb-bands__row sb-bands__row--head" aria-hidden>
        <span>{L("حتى وزن", "Up to")}</span>
        <span>{L("السعر", "Price")}</span>
        <span />
      </div>
      {bands.map((b, i) => (
        <div key={i} className="sb-bands__row">
          {b.upTo == null ? (
            <span className="sb-bands__open">{L("أكثر من ذلك", "Anything heavier")}</span>
          ) : (
            <label className="sb-unit">
              <input
                inputMode="decimal"
                dir="ltr"
                value={b.upTo || ""}
                onChange={(e) => set(i, { upTo: Number(e.target.value.replace(/[^\d.]/g, "")) || 0 })}
                aria-label={L(`حد الشريحة ${i + 1} بالكيلو`, `Band ${i + 1} limit in kg`)}
              />
              <i>{L("كغ", "kg")}</i>
            </label>
          )}
          <label className="sb-unit" data-review={review || undefined}>
            <input
              inputMode="decimal"
              dir="ltr"
              value={b.amount || ""}
              onChange={(e) => set(i, { amount: Number(e.target.value.replace(/[^\d.]/g, "")) || 0 })}
              aria-label={L(`سعر الشريحة ${i + 1}`, `Band ${i + 1} price`)}
            />
            <i dir="ltr">{cur}</i>
          </label>
          <button type="button" className="sb-bands__del" onClick={() => onChange(bands.filter((_, k) => k !== i))} disabled={bands.length < 2} aria-label={L("حذف الشريحة", "Remove band")}>
            <Trash2 width={15} height={15} strokeWidth={1.5} aria-hidden />
          </button>
        </div>
      ))}
      <button
        type="button"
        className="sb-bands__add"
        onClick={() => {
          const closed = bands.filter((b) => b.upTo != null);
          const last = closed.length ? Math.max(...closed.map((b) => b.upTo!)) : 0;
          const openEnd = bands.find((b) => b.upTo == null);
          onChange([...closed, { upTo: last ? last * 2 : 1, amount: 0 }, ...(openEnd ? [openEnd] : [])]);
        }}
      >
        <Plus width={14} height={14} strokeWidth={1.75} aria-hidden />
        {L("شريحة أخرى", "Another band")}
      </button>
    </div>
  );
}

function Money({ label, value, cur, onChange, review }: { label: string; value: number | null; cur: string; onChange: (v: number | null) => void; review?: boolean }) {
  const [text, setText] = useState(value == null || value === 0 ? "" : String(value));
  return (
    <label className="sb-f">
      <span>{label}</span>
      <span className="sb-unit" data-review={review || undefined}>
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
        <i dir="ltr">{cur}</i>
      </span>
    </label>
  );
}
