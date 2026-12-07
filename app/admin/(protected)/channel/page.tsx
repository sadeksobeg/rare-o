import Link from "next/link";
import { CircleAlert, CircleCheck, MessageSquareText } from "lucide-react";
import { Avatar } from "@/components/ui-kit";
import { ChannelComposer } from "@/components/admin/staff/channel-composer";
import { ChannelDeleteButton } from "@/components/admin/staff/channel-delete-button";
import { ChannelThread } from "@/components/admin/staff/channel-thread";
import { resolveStaffIssueAction } from "@/app/staff-actions";
import { requireAdminSessionOrRedirect } from "@/lib/auth/admin-session";
import { prisma } from "@/lib/db/prisma";
import { formatDate, formatRelative } from "@/lib/i18n/format";
import { getRequestDictionary } from "@/lib/i18n/server";
import { staffCopy } from "@/lib/staff/copy";
import { getAdminRole, isAdminRole } from "@/lib/staff/roles";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

const KINDS = ["note", "issue", "done"] as const;
type Kind = (typeof KINDS)[number];
const KIND_ICON = { note: MessageSquareText, issue: CircleAlert, done: CircleCheck } as const;
const ONLINE_MS = 2 * 60 * 1000;
const GROUP_MS = 5 * 60 * 1000;

/** Order references inside a message open their record. */
const REF = /\b(RO|DP|WH)-\d{4}-[A-Z0-9]{3,10}\b/g;
const REF_HREF: Record<string, string> = { RO: "/admin/requests?q=", DP: "/admin/deals?q=", WH: "/admin/wholesale?q=" };
function linkify(text: string) {
  const out: React.ReactNode[] = [];
  let last = 0;
  for (const m of text.matchAll(REF)) {
    const at = m.index ?? 0;
    if (at > last) out.push(text.slice(last, at));
    out.push(
      <Link key={at} href={`${REF_HREF[m[1]!]}${encodeURIComponent(m[0])}`} prefetch={false} className="rad-chan__ref">
        <bdi dir="ltr">{m[0]}</bdi>
      </Link>
    );
    last = at + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

/** Shared team thread between the owner/admins and support: a real chat, with open issues and who is here. */
export default async function TeamChannelPage({
  searchParams,
}: {
  searchParams: Promise<{ kind?: string; prefill?: string }>;
}) {
  const session = await requireAdminSessionOrRedirect();
  const role = await getAdminRole(session.sub);
  const canDelete = role === "support";
  const { kind: kindRaw, prefill: prefillRaw } = await searchParams;
  const kind = KINDS.includes(kindRaw as Kind) ? (kindRaw as Kind) : null;
  const prefill = typeof prefillRaw === "string" ? prefillRaw.slice(0, 4000) : "";
  const { locale } = await getRequestDictionary();
  const ar = locale === "ar";
  const c = staffCopy(locale);

  const [messages, admins, read, openIssues] = await Promise.all([
    prisma.staffMessage.findMany({ where: kind ? { kind } : undefined, orderBy: { createdAt: "desc" }, take: 200 }),
    prisma.adminUser.findMany({ select: { id: true, name: true, role: true, lastSeenAt: true }, orderBy: { lastSeenAt: "desc" } }),
    prisma.staffChannelRead.findUnique({ where: { adminId: session.sub } }),
    prisma.staffMessage.findMany({ where: { kind: "issue" }, orderBy: { createdAt: "desc" }, take: 30 }),
  ]);
  const lastRead = read?.lastReadAt ?? new Date(0);
  const now = new Date();
  // Viewing the channel marks it read for this admin.
  await prisma.staffChannelRead.upsert({
    where: { adminId: session.sub },
    create: { adminId: session.sub, lastReadAt: now },
    update: { lastReadAt: now },
  });
  const byId = new Map(admins.map((a) => [a.id, a]));
  const thread = [...messages].reverse();
  const firstNew = thread.findIndex((m) => m.createdAt > lastRead && m.authorId !== session.sub);
  const dayKey = (d: Date) => d.toISOString().slice(0, 10);
  const today = dayKey(now);
  const yesterday = dayKey(new Date(now.getTime() - 86400000));
  const dayLabel = (d: Date) => {
    const k = dayKey(d);
    if (k === today) return ar ? "اليوم" : "Today";
    if (k === yesterday) return ar ? "أمس" : "Yesterday";
    return formatDate(d, locale, { weekday: "long", day: "numeric", month: "long" });
  };
  const online = (a: { lastSeenAt: Date | null }) => Boolean(a.lastSeenAt && now.getTime() - a.lastSeenAt.getTime() < ONLINE_MS);
  const nameOf = (id: string) => (id === session.sub ? c.you : byId.get(id)?.name ?? "—");
  const roleOf = (id: string) => {
    const r = byId.get(id)?.role;
    return isAdminRole(r) ? r : "admin";
  };
  const filters = [
    { id: null as Kind | null, label: c.filterAll },
    ...KINDS.map((k) => ({ id: k as Kind | null, label: c.kinds[k] })),
  ];

  return (
    <section data-admin-channel="" className="rad-chan">
      <header className="rad-phead">
        <div className="min-w-0">
          <h1>{c.channelTitle}</h1>
          <p>{c.channelLead}</p>
        </div>
      </header>

      <div className="rad-chan__grid">
        <div className="rad-chan__main">
          <div className="rad-chan__bar">
            <nav className="rad-chan__filters" aria-label={c.kindLabel}>
              {filters.map((f) => (
                <Link key={f.id ?? "all"} href={f.id ? `/admin/channel?kind=${f.id}` : "/admin/channel"} aria-current={kind === f.id ? "page" : undefined}>
                  {f.label}
                </Link>
              ))}
            </nav>
            <span className="rad-chan__count">{ar ? `${thread.length} رسالة` : `${thread.length} messages`}</span>
          </div>

          <ChannelThread count={thread.length} label={c.channelTitle}>
            {thread.length === 0 ? (
              <div className="rad-chan__empty">
                <MessageSquareText width={28} height={28} strokeWidth={1.5} aria-hidden />
                <b>{c.empty}</b>
                <span>{ar ? "اكتب أول رسالة للفريق بالأسفل." : "Write the first message below."}</span>
              </div>
            ) : (
              <ol className="rad-chan__list">
                {thread.map((m, i) => {
                  const prev = thread[i - 1];
                  const mine = m.authorId === session.sub;
                  const k = KINDS.includes(m.kind as Kind) ? (m.kind as Kind) : "note";
                  const newDay = !prev || dayKey(prev.createdAt) !== dayKey(m.createdAt);
                  const grouped = !newDay && prev && prev.authorId === m.authorId && m.createdAt.getTime() - prev.createdAt.getTime() < GROUP_MS && i !== firstNew;
                  const Icon = KIND_ICON[k];
                  return (
                    <li key={m.id} className={cn("rad-msg", mine && "is-mine", grouped && "is-grouped", `is-${k}`)} data-first-new={i === firstNew || undefined}>
                      {newDay ? (
                        <p className="rad-chan__day">
                          <span>{dayLabel(m.createdAt)}</span>
                        </p>
                      ) : null}
                      {i === firstNew ? (
                        <p className="rad-chan__new">
                          <span>{c.newer}</span>
                        </p>
                      ) : null}
                      <div className="rad-msg__row">
                        {grouped ? (
                          <span className="rad-msg__gap" aria-hidden />
                        ) : (
                          <Avatar size="sm" gradient={mine ? "" : "g2"}>
                            {nameOf(m.authorId).trim().slice(0, 1)}
                          </Avatar>
                        )}
                        <div className="rad-msg__body">
                          {!grouped ? (
                            <p className="rad-msg__head">
                              <b>{nameOf(m.authorId)}</b>
                              <span>{c.roles[roleOf(m.authorId)]}</span>
                              <time dateTime={m.createdAt.toISOString()} title={formatDate(m.createdAt, locale, { dateStyle: "medium", timeStyle: "short" })}>
                                {formatDate(m.createdAt, locale, { timeStyle: "short" })}
                              </time>
                            </p>
                          ) : null}
                          <div className="rad-msg__bubble">
                            {k !== "note" ? (
                              <span className="rad-msg__kind">
                                <Icon width={13} height={13} strokeWidth={1.75} aria-hidden />
                                {c.kinds[k]}
                              </span>
                            ) : null}
                            <p dir="auto">{linkify(m.body)}</p>
                          </div>
                          {k === "issue" ? (
                            <form action={resolveStaffIssueAction} className="rad-msg__act">
                              <input type="hidden" name="id" value={m.id} />
                              <button type="submit">
                                <CircleCheck width={14} height={14} strokeWidth={1.75} aria-hidden />
                                {ar ? "تم الحل" : "Mark resolved"}
                              </button>
                            </form>
                          ) : null}
                          {canDelete ? (
                            <ChannelDeleteButton
                              messageId={m.id}
                              label={c.deleteMessage}
                              confirmLabel={c.deleteConfirm}
                            />
                          ) : null}
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ol>
            )}
          </ChannelThread>

          <div className="rad-chan__composer">
            <ChannelComposer c={c} initialKind={kind ?? undefined} initialBody={prefill || undefined} />
          </div>
        </div>

        <aside className="rad-chan__side" aria-label={ar ? "الفريق والمشكلات" : "Team and issues"}>
          <section className="rad-card rad-chan__panel">
            <h2>
              <CircleAlert width={16} height={16} strokeWidth={1.5} aria-hidden />
              {ar ? "مشكلات مفتوحة" : "Open issues"}
              <em>{openIssues.length}</em>
            </h2>
            {openIssues.length === 0 ? (
              <p className="rad-chan__calm">
                <CircleCheck width={16} height={16} strokeWidth={1.5} aria-hidden />
                {ar ? "لا مشكلات مفتوحة" : "No open issues"}
              </p>
            ) : (
              <ul className="rad-chan__issues">
                {openIssues.map((m) => (
                  <li key={m.id}>
                    <p dir="auto">{m.body.length > 140 ? `${m.body.slice(0, 140)}…` : m.body}</p>
                    <div>
                      <span>
                        {nameOf(m.authorId)} · {formatRelative(m.createdAt, locale)}
                      </span>
                      <form action={resolveStaffIssueAction}>
                        <input type="hidden" name="id" value={m.id} />
                        <button type="submit">{ar ? "تم الحل" : "Resolve"}</button>
                      </form>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="rad-card rad-chan__panel">
            <h2>{ar ? "الفريق" : "Team"}</h2>
            <ul className="rad-chan__people">
              {admins.map((a) => (
                <li key={a.id}>
                  <span className="rad-chan__av">
                    <Avatar size="sm" gradient={a.id === session.sub ? "" : "g2"}>
                      {(a.name ?? "?").trim().slice(0, 1)}
                    </Avatar>
                    <i data-on={online(a) || undefined} aria-hidden />
                  </span>
                  <span className="rad-chan__who">
                    <b>{a.id === session.sub ? `${a.name} (${c.you})` : a.name}</b>
                    <small>
                      {c.roles[isAdminRole(a.role) ? a.role : "admin"]} ·{" "}
                      {online(a)
                        ? ar
                          ? "متصل الآن"
                          : "Online now"
                        : a.lastSeenAt
                          ? `${ar ? "آخر ظهور" : "Last seen"} ${formatRelative(a.lastSeenAt, locale)}`
                          : ar
                            ? "لم يدخل بعد"
                            : "Not signed in yet"}
                    </small>
                  </span>
                </li>
              ))}
            </ul>
          </section>
        </aside>
      </div>
    </section>
  );
}
