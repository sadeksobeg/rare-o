import { cn } from "@/lib/utils";
import {
  computeReturnSla,
  formatSlaRemaining,
  slaWarnRatioFromPercent,
  type ReturnSlaState,
} from "@/lib/returns/sla";

export function SlaBadge({
  createdAt,
  responseSlaDays,
  status,
  ar,
  className,
  slaWarnPercent = 80,
}: {
  createdAt: string | Date;
  responseSlaDays: number;
  status: string;
  ar: boolean;
  className?: string;
  slaWarnPercent?: number;
}) {
  const warnRatio = slaWarnRatioFromPercent(slaWarnPercent);
  const info = computeReturnSla({
    createdAt,
    responseSlaDays,
    status,
    warnRatio,
  });
  if (info.state === "closed") return null;
  return (
    <span
      className={cn(
        "inline-flex min-h-9 items-center rounded-full border px-2.5 py-1 text-xs tabular-nums",
        toneClass(info.state),
        className
      )}
      title={info.dueAt.toISOString()}
    >
      {formatSlaRemaining(info, ar)}
      {info.state === "warn" ? (
        <span className="ms-1 opacity-80">· {slaWarnPercent}%</span>
      ) : null}
    </span>
  );
}

function toneClass(state: ReturnSlaState): string {
  switch (state) {
    case "overdue":
      return "border-[color:var(--rad-danger,#f87171)]/50 text-[color:var(--rad-danger,#f87171)] bg-[color:var(--rad-danger,#f87171)]/10";
    case "warn":
      return "border-[color:var(--returns-champagne,var(--rad-warn,#fbbf24))]/50 text-[color:var(--returns-champagne,var(--rad-warn,#fbbf24))] bg-[color:var(--returns-champagne,#d4af37)]/10";
    default:
      return "border-[color:var(--rad-bd)] text-[color:var(--rad-tx2)]";
  }
}
