"use server";

import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { pushToAdmins } from "@/lib/push/web-push";
import { z } from "zod";
import { writeAdminAudit } from "@/lib/auth/admin-audit";
import { requireAdminSession } from "@/lib/auth/admin-session";
import { prisma } from "@/lib/db/prisma";
import {
  CHANNEL_KINDS,
  CHANNEL_PRIORITIES,
  CHANNEL_REF_TYPES,
  clearTyping,
  getChannelMessage,
  listChannelMessages,
  markChannelRead,
  type ChannelMessage,
} from "@/lib/staff/channel";
import { CHANNEL_MAX_FILES } from "@/lib/staff/channel-files";
import { getAdminRole } from "@/lib/staff/roles";

type Result = { ok: true; message: ChannelMessage } | { ok: false; error: "UNAUTHORIZED" | "INVALID" | "EMPTY" | "FORBIDDEN" | "NOT_FOUND" | "TOO_LATE" };

/** Older messages for the open channel ("load earlier"), with the same filters. */
export async function loadOlderChannelAction(input: {
  beforeId: string;
  q?: string;
  kind?: string;
  ref?: { type: string; id: string } | null;
}): Promise<{ ok: true; messages: ChannelMessage[]; hasOlder: boolean } | { ok: false }> {
  const s = await session();
  if (!s) return { ok: false };
  const kind = (CHANNEL_KINDS as readonly string[]).includes(input.kind ?? "") ? (input.kind as (typeof CHANNEL_KINDS)[number]) : undefined;
  const { messages, hasOlder } = await listChannelMessages({
    beforeId: String(input.beforeId ?? "").slice(0, 40),
    q: input.q?.slice(0, 120),
    kind,
    ref: input.ref ? { type: String(input.ref.type).slice(0, 20), id: String(input.ref.id).slice(0, 64) } : undefined,
    take: 60,
  });
  return { ok: true, messages, hasOlder };
}

/** Authors may edit their own text for this long; after that only a new message corrects it. */
const EDIT_WINDOW_MS = 24 * 3_600_000;

async function session() {
  try {
    return await requireAdminSession();
  } catch {
    return null;
  }
}

const sendSchema = z.object({
  body: z.string().max(4000),
  kind: z.enum(CHANNEL_KINDS),
  priority: z.enum(CHANNEL_PRIORITIES),
  parentId: z.string().max(40).nullable(),
  ref: z
    .object({ type: z.enum(CHANNEL_REF_TYPES), id: z.string().trim().min(1).max(64), label: z.string().trim().max(120) })
    .nullable(),
  attachmentIds: z.array(z.string().max(40)).max(CHANNEL_MAX_FILES),
});

export type SendInput = z.input<typeof sendSchema>;

/** Posts to the team channel: text and/or files, optionally a reply, a priority and a linked record. */
export async function sendChannelMessageAction(input: SendInput): Promise<Result> {
  const s = await session();
  if (!s) return { ok: false, error: "UNAUTHORIZED" };
  const parsed = sendSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "INVALID" };
  const d = parsed.data;
  const body = d.body.trim();
  if (!body && d.attachmentIds.length === 0) return { ok: false, error: "EMPTY" };

  // A reply must answer a live message; replies stay one level deep.
  let parentId: string | null = null;
  if (d.parentId) {
    const parent = await prisma.staffMessage.findUnique({ where: { id: d.parentId }, select: { id: true, parentId: true, deletedAt: true } });
    if (!parent || parent.deletedAt) return { ok: false, error: "INVALID" };
    parentId = parent.parentId ?? parent.id;
  }
  // Only this person's own unsent uploads can be attached.
  const files = d.attachmentIds.length
    ? await prisma.staffMessageAttachment.findMany({ where: { id: { in: d.attachmentIds }, uploaderId: s.sub, messageId: null }, select: { id: true } })
    : [];
  if (files.length !== new Set(d.attachmentIds).size) return { ok: false, error: "INVALID" };

  const created = await prisma.staffMessage.create({
    data: {
      authorId: s.sub,
      body,
      kind: d.kind,
      priority: d.kind === "issue" ? d.priority : "",
      parentId,
      refType: d.ref?.type ?? "",
      refId: d.ref?.id ?? "",
      refLabel: d.ref?.label ?? "",
    },
    select: { id: true },
  });
  if (files.length) {
    await prisma.staffMessageAttachment.updateMany({ where: { id: { in: files.map((f) => f.id) } }, data: { messageId: created.id } });
  }
  clearTyping(s.sub);
  // Writing means having read everything above.
  await markChannelRead(s.sub, []);
  if (d.kind === "issue" || d.priority) {
    await writeAdminAudit({
      adminId: s.sub,
      action: "staff.channel.issue",
      targetType: "staff_message",
      targetId: created.id,
      meta: { priority: d.priority, ref: d.ref ? `${d.ref.type}:${d.ref.id}` : "" },
    });
  }
  revalidatePath("/admin/channel");
  // Wake teammates’ devices after the reply is sent, so a slow push service never delays the sender.
  const prio = d.kind === "issue" ? d.priority : "";
  const urgency = prio === "urgent" || prio === "high" ? "high" : "normal";
  after(async () => {
    const team = await prisma.adminUser.findMany({
      where: { id: { not: s.sub }, disabledAt: null },
      select: { id: true },
    });
    await pushToAdmins(team.map((a) => a.id), urgency).catch(() => 0);
  });
  const message = await getChannelMessage(created.id);
  return message ? { ok: true, message } : { ok: false, error: "NOT_FOUND" };
}

/** The author corrects their own text within a day; the message shows "edited". */
export async function editChannelMessageAction(input: { id: string; body: string }): Promise<Result> {
  const s = await session();
  if (!s) return { ok: false, error: "UNAUTHORIZED" };
  const body = String(input.body ?? "").trim().slice(0, 4000);
  const row = await prisma.staffMessage.findUnique({
    where: { id: String(input.id ?? "") },
    select: { id: true, authorId: true, body: true, createdAt: true, deletedAt: true, attachments: { select: { id: true } } },
  });
  if (!row || row.deletedAt) return { ok: false, error: "NOT_FOUND" };
  if (row.authorId !== s.sub) return { ok: false, error: "FORBIDDEN" };
  if (Date.now() - row.createdAt.getTime() > EDIT_WINDOW_MS) return { ok: false, error: "TOO_LATE" };
  if (!body && row.attachments.length === 0) return { ok: false, error: "EMPTY" };
  if (body !== row.body) {
    await prisma.staffMessage.update({ where: { id: row.id }, data: { body, editedAt: new Date() } });
    await writeAdminAudit({
      adminId: s.sub,
      action: "staff.channel.edit",
      targetType: "staff_message",
      targetId: row.id,
      meta: { before: row.body.slice(0, 300) },
    });
  }
  revalidatePath("/admin/channel");
  const message = await getChannelMessage(row.id);
  return message ? { ok: true, message } : { ok: false, error: "NOT_FOUND" };
}

/**
 * Removes a message from the thread for everyone (its author, or support).
 * The row and its text stay in the database and the audit log.
 */
export async function deleteChannelMessageAction(input: { id: string }): Promise<Result> {
  const s = await session();
  if (!s) return { ok: false, error: "UNAUTHORIZED" };
  const row = await prisma.staffMessage.findUnique({
    where: { id: String(input.id ?? "") },
    select: { id: true, authorId: true, body: true, kind: true, createdAt: true, deletedAt: true },
  });
  if (!row || row.deletedAt) return { ok: false, error: "NOT_FOUND" };
  if (row.authorId !== s.sub && (await getAdminRole(s.sub)) !== "support") return { ok: false, error: "FORBIDDEN" };
  await prisma.staffMessage.update({ where: { id: row.id }, data: { deletedAt: new Date(), deletedById: s.sub } });
  await writeAdminAudit({
    adminId: s.sub,
    action: "staff.channel.delete",
    targetType: "staff_message",
    targetId: row.id,
    meta: { authorId: row.authorId, kind: row.kind, createdAt: row.createdAt.toISOString(), bodyPreview: row.body.slice(0, 120) },
  });
  revalidatePath("/admin/channel");
  const message = await getChannelMessage(row.id);
  return message ? { ok: true, message } : { ok: false, error: "NOT_FOUND" };
}

/** Marks an issue resolved (or reopens it), keeping who and when. */
export async function setChannelIssueResolvedAction(input: { id: string; resolved: boolean }): Promise<Result> {
  const s = await session();
  if (!s) return { ok: false, error: "UNAUTHORIZED" };
  const row = await prisma.staffMessage.findUnique({ where: { id: String(input.id ?? "") }, select: { id: true, kind: true, deletedAt: true } });
  if (!row || row.deletedAt) return { ok: false, error: "NOT_FOUND" };
  if (input.resolved && row.kind !== "issue") return { ok: false, error: "INVALID" };
  if (!input.resolved && row.kind !== "done") return { ok: false, error: "INVALID" };
  await prisma.staffMessage.update({
    where: { id: row.id },
    data: input.resolved
      ? { kind: "done", resolvedAt: new Date(), resolvedById: s.sub }
      : { kind: "issue", resolvedAt: null, resolvedById: null },
  });
  await writeAdminAudit({
    adminId: s.sub,
    action: input.resolved ? "staff.channel.resolve" : "staff.channel.reopen",
    targetType: "staff_message",
    targetId: row.id,
  });
  revalidatePath("/admin/channel");
  const message = await getChannelMessage(row.id);
  return message ? { ok: true, message } : { ok: false, error: "NOT_FOUND" };
}
