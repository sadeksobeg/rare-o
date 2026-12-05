"use client";

import { useState } from "react";
import { FileDown } from "lucide-react";
import type { TrendItem } from "@/lib/admin/dashboard";

/**
 * Downloads the last 30 days' requests as a CSV (opens in Excel; the BOM keeps
 * Arabic readable). Built in the browser from what the dashboard already holds.
 */
export function RadExportRequests({
  items,
  label,
  fileName,
  emptyLabel,
  kinds,
  origin,
}: {
  items: TrendItem[];
  label: string;
  fileName: string;
  emptyLabel: string;
  kinds: Record<TrendItem["domain"], string>;
  /** column titles: date, kind, reference, name, link */
  origin: { date: string; kind: string; reference: string; who: string; link: string };
}) {
  const [note, setNote] = useState("");
  const run = () => {
    if (!items.length) {
      setNote(emptyLabel);
      window.setTimeout(() => setNote(""), 3000);
      return;
    }
    const cell = (v: string) => `"${v.replace(/"/g, '""')}"`;
    const rows = [
      [origin.date, origin.kind, origin.reference, origin.who, origin.link],
      ...items.map((i) => [i.day, kinds[i.domain], i.reference, i.who, `${window.location.origin}${i.href}`]),
    ];
    const csv = "﻿" + rows.map((r) => r.map(cell).join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `${fileName}-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.append(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };
  return (
    <>
      <button type="button" className="rad-btn rad-gh" onClick={run}>
        <FileDown width={16} height={16} strokeWidth={1.5} aria-hidden />
        {label}
      </button>
      {note ? (
        <span className="sr-only" role="status">
          {note}
        </span>
      ) : null}
    </>
  );
}
