import { ChannelApp } from "@/components/admin/staff/channel-app";
import { requireAdminSessionOrRedirect } from "@/lib/auth/admin-session";
import { prisma } from "@/lib/db/prisma";
import { getRequestDictionary } from "@/lib/i18n/server";
import {
  CHANNEL_KINDS,
  CHANNEL_REF_TYPES,
  listChannelMessages,
  type ChannelKind,
  type ChannelMessage,
  type ChannelRefType,
} from "@/lib/staff/channel";
import { channelCopy } from "@/lib/staff/channel-copy";
import { getAdminRole, isAdminRole } from "@/lib/staff/roles";

export const dynamic = "force-dynamic";

function one(v: string | string[] | undefined): string {
  return (Array.isArray(v) ? v[0] : v) ?? "";
}

/**
 * Live team channel between the owner/admins and support. The page renders the
 * latest messages; the client then syncs every few seconds (new messages,
 * edits, read receipts, typing) and reports what was actually seen.
 *
 * Query: ?q= search · ?kind=issue|done · ?ref=type:id&label= (messages about one
 * record, and the composer pre-linked to it) · ?prefill= draft text.
 */
export default async function TeamChannelPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const session = await requireAdminSessionOrRedirect();
  const sp = await searchParams;
  const { locale } = await getRequestDictionary();
  const c = channelCopy(locale);

  const kindRaw = one(sp.kind);
  const prefillBody = one(sp.prefill).slice(0, 4000);
  // Older links (?kind=issue&prefill=…) meant "draft an issue", not "filter".
  const composeRaw = one(sp.compose) || (prefillBody ? kindRaw : "");
  const kind = !prefillBody && (CHANNEL_KINDS as readonly string[]).includes(kindRaw) ? (kindRaw as ChannelKind) : null;
  const q = one(sp.q).trim().slice(0, 120);
  const [refTypeRaw, ...refRest] = one(sp.ref).split(":");
  const refId = refRest.join(":").trim().slice(0, 64);
  const ref =
    refTypeRaw && refId && (CHANNEL_REF_TYPES as readonly string[]).includes(refTypeRaw)
      ? { type: refTypeRaw as ChannelRefType, id: refId, label: one(sp.label).trim().slice(0, 120) || refId }
      : null;
  const prefillKind = (CHANNEL_KINDS as readonly string[]).includes(composeRaw) ? (composeRaw as ChannelKind) : null;

  const [role, page, issueRows, admins, mark] = await Promise.all([
    getAdminRole(session.sub),
    listChannelMessages({ q: q || undefined, kind: kind ?? undefined, ref: ref ?? undefined, take: 80 }),
    prisma.staffMessage.findMany({ where: { kind: "issue", deletedAt: null }, orderBy: { createdAt: "desc" }, take: 40, select: { id: true } }),
    prisma.adminUser.findMany({ select: { id: true, name: true, role: true, lastSeenAt: true }, orderBy: [{ lastSeenAt: { sort: "desc", nulls: "last" } }] }),
    prisma.staffChannelRead.findUnique({ where: { adminId: session.sub }, select: { lastReadAt: true } }),
  ]);
  // Open issues are listed in full even when the thread shows only recent messages.
  const issueIds = issueRows.map((r) => r.id);
  const inPage = new Map(page.messages.map((m) => [m.id, m]));
  const missing = issueIds.filter((id) => !inPage.has(id));
  const extra = missing.length ? (await listIssuesById(missing)) : [];
  const issues = [...issueIds.map((id) => inPage.get(id)).filter((m): m is ChannelMessage => !!m), ...extra];

  // Unread = others' messages on this page newer than the old watermark that I have no receipt for.
  const floor = mark?.lastReadAt.getTime() ?? 0;
  const unreadIds = page.messages
    .filter((m) => m.authorId !== session.sub && !m.deletedAt && !m.readBy.includes(session.sub) && new Date(m.createdAt).getTime() > floor)
    .map((m) => m.id);

  return (
    <section data-admin-channel="" className="rad-chan">
      <header className="rad-phead">
        <div className="min-w-0">
          <h1>{c.title}</h1>
          <p>{c.lead}</p>
        </div>
      </header>
      <ChannelApp
        me={session.sub}
        isSupport={role === "support"}
        people={admins.map((a) => ({
          id: a.id,
          name: a.name,
          role: isAdminRole(a.role) ? a.role : "admin",
          lastSeenAt: a.lastSeenAt?.toISOString() ?? null,
        }))}
        initial={page}
        initialIssues={issues}
        unreadIds={unreadIds}
        filters={{ q, kind, ref }}
        prefill={{ body: prefillBody, kind: prefillKind, ref: null }}
        c={c}
        locale={locale === "ar" ? "ar" : "en"}
        serverNow={Date.now()}
      />
    </section>
  );
}

async function listIssuesById(ids: string[]): Promise<ChannelMessage[]> {
  const { getChannelMessage } = await import("@/lib/staff/channel");
  const rows = await Promise.all(ids.map((id) => getChannelMessage(id)));
  return rows.filter((m): m is ChannelMessage => !!m);
}
