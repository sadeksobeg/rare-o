import Link from "next/link";
import { Avatar, Card, Pill } from "@/components/ui-kit";
import type { PillTone } from "@/components/ui-kit/pill";
import { ChannelComposer } from "@/components/admin/staff/channel-composer";
import { requireAdminSessionOrRedirect } from "@/lib/auth/admin-session";
import { prisma } from "@/lib/db/prisma";
import { formatDate, formatRelative } from "@/lib/i18n/format";
import { getRequestDictionary } from "@/lib/i18n/server";
import { staffCopy } from "@/lib/staff/copy";
import { isAdminRole } from "@/lib/staff/roles";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

const KINDS = ["note", "issue", "done"] as const;
type Kind = (typeof KINDS)[number];
const TONE: Record<Kind, PillTone> = { note: "no", issue: "warn", done: "ok" };

/** Shared team thread between the owner/admins and support. */
export default async function TeamChannelPage({
  searchParams,
}: {
  searchParams: Promise<{ kind?: string }>;
}) {
  const session = await requireAdminSessionOrRedirect();
  const { kind: kindRaw } = await searchParams;
  const kind = KINDS.includes(kindRaw as Kind) ? (kindRaw as Kind) : null;
  const { locale } = await getRequestDictionary();
  const c = staffCopy(locale);

  const [messages, admins, read] = await Promise.all([
    prisma.staffMessage.findMany({
      where: kind ? { kind } : undefined,
      orderBy: { createdAt: "desc" },
      take: 200,
    }),
    prisma.adminUser.findMany({ select: { id: true, name: true, role: true } }),
    prisma.staffChannelRead.findUnique({ where: { adminId: session.sub } }),
  ]);
  const lastRead = read?.lastReadAt ?? new Date(0);
  // Viewing the channel marks it read for this admin.
  const now = new Date();
  await prisma.staffChannelRead.upsert({
    where: { adminId: session.sub },
    create: { adminId: session.sub, lastReadAt: now },
    update: { lastReadAt: now },
  });
  const byId = new Map(admins.map((a) => [a.id, a]));
  const thread = [...messages].reverse();
  const firstNew = thread.findIndex(
    (m) => m.createdAt > lastRead && m.authorId !== session.sub
  );
  const filters = [
    { id: null as Kind | null, label: c.filterAll },
    ...KINDS.map((k) => ({ id: k as Kind | null, label: c.kinds[k] })),
  ];

  return (
    <section data-admin-channel="" className="space-y-5 pb-16">
      <header className="rad-phead">
        <div className="min-w-0">
          <h1>{c.channelTitle}</h1>
          <p>{c.channelLead}</p>
        </div>
      </header>

      <nav className="rad-seg inline-flex" aria-label={c.kindLabel}>
        {filters.map((f) => (
          <Link
            key={f.id ?? "all"}
            href={f.id ? `/admin/channel?kind=${f.id}` : "/admin/channel"}
            aria-current={kind === f.id ? "page" : undefined}
            className={cn(kind === f.id && "rad-on")}
          >
            {f.label}
          </Link>
        ))}
      </nav>

      <Card padded={false} className="overflow-hidden">
        {thread.length === 0 ? (
          <p className="p-6 text-sm" style={{ color: "var(--rad-tx3)" }}>
            {c.empty}
          </p>
        ) : (
          <ol aria-live="polite">
            {thread.map((m, i) => {
              const author = byId.get(m.authorId);
              const mine = m.authorId === session.sub;
              const role = isAdminRole(author?.role) ? author.role : "admin";
              const k = KINDS.includes(m.kind as Kind) ? (m.kind as Kind) : "note";
              return (
                <li
                  key={m.id}
                  className={cn("px-5 py-4", i > 0 && "border-t")}
                  style={{ borderColor: "var(--rad-bd)" }}
                >
                  {i === firstNew ? (
                    <p className="mb-3 text-xs font-medium" style={{ color: "var(--rad-ac)" }}>
                      {c.newer}
                    </p>
                  ) : null}
                  <div className="flex gap-3">
                    <Avatar size="sm" gradient={mine ? "" : "g2"}>
                      {(author?.name ?? "?").trim().slice(0, 1)}
                    </Avatar>
                    <div className="min-w-0 flex-1">
                      <p className="flex flex-wrap items-center gap-2 text-sm">
                        <b style={{ color: "var(--rad-tx)" }}>
                          {mine ? c.you : author?.name ?? "—"}
                        </b>
                        <span style={{ color: "var(--rad-tx3)" }}>{c.roles[role]}</span>
                        <Pill tone={TONE[k]}>{c.kinds[k]}</Pill>
                        <time
                          dateTime={m.createdAt.toISOString()}
                          title={formatDate(m.createdAt, locale, {
                            dateStyle: "medium",
                            timeStyle: "short",
                          })}
                          className="text-xs"
                          style={{ color: "var(--rad-tx3)" }}
                        >
                          {formatRelative(m.createdAt, locale)}
                        </time>
                      </p>
                      <p
                        className="mt-1.5 whitespace-pre-wrap break-words text-sm leading-relaxed"
                        style={{ color: "var(--rad-tx2)" }}
                        dir="auto"
                      >
                        {m.body}
                      </p>
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </Card>

      <Card>
        <ChannelComposer c={c} />
      </Card>
    </section>
  );
}
