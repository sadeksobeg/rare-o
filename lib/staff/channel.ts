/**
 * Team channel (owner/admins ↔ support): messages, threads, read receipts,
 * typing, attachments and record links. Server-only.
 */
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";

export const CHANNEL_KINDS = ["note", "issue", "done"] as const;
export type ChannelKind = (typeof CHANNEL_KINDS)[number];
export const CHANNEL_PRIORITIES = ["", "high", "urgent"] as const;
export type ChannelPriority = (typeof CHANNEL_PRIORITIES)[number];
export const CHANNEL_REF_TYPES = ["retail", "wholesale", "deal", "brokerage", "product", "trader", "customer", "conversation", "error"] as const;
export type ChannelRefType = (typeof CHANNEL_REF_TYPES)[number];

/** Messages older than this never count as unread. */
const UNREAD_WINDOW_MS = 90 * 86_400_000;
/** "Typing…" shows for this long after the last keystroke ping. */
const TYPING_MS = 6_000;

export type ChannelAttachment = { id: string; fileName: string; mime: string; bytes: number; width: number | null; height: number | null };
export type ChannelMessage = {
  id: string;
  authorId: string;
  body: string;
  kind: ChannelKind;
  priority: ChannelPriority;
  parentId: string | null;
  ref: { type: ChannelRefType; id: string; label: string } | null;
  createdAt: string;
  editedAt: string | null;
  deletedAt: string | null;
  resolvedAt: string | null;
  resolvedById: string | null;
  attachments: ChannelAttachment[];
  /** Admin ids who have seen it (author excluded). */
  readBy: string[];
};

export function refHref(type: string, id: string): string | null {
  const e = encodeURIComponent(id);
  switch (type) {
    case "retail":
      return `/admin/requests/${e}`;
    case "wholesale":
      return `/admin/wholesale/${e}`;
    case "deal":
      return `/admin/deals/${e}`;
    case "brokerage":
      return `/admin/brokerage/${e}`;
    case "product":
      return `/admin/products/${e}`;
    case "trader":
      return `/admin/traders/${e}`;
    case "customer":
      return `/admin/customers/${e}`;
    case "conversation":
      return `/admin/inbox/${e}`;
    case "error":
      return `/admin/support?q=${e}#errors`;
    default:
      return null;
  }
}

const messageSelect = {
  id: true,
  authorId: true,
  body: true,
  kind: true,
  priority: true,
  parentId: true,
  refType: true,
  refId: true,
  refLabel: true,
  createdAt: true,
  editedAt: true,
  deletedAt: true,
  resolvedAt: true,
  resolvedById: true,
  attachments: { select: { id: true, fileName: true, mime: true, bytes: true, width: true, height: true }, orderBy: { createdAt: "asc" as const } },
} satisfies Prisma.StaffMessageSelect;

type Row = Prisma.StaffMessageGetPayload<{ select: typeof messageSelect }>;

function toDto(m: Row, readBy: string[]): ChannelMessage {
  const deleted = !!m.deletedAt;
  const refType = (CHANNEL_REF_TYPES as readonly string[]).includes(m.refType) ? (m.refType as ChannelRefType) : null;
  return {
    id: m.id,
    authorId: m.authorId,
    body: deleted ? "" : m.body,
    kind: (CHANNEL_KINDS as readonly string[]).includes(m.kind) ? (m.kind as ChannelKind) : "note",
    priority: (CHANNEL_PRIORITIES as readonly string[]).includes(m.priority) ? (m.priority as ChannelPriority) : "",
    parentId: m.parentId,
    ref: !deleted && refType && m.refId ? { type: refType, id: m.refId, label: m.refLabel || m.refId } : null,
    createdAt: m.createdAt.toISOString(),
    editedAt: m.editedAt?.toISOString() ?? null,
    deletedAt: m.deletedAt?.toISOString() ?? null,
    resolvedAt: m.resolvedAt?.toISOString() ?? null,
    resolvedById: m.resolvedById,
    attachments: deleted ? [] : m.attachments,
    readBy: readBy.filter((id) => id !== m.authorId),
  };
}

async function readersFor(ids: string[]): Promise<Map<string, string[]>> {
  const map = new Map<string, string[]>();
  if (!ids.length) return map;
  const reads = await prisma.staffMessageRead.findMany({ where: { messageId: { in: ids } }, select: { messageId: true, adminId: true } });
  for (const r of reads) map.set(r.messageId, [...(map.get(r.messageId) ?? []), r.adminId]);
  return map;
}

export type ListOptions = {
  /** Load messages older than this message (paging up). */
  beforeId?: string;
  q?: string;
  kind?: ChannelKind;
  ref?: { type: string; id: string };
  take?: number;
};

/** A page of messages, oldest first, and whether older ones exist. */
export async function listChannelMessages(opts: ListOptions = {}): Promise<{ messages: ChannelMessage[]; hasOlder: boolean }> {
  const take = Math.min(Math.max(opts.take ?? 60, 1), 200);
  const and: Prisma.StaffMessageWhereInput[] = [];
  if (opts.kind) and.push({ kind: opts.kind });
  if (opts.ref) and.push({ refType: opts.ref.type, refId: opts.ref.id });
  const q = opts.q?.trim().slice(0, 120);
  if (q) and.push({ deletedAt: null, OR: [{ body: { contains: q, mode: "insensitive" } }, { refLabel: { contains: q, mode: "insensitive" } }] });
  if (opts.beforeId) {
    const pivot = await prisma.staffMessage.findUnique({ where: { id: opts.beforeId }, select: { createdAt: true } });
    if (pivot) and.push({ createdAt: { lt: pivot.createdAt } });
  }
  const rows = await prisma.staffMessage.findMany({
    where: and.length ? { AND: and } : undefined,
    orderBy: { createdAt: "desc" },
    take: take + 1,
    select: messageSelect,
  });
  const hasOlder = rows.length > take;
  const page = rows.slice(0, take).reverse();
  // Parents quoted by replies on this page, when they are older than the page.
  const missingParents = [...new Set(page.map((m) => m.parentId).filter((p): p is string => !!p && !page.some((m) => m.id === p)))];
  const parents = missingParents.length
    ? await prisma.staffMessage.findMany({ where: { id: { in: missingParents } }, select: messageSelect })
    : [];
  const readers = await readersFor([...page, ...parents].map((m) => m.id));
  return {
    messages: [...parents.map((m) => toDto(m, readers.get(m.id) ?? [])), ...page.map((m) => toDto(m, readers.get(m.id) ?? []))].sort((a, b) =>
      a.createdAt.localeCompare(b.createdAt)
    ),
    hasOlder,
  };
}

/** Messages created or changed after `after`, plus messages whose read receipts changed. */
export async function channelChangesSince(after: Date): Promise<ChannelMessage[]> {
  const [changed, newReads] = await Promise.all([
    prisma.staffMessage.findMany({
      where: {
        OR: [{ createdAt: { gt: after } }, { updatedAt: { gt: after } }],
      },
      orderBy: { createdAt: "asc" },
      take: 200,
      select: messageSelect,
    }),
    prisma.staffMessageRead.findMany({ where: { readAt: { gt: after } }, select: { messageId: true }, take: 500 }),
  ]);
  const extraIds = [...new Set(newReads.map((r) => r.messageId))].filter((id) => !changed.some((m) => m.id === id));
  const extra = extraIds.length ? await prisma.staffMessage.findMany({ where: { id: { in: extraIds } }, select: messageSelect }) : [];
  const all = [...changed, ...extra];
  const readers = await readersFor(all.map((m) => m.id));
  return all.map((m) => toDto(m, readers.get(m.id) ?? []));
}

export async function getChannelMessage(id: string): Promise<ChannelMessage | null> {
  const m = await prisma.staffMessage.findUnique({ where: { id }, select: messageSelect });
  if (!m) return null;
  const readers = await readersFor([id]);
  return toDto(m, readers.get(id) ?? []);
}

/** Unread for one admin: others' live messages, newer than their old watermark, with no receipt. */
export async function channelUnreadCount(adminId: string): Promise<number> {
  const mark = await prisma.staffChannelRead.findUnique({ where: { adminId }, select: { lastReadAt: true } });
  const floor = new Date(Math.max(mark?.lastReadAt.getTime() ?? 0, Date.now() - UNREAD_WINDOW_MS));
  const rows = await prisma.$queryRaw<{ n: bigint }[]>(Prisma.sql`
    SELECT count(*)::bigint AS n FROM "StaffMessage" m
    WHERE m."authorId" <> ${adminId}
      AND m."deletedAt" IS NULL
      AND m."createdAt" > ${floor}
      AND NOT EXISTS (SELECT 1 FROM "StaffMessageRead" r WHERE r."messageId" = m."id" AND r."adminId" = ${adminId})`);
  return Number(rows[0]?.n ?? 0);
}

/** Records that `adminId` has seen these messages; moves the watermark once nothing is left unread. */
export async function markChannelRead(adminId: string, ids: string[]): Promise<number> {
  const unique = [...new Set(ids)].slice(0, 200);
  if (unique.length) {
    const live = await prisma.staffMessage.findMany({
      where: { id: { in: unique }, authorId: { not: adminId } },
      select: { id: true },
    });
    if (live.length) {
      await prisma.staffMessageRead.createMany({
        data: live.map((m) => ({ messageId: m.id, adminId })),
        skipDuplicates: true,
      });
    }
  }
  const left = await channelUnreadCount(adminId);
  if (left === 0) {
    const now = new Date();
    await prisma.staffChannelRead.upsert({ where: { adminId }, create: { adminId, lastReadAt: now }, update: { lastReadAt: now } });
  }
  return left;
}

// ---------- typing (in memory: one web process) ----------

const g = globalThis as unknown as { __roChannelTyping?: Map<string, number> };
const typing = (g.__roChannelTyping ??= new Map<string, number>());

export function setTyping(adminId: string): void {
  typing.set(adminId, Date.now() + TYPING_MS);
}
export function clearTyping(adminId: string): void {
  typing.delete(adminId);
}
export function whoIsTyping(exceptId: string): string[] {
  const now = Date.now();
  const out: string[] = [];
  for (const [id, until] of typing) {
    if (until < now) typing.delete(id);
    else if (id !== exceptId) out.push(id);
  }
  return out;
}
