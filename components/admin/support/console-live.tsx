"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, ClipboardCopy, RefreshCw } from "lucide-react";

/**
 * Keeps the console current (every 30 s while visible) and copies a short
 * diagnostic report — states and numbers only, never a secret — to paste into
 * a ticket or the team channel.
 */
export function ConsoleLive({ at, report, ar }: { at: string; report: string; ar: boolean }) {
  const router = useRouter();
  const [now, setNow] = useState(() => new Date(at).getTime());
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    const tick = window.setInterval(() => setNow(Date.now()), 5000);
    const pull = window.setInterval(() => {
      if (document.visibilityState === "visible") router.refresh();
    }, 30_000);
    return () => {
      window.clearInterval(tick);
      window.clearInterval(pull);
    };
  }, [router]);
  useEffect(() => setBusy(false), [at]);
  const age = Math.max(0, Math.round((now - new Date(at).getTime()) / 1000));
  return (
    <div className="rad-con__live">
      <span className="rad-con__pulse" aria-hidden />
      <span role="status">
        {ar ? `محدّث قبل ${age} ث` : `Updated ${age}s ago`}
      </span>
      <button
        type="button"
        className="rad-btn rad-gh rad-sm"
        onClick={() => {
          setBusy(true);
          router.refresh();
        }}
        aria-label={ar ? "تحديث الآن" : "Refresh now"}
      >
        <RefreshCw width={14} height={14} strokeWidth={1.75} className={busy ? "rad-spin" : undefined} aria-hidden />
        {ar ? "تحديث" : "Refresh"}
      </button>
      <button
        type="button"
        className="rad-btn rad-gh rad-sm"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(report);
            setCopied(true);
            window.setTimeout(() => setCopied(false), 2000);
          } catch {
            // clipboard blocked: nothing to do
          }
        }}
      >
        {copied ? <Check width={14} height={14} strokeWidth={1.75} aria-hidden /> : <ClipboardCopy width={14} height={14} strokeWidth={1.75} aria-hidden />}
        {copied ? (ar ? "نُسخ" : "Copied") : ar ? "نسخ تقرير التشخيص" : "Copy diagnostics"}
      </button>
    </div>
  );
}
