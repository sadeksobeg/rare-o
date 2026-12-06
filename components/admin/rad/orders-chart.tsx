"use client";

import { useLayoutEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import type { Locale } from "@/lib/i18n/config";
import type { PluralForms } from "@/lib/i18n/plural";
import { plural } from "@/lib/i18n/plural";
import type { TrendItem } from "@/lib/admin/dashboard";
import { cn } from "@/lib/utils";

export type RadChartRange = 7 | 14 | 30;
type Domain = TrendItem["domain"];
const DOMAINS: Domain[] = ["retail", "deal", "wholesale"];

/**
 * Requests per day, split by kind. The legend turns a kind on or off; pointing
 * at a day shows its breakdown; choosing a day lists its requests, each one a
 * link to the record.
 */
export function RadOrdersChart({
  title,
  byDomain,
  items,
  defaultRange = 14,
  rangeDaysTemplate,
  captionForms,
  locale,
  tableCaption,
  dateLabels,
  legend,
  hint,
  emptyDay,
  legendLabel,
}: {
  title: string;
  /** oldest → newest, 30 real points per kind */
  byDomain: Record<Domain, number[]>;
  items: TrendItem[];
  defaultRange?: RadChartRange;
  rangeDaysTemplate: string;
  captionForms: PluralForms;
  locale: Locale;
  tableCaption: string;
  /** oldest -> newest day keys, same length as each series */
  dateLabels: string[];
  legend: Record<Domain, string>;
  hint: string;
  emptyDay: string;
  legendLabel: string;
}) {
  const segRef = useRef<HTMLDivElement>(null);
  const [hover, setHover] = useState<number | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const [range, onRangeChange] = useState<RadChartRange>(defaultRange);
  const [on, setOn] = useState<Record<Domain, boolean>>({ retail: true, deal: true, wholesale: true });
  const dates = dateLabels.slice(-range);
  const cols = useMemo(
    () =>
      dates.map((_, i) => {
        const at = dateLabels.length - range + i;
        const parts = DOMAINS.map((d) => (on[d] ? byDomain[d][at] ?? 0 : 0));
        return { parts, total: parts.reduce((a, b) => a + b, 0) };
      }),
    [byDomain, dateLabels.length, dates, on, range]
  );
  const total = cols.reduce((a, c) => a + c.total, 0);
  const rangeLabel = (n: RadChartRange) => rangeDaysTemplate.replace("{n}", String(n));
  const captionFor = (n: number) => plural(n, locale, captionForms);
  const dayName = (key: string, long = false) =>
    new Date(`${key}T12:00:00`).toLocaleDateString(locale === "ar" ? "ar" : "en-GB", {
      weekday: long ? "long" : undefined,
      day: "numeric",
      month: "long",
    });

  useLayoutEffect(() => {
    const root = segRef.current;
    if (!root) return;
    const btn = root.querySelector<HTMLElement>("button[data-on='true']");
    const ind = root.querySelector<HTMLElement>(".rad-ind");
    if (!btn || !ind) return;
    ind.style.width = `${btn.offsetWidth}px`;
    ind.style.transform = `translateX(${btn.offsetLeft}px)`;
  }, [range]);

  const W = 380;
  const H = 176;
  const pl = 8;
  const pr = 30;
  const pt = 10;
  const pb = 24;
  const top = Math.max(...cols.map((c) => c.total), 0);
  const mx = Math.max(4, Math.ceil(top / 2) * 2);
  const iw = W - pl - pr;
  const ih = H - pt - pb;
  const gap = iw / cols.length;
  const bw = Math.max(5, gap * 0.58);
  const gridLines = [0, mx / 2, mx];
  const step = range === 7 ? 1 : range === 14 ? 3 : 6;
  const dayItems = picked ? items.filter((i) => i.day === picked && on[i.domain]) : [];
  const Go = locale === "ar" ? ChevronLeft : ChevronRight;

  return (
    <section className="rad-card rad-chart rad-rise" style={{ "--rad-s": 6 } as React.CSSProperties}>
      <div className="rad-ch" style={{ padding: 0 }}>
        <h2>{title}</h2>
        <div className="rad-seg" ref={segRef} role="tablist" aria-label={title}>
          <span className="rad-ind" aria-hidden />
          {[7, 14, 30].map((n) => (
            <button
              key={n}
              type="button"
              role="tab"
              aria-selected={range === n}
              data-on={range === n ? "true" : undefined}
              className={cn(range === n && "rad-on")}
              onClick={() => {
                onRangeChange(n as RadChartRange);
                setPicked(null);
              }}
            >
              {rangeLabel(n as RadChartRange)}
            </button>
          ))}
        </div>
      </div>
      <div className="rad-ctot">
        <span className="rad-big rad-num">{total}</span>
        <span>{captionFor(total)}</span>
      </div>
      <div className="rad-legend" role="group" aria-label={legendLabel}>
        {DOMAINS.map((d) => (
          <button
            key={d}
            type="button"
            aria-pressed={on[d]}
            className={`rad-legend__k rad-k-${d}`}
            onClick={() => setOn((s) => ({ ...s, [d]: !s[d] }))}
          >
            <i aria-hidden />
            {legend[d]}
          </button>
        ))}
      </div>
      <div className="rad-chart__plot">
        <svg viewBox={`0 0 ${W} ${H}`} role="group" aria-label={tableCaption}>
          {gridLines.map((g) => {
            const y = pt + ih - (g / mx) * ih;
            return (
              <g key={g}>
                <line className="rad-gl" x1={pl} x2={W - pr} y1={y} y2={y} />
                <text x={W - pr + 8} y={y + 3.5}>
                  {Math.round(g)}
                </text>
              </g>
            );
          })}
          {cols.map((c, i) => {
            const x = pl + i * gap + (gap - bw) / 2;
            let base = pt + ih;
            const key = dates[i]!;
            return (
              <g key={key} className={cn("rad-col", (hover === i || picked === key) && "rad-hv")}>
                {DOMAINS.map((d, k) => {
                  const v = c.parts[k]!;
                  if (!v) return null;
                  const h = Math.max(3, (v / mx) * ih);
                  base -= h;
                  return (
                    <rect
                      key={d}
                      className={`rad-bar rad-k-${d}`}
                      x={x}
                      y={base}
                      width={bw}
                      height={h}
                      rx={2}
                      style={{ animationDelay: `${i * 28}ms` }}
                    />
                  );
                })}
                {/* the whole column answers the pointer, empty days too */}
                <rect
                  className="rad-hit"
                  x={pl + i * gap}
                  y={pt}
                  width={gap}
                  height={ih}
                  tabIndex={0}
                  role="button"
                  aria-label={`${dayName(key)}: ${c.total}`}
                  aria-pressed={picked === key}
                  onMouseEnter={() => setHover(i)}
                  onMouseLeave={() => setHover(null)}
                  onFocus={() => setHover(i)}
                  onBlur={() => setHover(null)}
                  onClick={() => setPicked((p) => (p === key ? null : key))}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      setPicked((p) => (p === key ? null : key));
                    }
                  }}
                />
              </g>
            );
          })}
          {cols.map((_, i) =>
            i % step === (cols.length - 1) % step ? (
              <text key={`d${i}`} x={pl + i * gap + gap / 2} y={H - 6} textAnchor="middle">
                {new Date(`${dates[i]!}T12:00:00`).getDate()}
              </text>
            ) : null
          )}
        </svg>
        {hover !== null ? (
          <div
            className="rad-tip rad-on"
            style={{
              insetInlineStart: undefined,
              left: `${Math.min(70, Math.max(0, ((pl + hover * gap + gap / 2) / W) * 100 - 15))}%`,
              top: 0,
            }}
          >
            <b className="rad-num">{cols[hover]!.total}</b> {captionFor(cols[hover]!.total).replace(String(cols[hover]!.total), "").trim()}
            <span>{dayName(dates[hover]!, true)}</span>
            {cols[hover]!.total ? (
              <span className="rad-tip__rows">
                {DOMAINS.map((d, k) =>
                  cols[hover]!.parts[k] ? (
                    <em key={d} className={`rad-k-${d}`}>
                      <i aria-hidden /> {legend[d]} <b className="rad-num">{cols[hover]!.parts[k]}</b>
                    </em>
                  ) : null
                )}
              </span>
            ) : null}
          </div>
        ) : null}
      </div>
      {picked ? (
        <div className="rad-day" role="region" aria-label={dayName(picked, true)}>
          <div className="rad-day__head">
            <b>{dayName(picked, true)}</b>
            <button type="button" className="rad-day__x" onClick={() => setPicked(null)} aria-label="×">
              <X width={15} height={15} strokeWidth={1.5} aria-hidden />
            </button>
          </div>
          {dayItems.length ? (
            <ul>
              {dayItems.map((it) => (
                <li key={`${it.domain}-${it.id}`}>
                  <Link href={it.href} prefetch={false}>
                    <i className={`rad-dot rad-k-${it.domain}`} aria-hidden />
                    <bdi dir="ltr">{it.reference}</bdi>
                    <span>{it.who}</span>
                    <Go width={15} height={15} strokeWidth={1.5} aria-hidden />
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="rad-day__empty">{emptyDay}</p>
          )}
        </div>
      ) : (
        <p className="rad-chart__hint">{hint}</p>
      )}
      <table className="sr-only">
        <caption>{tableCaption}</caption>
        <thead>
          <tr>
            <th>{locale === "ar" ? "التاريخ" : "Date"}</th>
            {DOMAINS.map((d) => (
              <th key={d}>{legend[d]}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {cols.map((c, i) => (
            <tr key={i}>
              <td>{dates[i]}</td>
              {c.parts.map((v, k) => (
                <td key={k}>{v}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
