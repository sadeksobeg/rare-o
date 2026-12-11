/**
 * Slow database queries seen by this web process since it started, for the
 * support "Performance" tab. Only the SQL shape is kept (Prisma sends values
 * as $1, $2 … parameters, which are never stored), so no customer data lands
 * here. In memory only: a restart clears it.
 */
export const SLOW_QUERY_MS = Number(process.env.SLOW_QUERY_MS) > 0 ? Number(process.env.SLOW_QUERY_MS) : 300;
const KEEP = 200;

export type SlowQuery = { at: number; ms: number; sql: string; target: string };
type Store = { recent: SlowQuery[]; total: number; since: number };

const g = globalThis as unknown as { __roSlowQueries?: Store };
const store: Store = (g.__roSlowQueries ??= { recent: [], total: 0, since: Date.now() });

export function noteQuery(ms: number, sql: string, target: string): void {
  if (!(ms >= SLOW_QUERY_MS)) return;
  store.total++;
  store.recent.push({ at: Date.now(), ms: Math.round(ms), sql: sql.replace(/\s+/g, " ").slice(0, 600), target: target.slice(0, 80) });
  if (store.recent.length > KEEP) store.recent.splice(0, store.recent.length - KEEP);
}

export type SlowReport = {
  thresholdMs: number;
  since: number;
  total: number;
  recent: SlowQuery[];
  /** Same SQL shape grouped: how often and how slow. */
  top: { sql: string; count: number; maxMs: number; avgMs: number; lastAt: number }[];
};

export function slowQueryReport(): SlowReport {
  const groups = new Map<string, { sql: string; count: number; maxMs: number; sum: number; lastAt: number }>();
  for (const q of store.recent) {
    const gq = groups.get(q.sql) ?? { sql: q.sql, count: 0, maxMs: 0, sum: 0, lastAt: 0 };
    gq.count++;
    gq.maxMs = Math.max(gq.maxMs, q.ms);
    gq.sum += q.ms;
    gq.lastAt = Math.max(gq.lastAt, q.at);
    groups.set(q.sql, gq);
  }
  return {
    thresholdMs: SLOW_QUERY_MS,
    since: store.since,
    total: store.total,
    recent: [...store.recent].reverse().slice(0, 50),
    top: [...groups.values()]
      .map((x) => ({ sql: x.sql, count: x.count, maxMs: x.maxMs, avgMs: Math.round(x.sum / x.count), lastAt: x.lastAt }))
      .sort((a, b) => b.count * b.avgMs - a.count * a.avgMs)
      .slice(0, 15),
  };
}
