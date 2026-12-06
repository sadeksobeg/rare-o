"use client";

import type { ReactNode } from "react";
import { Shield } from "lucide-react";

/**
 * Quiet house mark — shield first, copy second. World-class aftercare pattern:
 * the surface never shouts “return policy”; a tap reveals the care details.
 */
export function AssuranceSeal({
  mark,
  hint,
  openLabel,
  closeLabel,
  open,
  onToggle,
  days,
  daysUnit,
  softLine,
  controlsId = "ro-assurance-panel",
}: {
  mark: string;
  hint: string;
  openLabel: string;
  closeLabel: string;
  open: boolean;
  onToggle: () => void;
  days?: number | null;
  daysUnit?: string;
  softLine?: string;
  controlsId?: string;
}) {
  return (
    <div className="ro-assurance">
      <button
        type="button"
        className={`ro-assurance__seal${open ? " is-open" : ""}`}
        aria-expanded={open}
        aria-controls={controlsId}
        onClick={onToggle}
      >
        <span className="ro-assurance__ring" aria-hidden />
        <span className="ro-assurance__glyph" aria-hidden>
          <Shield strokeWidth={1.4} />
        </span>
        {days != null && days > 0 ? (
          <span className="ro-assurance__days" aria-hidden>
            <bdi dir="ltr">{days}</bdi>
          </span>
        ) : null}
        <span className="sr-only">
          {mark}. {open ? closeLabel : openLabel}. {hint}
        </span>
      </button>
      <p className="ro-assurance__mark">{mark}</p>
      <p className="ro-assurance__hint">{open ? closeLabel : hint}</p>
      {softLine ? <p className="ro-assurance__soft">{softLine}</p> : null}
      {days != null && days > 0 && daysUnit ? (
        <p className="ro-assurance__window">
          <bdi dir="ltr">{daysUnit.replace("{n}", String(days))}</bdi>
        </p>
      ) : null}
    </div>
  );
}

export function AssuranceReveal({
  open,
  children,
  id = "ro-assurance-panel",
}: {
  open: boolean;
  children: ReactNode;
  id?: string;
}) {
  if (!open) return null;
  return (
    <div id={id} className="ro-assurance__reveal" role="region">
      {children}
    </div>
  );
}
