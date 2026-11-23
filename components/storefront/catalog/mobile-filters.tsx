"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Check, Search, SlidersHorizontal, X } from "lucide-react";
import type { CatalogSort } from "@/lib/catalog/constants";
import type { CatalogBadge } from "@/lib/catalog/badges";
import type { CatalogFilterValues, FacetCategory } from "@/components/storefront/catalog/catalog-filters";
import { BADGE_LABEL, SORT_OPTIONS } from "@/components/storefront/catalog/filter-labels";
import type { Locale } from "@/lib/i18n/config";
import { formatNumber } from "@/lib/i18n/format";

const L = (locale: Locale, ar: string, en: string) => (locale === "ar" ? ar : en);

type Draft = {
  q: string;
  type: string;
  min: number | null;
  max: number | null;
  sort: CatalogSort;
  avail: boolean;
  badges: CatalogBadge[];
};

const same = (a: Draft, b: Draft) => JSON.stringify(a) === JSON.stringify(b);

/** Round, readable price steps inside the catalogue's own range. */
function priceBands(bounds: { min: number; max: number }): [number | null, number | null][] {
  const steps = [50, 100, 250, 500, 1000, 2500, 5000, 10000, 25000].filter((s) => s > bounds.min && s < bounds.max);
  if (steps.length === 0) return [];
  const mid = steps[Math.floor((steps.length - 1) / 2)];
  const high = steps[steps.length - 1];
  if (mid === high) return [[null, mid], [mid, null]];
  return [[null, mid], [mid, high], [high, null]];
}

/**
 * Phone filters: a sticky bar with one-tap categories, and a full-screen panel.
 * Choices are a local draft, so every tap answers at once; the catalogue loads
 * once, on "show".
 */
export function MobileFilters({
  locale,
  categories,
  current,
  bounds,
  availableCount,
  badgeCounts,
  total,
  pending,
  activeCount,
  onApply,
}: {
  locale: Locale;
  categories: FacetCategory[];
  current: CatalogFilterValues;
  bounds: { min: number; max: number } | null;
  availableCount: number;
  badgeCounts: Record<CatalogBadge, number>;
  total: number;
  pending: boolean;
  activeCount: number;
  onApply: (patch: Record<string, string | null>) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const fromUrl = (): Draft => ({
    q: current.q ?? "",
    type: current.type ?? "",
    min: current.min ?? null,
    max: current.max ?? null,
    sort: current.sort,
    avail: current.availableOnly,
    badges: [...current.badges].sort(),
  });
  const [draft, setDraft] = useState<Draft>(fromUrl);
  const [open, setOpen] = useState(false);
  const set = (p: Partial<Draft>) => setDraft((d) => ({ ...d, ...p }));
  const n = (v: number) => formatNumber(v, locale);

  useEffect(() => {
    const el = dialog.current;
    if (!el) return;
    if (open && !el.open) {
      el.showModal();
      document.documentElement.classList.add("ro-scroll-lock");
    } else if (!open && el.open) {
      el.close();
    }
    return () => document.documentElement.classList.remove("ro-scroll-lock");
  }, [open]);

  const show = () => {
    setDraft(fromUrl());
    setOpen(true);
  };
  const dirty = !same(draft, fromUrl());
  const cleared: Draft = { q: "", type: "", min: null, max: null, sort: draft.sort, avail: false, badges: [] };
  const empty = same({ ...draft }, cleared);

  const apply = () => {
    setOpen(false);
    if (!dirty) return;
    onApply({
      q: draft.q.trim() || null,
      type: draft.type || null,
      min: draft.min != null ? String(draft.min) : null,
      max: draft.max != null ? String(draft.max) : null,
      sort: draft.sort === "new" ? null : draft.sort,
      avail: draft.avail ? "1" : null,
      flags: draft.badges.length ? draft.badges.join(",") : null,
    });
  };

  const bands = bounds && bounds.max > bounds.min ? priceBands(bounds) : [];
  const bandLabel = ([a, b]: [number | null, number | null]) =>
    a == null
      ? L(locale, `حتى ${n(b ?? 0)}`, `Up to ${n(b ?? 0)}`)
      : b == null
        ? L(locale, `من ${n(a)}`, `From ${n(a)}`)
        : `${n(a)} – ${n(b)}`;
  const sortLabel = SORT_OPTIONS.find((o) => o.value === current.sort) ?? SORT_OPTIONS[0];
  const rail = categories.filter((c) => c.count > 0 || c.slug === current.type);

  return (
    <>
      <div className="ro-mf-bar lg:hidden" data-pending={pending || undefined}>
        <div className="ro-mf-bar__row">
          <button type="button" className="ro-mf-open" aria-haspopup="dialog" onClick={show}>
            <SlidersHorizontal className="size-4" strokeWidth={1.5} aria-hidden />
            {L(locale, "تصفية", "Filters")}
            {activeCount > 0 ? <b>{n(activeCount)}</b> : null}
          </button>
          <span className="ro-mf-bar__count" role="status">
            {L(locale, `${n(total)} قطعة`, `${n(total)} pieces`)}
          </span>
          <label className="ro-mf-sort">
            <span className="sr-only">{L(locale, "الترتيب", "Sort")}</span>
            <span aria-hidden>{L(locale, sortLabel.ar, sortLabel.en)}</span>
            <select
              value={current.sort}
              onChange={(e) => onApply({ sort: e.target.value === "new" ? null : e.target.value })}
            >
              {SORT_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {L(locale, o.ar, o.en)}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="ro-mf-rail" role="group" aria-label={L(locale, "الفئات", "Categories")}>
          {[{ slug: "", name: L(locale, "الكل", "All"), count: 0 }, ...rail].map((c) => (
            <button
              key={c.slug || "all"}
              type="button"
              aria-pressed={(current.type ?? "") === c.slug}
              onClick={() => onApply({ type: c.slug || null })}
            >
              {c.name}
              {c.slug ? <span>{n(c.count)}</span> : null}
            </button>
          ))}
        </div>
      </div>

      <dialog
        ref={dialog}
        className="ro-mf"
        aria-labelledby={titleId}
        onClose={() => setOpen(false)}
        data-lenis-prevent
      >
        <form
          className="ro-mf__panel"
          onSubmit={(e) => {
            e.preventDefault();
            apply();
          }}
        >
          <header className="ro-mf__head">
            <h2 id={titleId}>{L(locale, "صفِّ المجموعة", "Refine the collection")}</h2>
            <button type="button" className="ro-mf__x" onClick={() => setOpen(false)} aria-label={L(locale, "إغلاق", "Close")}>
              <X className="size-5" strokeWidth={1.5} aria-hidden />
            </button>
          </header>

          <div className="ro-mf__body">
            <div className="ro-mf__search">
              <Search className="size-4" strokeWidth={1.5} aria-hidden />
              <input
                type="search"
                enterKeyHint="search"
                value={draft.q}
                onChange={(e) => set({ q: e.target.value })}
                aria-label={L(locale, "بحث في الكتالوج", "Search the catalog")}
                placeholder={L(locale, "ابحث بالاسم…", "Search by name…")}
              />
            </div>

            <fieldset>
              <legend>{L(locale, "الفئة", "Category")}</legend>
              <div className="ro-mf__grid">
                {categories.map((c) => {
                  const on = draft.type === c.slug;
                  return (
                    <button
                      key={c.slug}
                      type="button"
                      className="ro-mf__card"
                      aria-pressed={on}
                      disabled={c.count === 0 && !on}
                      onClick={() => set({ type: on ? "" : c.slug })}
                    >
                      <span>{c.name}</span>
                      <small>{L(locale, `${n(c.count)} قطعة`, `${n(c.count)} pieces`)}</small>
                      <Check className="size-4" strokeWidth={2} aria-hidden />
                    </button>
                  );
                })}
              </div>
            </fieldset>

            {bounds && bounds.max > bounds.min ? (
              <fieldset>
                <legend>{L(locale, "السعر بالدولار", "Price in US$")}</legend>
                {bands.length ? (
                  <div className="ro-mf__chips">
                    {bands.map((b) => {
                      const on = draft.min === b[0] && draft.max === b[1];
                      return (
                        <button
                          key={`${b[0]}-${b[1]}`}
                          type="button"
                          aria-pressed={on}
                          onClick={() => set(on ? { min: null, max: null } : { min: b[0], max: b[1] })}
                        >
                          <bdi>{bandLabel(b)}</bdi>
                        </button>
                      );
                    })}
                  </div>
                ) : null}
                <div className="ro-mf__range">
                  {(["min", "max"] as const).map((k) => (
                    <label key={k}>
                      <span>{k === "min" ? L(locale, "من", "From") : L(locale, "إلى", "To")}</span>
                      <input
                        type="number"
                        inputMode="numeric"
                        dir="ltr"
                        min={0}
                        value={draft[k] ?? ""}
                        placeholder={n(Math.round(bounds[k]))}
                        onChange={(e) => {
                          const v = e.target.value === "" ? null : Math.max(0, Number(e.target.value));
                          set(k === "min" ? { min: v } : { max: v });
                        }}
                      />
                    </label>
                  ))}
                </div>
              </fieldset>
            ) : null}

            <fieldset>
              <legend>{L(locale, "الترتيب", "Sort")}</legend>
              <div className="ro-mf__chips">
                {SORT_OPTIONS.map((o) => (
                  <button key={o.value} type="button" aria-pressed={draft.sort === o.value} onClick={() => set({ sort: o.value })}>
                    {L(locale, o.ar, o.en)}
                  </button>
                ))}
              </div>
            </fieldset>

            <fieldset>
              <legend>{L(locale, "خيارات", "Options")}</legend>
              <div className="ro-mf__rows">
                <Row
                  label={L(locale, "المتوفر الآن فقط", "Available now only")}
                  count={n(availableCount)}
                  checked={draft.avail}
                  onChange={() => set({ avail: !draft.avail })}
                />
                {(Object.keys(BADGE_LABEL) as CatalogBadge[]).map((b) => {
                  const on = draft.badges.includes(b);
                  return (
                    <Row
                      key={b}
                      label={L(locale, BADGE_LABEL[b][0], BADGE_LABEL[b][1])}
                      count={n(badgeCounts[b])}
                      checked={on}
                      disabled={badgeCounts[b] === 0 && !on}
                      onChange={() => set({ badges: (on ? draft.badges.filter((x) => x !== b) : [...draft.badges, b]).sort() })}
                    />
                  );
                })}
              </div>
            </fieldset>
          </div>

          <footer className="ro-mf__foot">
            <button type="button" className="ro-mf__clear" disabled={empty} onClick={() => setDraft(cleared)}>
              {L(locale, "مسح الكل", "Clear all")}
            </button>
            <button type="submit" className="ro-mf__apply">
              {dirty
                ? L(locale, "عرض النتائج", "Show results")
                : L(locale, `عرض ${n(total)} قطعة`, `Show ${n(total)} pieces`)}
            </button>
          </footer>
        </form>
      </dialog>
    </>
  );
}

function Row({
  label,
  count,
  checked,
  disabled,
  onChange,
}: {
  label: string;
  count: string;
  checked: boolean;
  disabled?: boolean;
  onChange: () => void;
}) {
  return (
    <label className="ro-mf__row" data-off={disabled || undefined}>
      <input type="checkbox" role="switch" checked={checked} disabled={disabled} onChange={onChange} />
      <span>{label}</span>
      <small>{count}</small>
      <i aria-hidden />
    </label>
  );
}
