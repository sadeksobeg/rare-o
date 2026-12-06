/**
 * Response SLA helpers for the returns admin board (Phase A).
 * Badge at 80% of SLA window; overdue when past due.
 */

export type ReturnSlaState = "ok" | "warn" | "overdue" | "closed";

export type ReturnSlaInfo = {
  state: ReturnSlaState;
  progress: number;
  dueAt: Date;
  remainingMs: number;
  elapsedMs: number;
  slaMs: number;
};

const MS_DAY = 24 * 60 * 60 * 1000;

/** Approximate business days as calendar days × 24h for Phase A MVP. */
export function slaDeadline(createdAt: Date, responseSlaDays: number): Date {
  const days = Math.max(1, Math.floor(responseSlaDays) || 3);
  return new Date(createdAt.getTime() + days * MS_DAY);
}

export function computeReturnSla(input: {
  createdAt: Date | string;
  responseSlaDays: number;
  status?: string;
  now?: Date;
  /** Warn when progress ≥ this ratio (default 0.8 = 80%). */
  warnRatio?: number;
}): ReturnSlaInfo {
  const createdAt =
    typeof input.createdAt === "string"
      ? new Date(input.createdAt)
      : input.createdAt;
  const now = input.now ?? new Date();
  const dueAt = slaDeadline(createdAt, input.responseSlaDays);
  const slaMs = Math.max(1, dueAt.getTime() - createdAt.getTime());
  const elapsedMs = Math.max(0, now.getTime() - createdAt.getTime());
  const remainingMs = dueAt.getTime() - now.getTime();
  const progress = elapsedMs / slaMs;
  const warnRatio =
    typeof input.warnRatio === "number" &&
    Number.isFinite(input.warnRatio) &&
    input.warnRatio > 0 &&
    input.warnRatio < 1
      ? input.warnRatio
      : 0.8;

  if (isTerminalReturnStatus(input.status)) {
    return { state: "closed", progress, dueAt, remainingMs, elapsedMs, slaMs };
  }
  if (remainingMs < 0) {
    return { state: "overdue", progress, dueAt, remainingMs, elapsedMs, slaMs };
  }
  if (progress >= warnRatio) {
    return { state: "warn", progress, dueAt, remainingMs, elapsedMs, slaMs };
  }
  return { state: "ok", progress, dueAt, remainingMs, elapsedMs, slaMs };
}

export function slaWarnRatioFromPercent(percent: number | null | undefined): number {
  const n = Number(percent);
  if (!Number.isFinite(n)) return 0.8;
  return Math.min(0.99, Math.max(0.01, n / 100));
}

export function isTerminalReturnStatus(status?: string): boolean {
  return (
    status === "COMPLETED" ||
    status === "CANCELLED" ||
    status === "REFUNDED" ||
    status === "REJECTED"
  );
}

export function formatSlaRemaining(info: ReturnSlaInfo, ar: boolean): string {
  if (info.state === "closed") {
    return ar ? "مغلق" : "Closed";
  }
  const abs = Math.abs(info.remainingMs);
  const hours = Math.floor(abs / (60 * 60 * 1000));
  const days = Math.floor(hours / 24);
  if (info.state === "overdue") {
    if (days >= 1) {
      return ar ? `متأخر ${days}ي` : `${days}d overdue`;
    }
    return ar ? `متأخر ${Math.max(1, hours)}س` : `${Math.max(1, hours)}h overdue`;
  }
  if (days >= 1) {
    return ar ? `باقي ${days}ي` : `${days}d left`;
  }
  return ar ? `باقي ${Math.max(1, hours)}س` : `${Math.max(1, hours)}h left`;
}
