import Link from "next/link";
import { ShieldCheck, Wallet } from "lucide-react";
import { RoleSelect } from "@/components/admin/staff/role-select";
import { StaffCreateButton } from "@/components/admin/staff/staff-create-button";
import { AccountActions } from "@/components/admin/staff/account-actions";
import { accountCopy } from "@/lib/staff/account-copy";
import { AuditLogView } from "@/components/admin/support/audit-log-view";
import { auditFiltersFrom } from "@/lib/staff/audit-query";
import { staffCopy } from "@/lib/staff/copy";
import { getAdminRole, isAdminRole } from "@/lib/staff/roles";
import { Avatar, Card, Pill } from "@/components/ui-kit";
import { getAdminSession } from "@/lib/auth/admin-session";
import { prisma } from "@/lib/db/prisma";
import { getRequestDictionary } from "@/lib/i18n/server";
import { formatRelative } from "@/lib/i18n/format";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AdminTeamPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const tabRaw = typeof sp.tab === "string" ? sp.tab : undefined;
  const auditFilters = auditFiltersFrom(sp);
  const tab = tabRaw === "audit" ? "audit" : "team";
  const { locale, dict } = await getRequestDictionary();
  const u = dict.adminUi;
  const session = await getAdminSession();
  const sc = staffCopy(locale);
  const isSupport = session ? (await getAdminRole(session.sub)) === "support" : false;

  const [admins, auditTotal] = await Promise.all([
    prisma.adminUser.findMany({
      orderBy: { createdAt: "asc" },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        totpEnabledAt: true,
        createdAt: true,
        disabledAt: true,
        disabledReason: true,
      },
    }),
    prisma.adminAuditLog.count(),
  ]);

  const adminById = new Map(admins.map((a) => [a.id, a]));
  const ac = accountCopy(locale);
  const selfHasTotp = Boolean(session && adminById.get(session.sub)?.totpEnabledAt);
  const with2fa = admins.filter((a) => a.totpEnabledAt).length;

  return (
    <section data-admin-team="" className="space-y-5 pb-16">
      <header className="rad-phead">
        <div className="flex min-w-0 flex-1 flex-wrap items-end justify-between gap-3">
          <div className="min-w-0">
            <h1 style={{ fontFamily: "var(--rad-font, inherit)" }}>
              {u.teamTitle}
            </h1>
            <p>
              {u.teamLead}
              {" · "}
              <span className="tabular-nums">
                {admins.length} {u.teamTabTeam} · {with2fa} 2FA · {auditTotal}{" "}
                {u.teamTabAudit}
              </span>
            </p>
          </div>
          <div className="rad-pact">
            <Link href="/admin/support-plan" className="rad-btn rad-gh rad-sm">
              <Wallet className="size-4" strokeWidth={1.5} aria-hidden />
              {sc.staffPayLink}
            </Link>
            {isSupport ? <StaffCreateButton c={sc} /> : null}
            <Link
              href="/admin/settings/security"
              className="rad-btn rad-gh rad-sm"
            >
              <ShieldCheck className="size-4" strokeWidth={1.5} aria-hidden />
              {u.teamSecurityLink}
            </Link>
          </div>
        </div>
      </header>

      <div
        role="tablist"
        aria-label={u.teamTitle}
        className="rad-seg inline-flex max-w-full"
      >
        {(
          [
            { id: "team" as const, label: u.teamTabTeam },
            { id: "audit" as const, label: u.teamTabAudit },
          ] as const
        ).map((item) => {
          const selected = tab === item.id;
          return (
            <Link
              key={item.id}
              href={
                item.id === "audit"
                  ? "/admin/team?tab=audit"
                  : "/admin/team?tab=team"
              }
              role="tab"
              aria-selected={selected}
              className={cn(selected && "rad-on")}
            >
              {item.label}
            </Link>
          );
        })}
      </div>

      {tab === "team" ? (
        <Card padded={false} className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead
                className="border-b text-xs"
                style={{
                  borderColor: "var(--rad-bd)",
                  color: "var(--rad-tx3)",
                }}
              >
                <tr>
                  <th className="px-4 py-3 text-start font-medium">
                    {u.teamColName}
                  </th>
                  <th className="px-4 py-3 text-start font-medium">
                    {u.teamColEmail}
                  </th>
                  <th className="px-4 py-3 text-start font-medium">
                    {sc.roleCol}
                  </th>
                  <th className="px-4 py-3 text-start font-medium">2FA</th>
                  <th className="px-4 py-3 text-start font-medium">
                    {u.teamColSince}
                  </th>
                  <th className="px-4 py-3 text-start font-medium" />
                </tr>
              </thead>
              <tbody>
                {admins.map((member) => {
                  const initial = member.name.trim().slice(0, 1) || "A";
                  const isSelf = session?.sub === member.id;
                  return (
                    <tr
                      key={member.id}
                      className="border-t"
                      style={{ borderColor: "var(--rad-bd)" }}
                    >
                      <td className="px-4 py-3">
                        <span
                          className="flex items-center gap-3 font-medium"
                          style={{ color: "var(--rad-tx)" }}
                        >
                          <Avatar size="sm" gradient="g2">
                            {initial}
                          </Avatar>
                          {member.name}
                          {member.disabledAt ? (
                            <Pill tone="err">{ac.disabled}</Pill>
                          ) : null}
                        </span>
                        {member.disabledAt ? (
                          <span className="mt-1 block text-xs" style={{ color: "var(--rad-tx3)" }}>
                            {ac.disabledSince} {formatRelative(member.disabledAt, locale)}
                            {member.disabledReason ? ` · ${member.disabledReason}` : ""}
                          </span>
                        ) : null}
                      </td>
                      <td className="px-4 py-3" dir="ltr">
                        {member.email}
                      </td>
                      <td className="px-4 py-3">
                        {isSupport && !isSelf ? (
                          <RoleSelect
                            adminId={member.id}
                            role={isAdminRole(member.role) ? member.role : "admin"}
                            label={`${sc.roleCol} — ${member.name}`}
                            c={sc}
                          />
                        ) : (
                          <Pill tone={member.role === "owner" ? "new" : member.role === "support" ? "info" : "no"}>
                            {sc.roles[isAdminRole(member.role) ? member.role : "admin"]}
                          </Pill>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <Pill tone={member.totpEnabledAt ? "ok" : "warn"}>
                          {member.totpEnabledAt
                            ? dict.common.switchOn
                            : dict.common.switchOff}
                        </Pill>
                      </td>
                      <td
                        className="px-4 py-3"
                        style={{ color: "var(--rad-tx3)" }}
                      >
                        {formatRelative(member.createdAt, locale)}
                      </td>
                      <td className="px-4 py-3">
                        {isSelf ? (
                          <Link
                            href="/admin/settings/security"
                            className="text-sm font-medium underline-offset-4 hover:underline"
                            style={{ color: "var(--rad-ac)" }}
                          >
                            {u.teamSecurityLink}
                          </Link>
                        ) : isSupport ? (
                          <AccountActions
                            adminId={member.id}
                            name={member.name}
                            email={member.email}
                            disabled={!!member.disabledAt}
                            hasTotp={!!member.totpEnabledAt}
                            needTotp={selfHasTotp}
                            c={ac}
                          />
                        ) : null}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p
            className="border-t px-4 py-3 text-xs"
            style={{
              borderColor: "var(--rad-bd)",
              color: "var(--rad-tx3)",
            }}
          >
            {u.teamInviteNote}
          </p>
        </Card>
      ) : (
        <AuditLogView filters={auditFilters} admins={admins} locale={locale} />
      )}
    </section>
  );
}
