import Link from "next/link";
import { Card, Pill } from "@/components/ui-kit";
import { prisma } from "@/lib/db/prisma";
import { formatDate } from "@/lib/i18n/format";
import type { Locale } from "@/lib/i18n/config";
import { AUDIT_AREAS as AREAS, auditWhere, type AuditFilters } from "@/lib/staff/audit-query";

const PAGE = 50;

/** Where a target opens in the admin, by its type and the action's area. */
function targetHref(action: string, target: string): string | null {
  if (!target) return null;
  if (target.startsWith("/admin/")) return target;
  const i = target.indexOf(":");
  if (i < 0) return null;
  const type = target.slice(0, i);
  const id = encodeURIComponent(target.slice(i + 1));
  switch (type) {
    case "customer":
      return `/admin/customers/${id}`;
    case "trader":
      return `/admin/traders/${id}`;
    case "product":
      return `/admin/products/${id}`;
    case "deal":
      return `/admin/deals/${id}`;
    case "brokerage":
      return `/admin/brokerage/${id}`;
    case "conversation":
      return `/admin/inbox/${id}`;
    case "category":
      return "/admin/categories";
    case "wholesale":
      return `/admin/wholesale/${id}`;
    case "retail":
      return `/admin/requests/${id}`;
    case "request":
      if (action.startsWith("wholesale.")) return `/admin/wholesale/${id}`;
      if (action.startsWith("retail.")) return `/admin/requests/${id}`;
      return null;
    default:
      return null;
  }
}

function prettyMeta(metaJson: string): { short: string | null; full: string | null } {
  try {
    const parsed = JSON.parse(metaJson || "{}") as Record<string, unknown>;
    const keys = Object.keys(parsed);
    if (!keys.length) return { short: null, full: null };
    const short = keys
      .slice(0, 3)
      .map((k) => {
        const v = parsed[k];
        return typeof v === "string" || typeof v === "number" || typeof v === "boolean" ? `${k}=${String(v).slice(0, 40)}` : k;
      })
      .join(" · ");
    return { short, full: JSON.stringify(parsed, null, 2) };
  } catch {
    return { short: null, full: null };
  }
}

function qs(f: AuditFilters, patch: Partial<AuditFilters>): string {
  const p = new URLSearchParams({ tab: "audit" });
  for (const [k, v] of Object.entries({ ...f, ...patch })) if (v) p.set(k, String(v));
  return `?${p.toString()}`;
}

/**
 * "Who did what": the full security log with filters by person, area, text
 * and dates, paged, each row expandable to the exact input it recorded.
 */
export async function AuditLogView({
  filters,
  admins,
  locale,
}: {
  filters: AuditFilters;
  admins: { id: string; name: string; email: string; role: string }[];
  locale: Locale;
}) {
  const ar = locale === "ar";
  const page = Math.max(1, Math.min(10_000, Number.parseInt(filters.page ?? "1", 10) || 1));
  const where = auditWhere(filters);
  const [rows, total] = await Promise.all([
    prisma.adminAuditLog.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * PAGE, take: PAGE }),
    prisma.adminAuditLog.count({ where }),
  ]);
  const byId = new Map(admins.map((a) => [a.id, a]));
  const pages = Math.max(1, Math.ceil(total / PAGE));
  const exportQs = new URLSearchParams();
  for (const [k, v] of Object.entries(filters)) if (v && k !== "page") exportQs.set(k, v);
  const active = Boolean(filters.who || filters.area || filters.q || filters.from || filters.to);

  return (
    <div className="space-y-4" data-audit-view="">
      <form className="rad-audit__filters" role="search" aria-label={ar ? "تصفية السجل" : "Filter the log"}>
        <input type="hidden" name="tab" value="audit" />
        <label>
          <span>{ar ? "من" : "Who"}</span>
          <select name="who" defaultValue={filters.who ?? ""} className="rad-inp">
            <option value="">{ar ? "الجميع" : "Everyone"}</option>
            {admins.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span>{ar ? "القسم" : "Area"}</span>
          <select name="area" defaultValue={filters.area ?? ""} className="rad-inp">
            <option value="">{ar ? "كل الأقسام" : "All areas"}</option>
            {AREAS.map((a) => (
              <option key={a.id} value={a.id}>
                {ar ? a.ar : a.en}
              </option>
            ))}
          </select>
        </label>
        <label className="rad-audit__grow">
          <span>{ar ? "بحث (إجراء، هدف، رقم طلب، عنوان IP)" : "Search (action, target, order ref, IP)"}</span>
          <input name="q" defaultValue={filters.q ?? ""} className="rad-inp" dir="ltr" maxLength={120} />
        </label>
        <label>
          <span>{ar ? "من تاريخ" : "From"}</span>
          <input type="date" name="from" defaultValue={filters.from ?? ""} className="rad-inp" />
        </label>
        <label>
          <span>{ar ? "إلى تاريخ" : "To"}</span>
          <input type="date" name="to" defaultValue={filters.to ?? ""} className="rad-inp" />
        </label>
        <div className="rad-audit__btns">
          <button type="submit" className="rad-btn rad-pri rad-sm">
            {ar ? "تطبيق" : "Apply"}
          </button>
          {active ? (
            <Link href="?tab=audit" className="rad-btn rad-gh rad-sm" prefetch={false}>
              {ar ? "مسح" : "Clear"}
            </Link>
          ) : null}
          <a href={`/api/admin/audit-export?${exportQs.toString()}`} className="rad-btn rad-gh rad-sm" download>
            {ar ? "تصدير CSV" : "Export CSV"}
          </a>
        </div>
      </form>

      <p className="text-xs tabular-nums" style={{ color: "var(--rad-tx3)" }} aria-live="polite">
        {ar ? `${total} سجلّاً` : `${total} entries`}
        {pages > 1 ? (ar ? ` · صفحة ${page} من ${pages}` : ` · page ${page} of ${pages}`) : ""}
      </p>

      <Card padded={false} className="overflow-hidden">
        {rows.length === 0 ? (
          <p className="px-4 py-8 text-center text-sm" style={{ color: "var(--rad-tx3)" }}>
            {ar ? "لا شيء يطابق هذا البحث." : "Nothing matches."}
          </p>
        ) : (
          <ol className="rad-audit__list">
            {rows.map((row) => {
              const who = row.adminId ? byId.get(row.adminId) : undefined;
              const href = targetHref(row.action, row.target);
              const meta = prettyMeta(row.metaJson);
              const risky = /disable|totp_reset|password_reset|revoke|delete|kill_switch|logout|role/.test(row.action);
              return (
                <li key={row.id} className="rad-audit__row">
                  <time dateTime={row.createdAt.toISOString()} className="rad-audit__when">
                    {formatDate(row.createdAt, locale, { dateStyle: "medium", timeStyle: "short" })}
                  </time>
                  <span className="rad-audit__who">
                    {who ? (
                      <Link href={qs(filters, { who: who.id, page: undefined })} prefetch={false}>
                        {who.name}
                      </Link>
                    ) : (
                      <span style={{ color: "var(--rad-tx3)" }}>{row.adminId ? row.adminId.slice(0, 8) : ar ? "النظام" : "System"}</span>
                    )}
                  </span>
                  <span className="rad-audit__what">
                    <bdi dir="ltr" className="font-mono text-xs">
                      {row.action}
                    </bdi>
                    {risky ? <Pill tone="warn">{ar ? "حسّاس" : "Sensitive"}</Pill> : null}
                  </span>
                  <span className="rad-audit__target">
                    {href ? (
                      <Link href={href} prefetch={false} dir="ltr">
                        {row.target}
                      </Link>
                    ) : (
                      <bdi dir="ltr">{row.target || "—"}</bdi>
                    )}
                  </span>
                  {meta.full ? (
                    <details className="rad-audit__meta">
                      <summary>
                        <bdi dir="ltr">{meta.short}</bdi>
                      </summary>
                      <pre dir="ltr">{meta.full}</pre>
                      {row.ip ? (
                        <p dir="ltr">
                          IP <span className="font-mono">{row.ip}</span>
                        </p>
                      ) : null}
                    </details>
                  ) : (
                    <span className="rad-audit__meta" dir="ltr">
                      {row.ip ? <span className="font-mono">{row.ip}</span> : "—"}
                    </span>
                  )}
                </li>
              );
            })}
          </ol>
        )}
      </Card>

      {pages > 1 ? (
        <nav className="flex items-center justify-between gap-2" aria-label={ar ? "صفحات السجل" : "Log pages"}>
          {page > 1 ? (
            <Link href={qs(filters, { page: String(page - 1) })} className="rad-btn rad-gh rad-sm" prefetch={false} rel="prev">
              {ar ? "الأحدث" : "Newer"}
            </Link>
          ) : (
            <span />
          )}
          {page < pages ? (
            <Link href={qs(filters, { page: String(page + 1) })} className="rad-btn rad-gh rad-sm" prefetch={false} rel="next">
              {ar ? "الأقدم" : "Older"}
            </Link>
          ) : null}
        </nav>
      ) : null}
    </div>
  );
}
