"use client";

import { useEffect, useState } from "react";

function parts(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  return { d: Math.floor(s / 86400), h: Math.floor((s % 86400) / 3600), m: Math.floor((s % 3600) / 60), s: s % 60 };
}

/** Ticking tiles toward a moment. aria-live is off; a readable sentence sits beside it for screen readers. */
export function Countdown({ to, labels, doneText }: { to: string; labels: [string, string, string, string]; doneText: string }) {
  const target = new Date(to).getTime();
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  if (now != null && now >= target) {
    return <p className="ny-title ny-display mt-8">{doneText}</p>;
  }
  const p = parts(now == null ? 0 : target - now);
  const cells: Array<[number, string]> = [
    [p.d, labels[0]],
    [p.h, labels[1]],
    [p.m, labels[2]],
    [p.s, labels[3]],
  ];
  return (
    <div className="ny-count" role="timer" aria-live="off" aria-label={`${p.d} ${labels[0]} ${p.h} ${labels[1]} ${p.m} ${labels[2]}`}>
      {cells.map(([v, l]) => (
        <div key={l} className="ny-tile">
          <b className="ny-num">
            <span key={v} className="ny-tick">
              {now == null ? "··" : String(v).padStart(2, "0")}
            </span>
          </b>
          <span>{l}</span>
        </div>
      ))}
    </div>
  );
}
