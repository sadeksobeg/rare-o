/** Pure helpers for the staff retainer ledger (no I/O — unit-testable). */

export type MonthStatus = "paid" | "due" | "overdue" | "upcoming";

export function monthKey(d: Date): string {
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}

export function isMonthKey(v: string): boolean {
  return /^\d{4}-(0[1-9]|1[0-2])$/.test(v);
}

/** Every billed month from the start month through `until` (inclusive). */
export function billedMonths(start: Date, until: Date): string[] {
  const out: string[] = [];
  let y = start.getUTCFullYear();
  let m = start.getUTCMonth();
  const endY = until.getUTCFullYear();
  const endM = until.getUTCMonth();
  while (y < endY || (y === endY && m <= endM)) {
    out.push(`${y}-${String(m + 1).padStart(2, "0")}`);
    m += 1;
    if (m > 11) {
      m = 0;
      y += 1;
    }
    if (out.length > 600) break;
  }
  return out;
}

/** Due date of a month = that month's `dueDay` (UTC). */
export function dueDateOf(month: string, dueDay: number): Date {
  const [y, m] = month.split("-").map(Number) as [number, number];
  return new Date(Date.UTC(y, m - 1, Math.min(Math.max(dueDay, 1), 28)));
}

export function monthStatus(
  month: string,
  paid: boolean,
  dueDay: number,
  now: Date
): MonthStatus {
  if (paid) return "paid";
  const due = dueDateOf(month, dueDay);
  if (now.getTime() < due.getTime()) {
    return monthKey(now) === month ? "due" : "upcoming";
  }
  return now.getTime() - due.getTime() > 7 * 86_400_000 ? "overdue" : "due";
}
