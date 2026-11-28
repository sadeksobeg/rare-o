import { Info } from "lucide-react";
import { Avatar, Card, Pill } from "@/components/ui-kit";
import type { PillTone } from "@/components/ui-kit/pill";
import { RecordPaymentButton } from "@/components/admin/staff/record-payment-button";
import { undoStaffPaymentAction } from "@/app/staff-actions";
import { SubscriptionForm } from "@/components/admin/staff/subscription-form";
import { PlanHero } from "@/components/admin/staff/plan-hero";
import { requireAdminSessionOrRedirect } from "@/lib/auth/admin-session";
import { prisma } from "@/lib/db/prisma";
import { formatDate } from "@/lib/i18n/format";
import { getRequestDictionary } from "@/lib/i18n/server";
import { billedMonths, monthKey, monthStatus, type MonthStatus } from "@/lib/staff/billing";
import { staffCopy } from "@/lib/staff/copy";
import { getAdminRole, isAdminRole } from "@/lib/staff/roles";

export const dynamic = "force-dynamic";

const TONE: Record<MonthStatus, PillTone> = {
  paid: "ok",
  due: "warn",
  overdue: "err",
  upcoming: "no",
};

function money(n: number, currency: string, numberLocale: string) {
  try {
    return new Intl.NumberFormat(numberLocale, {
      style: "currency",
      currency,
      maximumFractionDigits: 2,
    }).format(n);
  } catch {
    return `${n.toFixed(2)} ${currency}`;
  }
}

/**
 * Support plan billed to the client (default 125 USD / month).
 * Support (developer company) manages it; the client sees it read-only.
 */
export default async function SupportPlanPage() {
  const session = await requireAdminSessionOrRedirect();
  const { locale } = await getRequestDictionary();
  const c = staffCopy(locale);
  // Server-side: only the support role gets the edit/record controls.
  const canManage = (await getAdminRole(session.sub)) === "support";

  const [staff, admins] = await Promise.all([
    prisma.adminUser.findMany({
      where: { role: "support" },
      orderBy: { createdAt: "asc" },
      select: { id: true, name: true, email: true, role: true, createdAt: true },
    }),
    prisma.adminUser.findMany({ select: { id: true, name: true } }),
  ]);
  const subs = await prisma.staffSubscription.findMany({
    where: { adminId: { in: staff.map((s) => s.id) } },
    include: { payments: { orderBy: { periodMonth: "desc" } } },
  });
  const subByAdmin = new Map(subs.map((s) => [s.adminId, s]));
  const nameById = new Map(admins.map((a) => [a.id, a.name]));
  const now = new Date();
  const thisMonth = monthKey(now);
  const today = now.toISOString().slice(0, 10);

  // the plan at a glance: the first support member's subscription
  const lead = staff[0] ? subByAdmin.get(staff[0].id) : undefined;
  const leadSummary = (() => {
    if (!lead) return null;
    const fee = Number(lead.monthlyFee);
    const paid = new Set(lead.payments.map((p) => p.periodMonth));
    const end = lead.active === false && lead.endedAt ? lead.endedAt : now;
    const months = billedMonths(lead.startDate, end).map((m) => monthStatus(m, paid.has(m), lead.dueDay, now));
    const due = months.filter((s) => s === "due" || s === "overdue").length;
    const unpaid = billedMonths(lead.startDate, end).filter((m) => !paid.has(m)).sort();
    return {
      fee,
      feeText: money(fee, lead.currency, c.numberLocale),
      paidMonths: months.filter((s) => s === "paid").length,
      dueMonths: due,
      nextDue: unpaid[0] ?? null,
      title: lead.title || c.titleDefault,
    };
  })();

  return (
    <section data-admin-support-plan="" className="space-y-5 pb-16">
      <header className="rad-phead">
        <div className="min-w-0">
          <h1>{c.payTitle}</h1>
          <p>{canManage ? c.payLead : c.payLeadClient}</p>
        </div>
      </header>

      {leadSummary ? <PlanHero locale={locale} {...leadSummary} /> : null}

      {staff.length === 0 ? (
        <Card>
          <p className="text-sm" style={{ color: "var(--rad-tx2)" }}>
            {c.noStaff}
          </p>
        </Card>
      ) : null}

      {staff.map((member) => {
        const sub = subByAdmin.get(member.id);
        const role = isAdminRole(member.role) ? member.role : "admin";
        const fee = sub ? Number(sub.monthlyFee) : 125;
        const currency = sub?.currency ?? "USD";
        const paidSet = new Set(sub?.payments.map((p) => p.periodMonth) ?? []);
        // through next month: a plan starting next month already shows, as "upcoming"
        const ahead = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1));
        const lastMonth = sub?.active === false && sub.endedAt ? sub.endedAt : ahead;
        const months = sub ? billedMonths(sub.startDate, lastMonth) : [];
        const rows = months
          .map((m) => ({ m, status: monthStatus(m, paidSet.has(m), sub?.dueDay ?? 1, now) }))
          .reverse();
        const unpaid = rows.filter((r) => r.status !== "paid").map((r) => r.m);
        const owed = rows.filter((r) => r.status === "due" || r.status === "overdue").length * fee;
        const paidTotal = sub?.payments.reduce((t, p) => t + Number(p.amount), 0) ?? 0;
        const oldestUnpaid = [...unpaid].sort()[0] ?? thisMonth;
        const nextMonth = monthKey(new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1)));
        const nextDue = [...unpaid].sort()[0] ?? nextMonth;

        return (
          <Card key={member.id} className="space-y-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <Avatar size="md" gradient="g2">
                  {member.name.trim().slice(0, 1) || "S"}
                </Avatar>
                <div>
                  <p className="font-medium" style={{ color: "var(--rad-tx)" }}>
                    {member.name} <Pill tone="info">{c.roles[role]}</Pill>
                  </p>
                  <p className="text-sm" style={{ color: "var(--rad-tx3)" }} dir="ltr">
                    {member.email}
                  </p>
                </div>
              </div>
              {sub && canManage ? (
                <RecordPaymentButton
                  subscriptionId={sub.id}
                  unpaidMonths={[...unpaid].sort()}
                  defaultMonth={oldestUnpaid}
                  amount={fee.toFixed(2)}
                  currency={currency}
                  today={today}
                  c={c}
                />
              ) : null}
            </div>

            {sub ? (
              <dl className="grid gap-3 sm:grid-cols-4">
                {[
                  {
                    k: sub.title || c.titleDefault,
                    v: `${money(fee, currency, c.numberLocale)} ${c.monthly}`,
                  },
                  { k: c.paidTotal, v: money(paidTotal, currency, c.numberLocale) },
                  { k: c.outstanding, v: money(owed, currency, c.numberLocale), warn: owed > 0 },
                  {
                    k: sub.active ? c.nextDue : c.inactive,
                    v: sub.active ? nextDue : formatDate(sub.endedAt ?? now, locale),
                  },
                ].map((s) => (
                  <div
                    key={s.k}
                    className="rounded-[12px] border p-4"
                    style={{ borderColor: s.warn ? "var(--rad-warn, var(--rad-bd))" : "var(--rad-bd)" }}
                  >
                    <dt className="text-xs" style={{ color: "var(--rad-tx3)" }}>
                      {s.k}
                    </dt>
                    <dd className="mt-1 text-lg font-medium tabular-nums" style={{ color: "var(--rad-tx)" }}>
                      <bdi dir="ltr">{s.v}</bdi>
                    </dd>
                  </div>
                ))}
              </dl>
            ) : (
              <p className="text-sm" style={{ color: "var(--rad-tx3)" }}>
                {c.noSub}
              </p>
            )}

            {sub && rows.length ? (
              <div>
                <h2 className="mb-3 text-sm font-medium" style={{ color: "var(--rad-tx2)" }}>
                  {c.months}
                </h2>
                <ul className="flex flex-wrap gap-2">
                  {rows.slice(0, 24).map((r) => (
                    <li key={r.m} className="flex items-center gap-2 rounded-[10px] border px-3 py-2 text-sm" style={{ borderColor: "var(--rad-bd)" }}>
                      <bdi dir="ltr" className="tabular-nums" style={{ color: "var(--rad-tx)" }}>
                        {r.m}
                      </bdi>
                      <Pill tone={TONE[r.status]}>{c.status[r.status]}</Pill>
                      {canManage && sub ? (
                        r.status === "paid" ? (
                          <form action={undoStaffPaymentAction}>
                            <input type="hidden" name="paymentId" value={sub.payments.find((p) => p.periodMonth === r.m)?.id ?? ""} />
                            <button type="submit" className="rad-btn rad-gh rad-sm">
                              {locale === "ar" ? "اجعله غير مدفوع" : "Mark unpaid"}
                            </button>
                          </form>
                        ) : (
                          <RecordPaymentButton
                            subscriptionId={sub.id}
                            unpaidMonths={[r.m]}
                            defaultMonth={r.m}
                            amount={fee.toFixed(2)}
                            currency={currency}
                            today={today}
                            c={c}
                          />
                        )
                      ) : null}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}

            {sub ? (
              <div>
                <h2 className="mb-3 text-sm font-medium" style={{ color: "var(--rad-tx2)" }}>
                  {c.history}
                </h2>
                {sub.payments.length === 0 ? (
                  <p className="text-sm" style={{ color: "var(--rad-tx3)" }}>
                    {c.noPayments}
                  </p>
                ) : (
                  <div className="overflow-x-auto rounded-[12px] border focus-visible:outline-2 focus-visible:outline-[var(--rad-ac)]" style={{ borderColor: "var(--rad-bd)" }} tabIndex={0} role="region" aria-label={c.history}>
                    <table className="min-w-full text-sm">
                      <thead className="text-xs" style={{ color: "var(--rad-tx3)" }}>
                        <tr>
                          {[c.month, c.amount, c.paidAt, c.method, c.reference, c.recordedBy].map((h) => (
                            <th key={h} className="px-4 py-3 text-start font-medium">
                              {h}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {sub.payments.map((p) => (
                          <tr key={p.id} className="border-t" style={{ borderColor: "var(--rad-bd)" }}>
                            <td className="px-4 py-3 tabular-nums" dir="ltr">
                              {p.periodMonth}
                            </td>
                            <td className="px-4 py-3 tabular-nums">
                              <bdi dir="ltr">{money(Number(p.amount), p.currency, c.numberLocale)}</bdi>
                            </td>
                            <td className="px-4 py-3">{formatDate(p.paidAt, locale)}</td>
                            <td className="px-4 py-3">{p.method || "—"}</td>
                            <td className="px-4 py-3" dir="ltr">
                              {p.reference || "—"}
                            </td>
                            <td className="px-4 py-3" style={{ color: "var(--rad-tx3)" }}>
                              {p.recordedByAdminId ? nameById.get(p.recordedByAdminId) ?? "—" : "—"}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            ) : null}

            {canManage ? (
            <details className="rounded-[12px] border p-4" style={{ borderColor: "var(--rad-bd)" }} open={!sub}>
              <summary className="cursor-pointer text-sm font-medium" style={{ color: "var(--rad-tx)" }}>
                {sub ? c.edit : c.setup}
              </summary>
              <div className="mt-4">
                <SubscriptionForm
                  adminId={member.id}
                  c={c}
                  draft={{
                    title: sub?.title ?? c.titleDefault,
                    monthlyFee: fee.toFixed(2),
                    currency,
                    startMonth: sub ? monthKey(sub.startDate) : thisMonth,
                    dueDay: sub?.dueDay ?? 1,
                    active: sub?.active ?? true,
                    note: sub?.note ?? "",
                  }}
                />
              </div>
            </details>
            ) : null}
          </Card>
        );
      })}

      <p className="text-xs" style={{ color: "var(--rad-tx3)" }}>
        {c.noOnlinePay}
      </p>
      {!canManage ? (
        <p className="flex items-start gap-2 text-xs" style={{ color: "var(--rad-tx3)" }}>
          <Info className="mt-0.5 size-3.5 shrink-0" strokeWidth={1.5} aria-hidden />
          {c.presenceDisclosure}
        </p>
      ) : null}
    </section>
  );
}
