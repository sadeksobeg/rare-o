"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { ArrowDownRight, ArrowUpRight, CircleCheck } from "lucide-react";
import { useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";

export type RadKpiTone = "ac" | "ok" | "warn" | "info" | "err";

function useCountUp(value: number, active: boolean) {
  const reduce = useReducedMotion();
  const [display, setDisplay] = useState(reduce ? value : 0);
  const started = useRef(false);

  useEffect(() => {
    if (!active || started.current) return;
    started.current = true;
    if (reduce || value === 0) {
      setDisplay(value);
      return;
    }
    const t0 = performance.now();
    const duration = 900;
    let frame: number;
    const tick = (t: number) => {
      const p = Math.min(1, (t - t0) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      setDisplay(Math.round(value * eased));
      if (p < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [active, reduce, value]);

  return display;
}

/**
 * One headline number. The whole card opens its list; the footer says what came
 * in this week against the week before; the bars are the last seven days, and
 * pointing at one tells its day and count.
 */
export function RadKpiCard({
  icon,
  tone,
  label,
  value,
  href,
  openLabel,
  week,
  idleLabel,
  sparkline,
  sparkDays,
  style,
}: {
  icon: ReactNode;
  tone: RadKpiTone;
  label: string;
  value: number;
  href: string;
  openLabel: string;
  /** "3 this week" and, when it moved, "+2 vs last week" */
  week: { text: string; delta?: { direction: "up" | "down"; label: string } | null };
  idleLabel: string;
  /** 7 daily counts, oldest → newest */
  sparkline?: number[];
  /** the same 7 days, already written out ("الخميس 27") */
  sparkDays?: string[];
  style?: React.CSSProperties;
}) {
  const [visible, setVisible] = useState(false);
  const [hover, setHover] = useState<number | null>(null);
  const ref = useRef<HTMLDivElement>(null);
  const display = useCountUp(value, visible);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) setVisible(true);
      },
      { threshold: 0.2 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const showSpark = Boolean(sparkline && sparkline.length >= 7);
  const max = showSpark ? Math.max(...sparkline!, 1) : 1;

  return (
    <article ref={ref} className="rad-card rad-kpi rad-rise" style={style}>
      {/* the whole card is the link; the bars sit above it so they can be pointed at */}
      <Link href={href} prefetch={false} className="rad-kpi__link" aria-label={`${label}: ${value}. ${openLabel}`} />
      <div className="rad-kh">
        <span className={cn("rad-chip", `rad-c-${tone}`)}>{icon}</span>
        {label}
        <ArrowUpRight className="rad-kpi__go" width={15} height={15} strokeWidth={1.5} aria-hidden />
      </div>
      <div className="rad-kb">
        <div>
          <div className={cn("rad-big rad-num", value === 0 && "rad-z")}>{display}</div>
          {value === 0 ? (
            <div className="rad-calm">
              <CircleCheck width={16} height={16} strokeWidth={1.5} aria-hidden />
              {idleLabel}
            </div>
          ) : null}
        </div>
        {showSpark ? (
          <div className="rad-spark" onMouseLeave={() => setHover(null)}>
            {sparkline!.map((v, i) => (
              <i
                key={i}
                data-on={hover === i || undefined}
                onMouseEnter={() => setHover(i)}
                style={
                  {
                    "--rad-h": `${Math.max(8, (v / max) * 100)}%`,
                    "--rad-d": i,
                  } as React.CSSProperties
                }
              />
            ))}
            {hover !== null ? (
              <span className="rad-spark__tip" role="status">
                <b className="rad-num">{sparkline![hover]}</b>
                {sparkDays?.[hover] ?? ""}
              </span>
            ) : null}
          </div>
        ) : null}
      </div>
      <div className="rad-kf">
        <span>{week.text}</span>
        {week.delta ? (
          <span className={cn("rad-delta", week.delta.direction === "up" ? "rad-up" : "rad-dn")}>
            {week.delta.direction === "up" ? (
              <ArrowUpRight width={13} height={13} strokeWidth={1.75} aria-hidden />
            ) : (
              <ArrowDownRight width={13} height={13} strokeWidth={1.75} aria-hidden />
            )}
            <bdi dir="ltr">{week.delta.label}</bdi>
          </span>
        ) : null}
      </div>
    </article>
  );
}
