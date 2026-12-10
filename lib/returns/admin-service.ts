import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import { RETURN_OPEN_STATUSES } from "@/lib/returns/admin-labels";
import {
  parsePolicyPayload,
  planPublish,
  planRestorePrevious,
  payloadFromLive,
  type ReturnPolicyPayload,
} from "@/lib/returns/control-center";
import { copyFromConfig, loadReturnPolicyBundle } from "@/lib/returns/ensure";
import { DEFAULT_RETURN_COPY, windowBoundsFromDelivery } from "@/lib/returns/policy";
import {
  computeReturnSla,
  isTerminalReturnStatus,
  slaWarnRatioFromPercent,
} from "@/lib/returns/sla";
import {
  canMoveReturnStatus,
  maxRefundUsd,
  RETURN_REFUNDABLE_STATUSES,
} from "@/lib/returns/status-flow";
import { findReturnReplyTemplate } from "@/lib/returns/templates";
import {
  RETURN_REQUEST_STATUSES,
  type ReturnPolicyCopy,
  type ReturnRequestStatus,
} from "@/lib/returns/types";

export type ReturnListFilter = {
  status?: string;
  claimKind?: string;
  assignee?: string;
  overdue?: boolean;
};

export async function listReturnRequests(filter?: ReturnListFilter) {
  const where: Prisma.ReturnRequestWhereInput = {};
  if (filter?.status) where.status = filter.status;
  if (filter?.claimKind) where.claimKind = filter.claimKind;
  if (filter?.assignee === "unassigned") {
    where.OR = [{ assigneeAdminId: null }, { assigneeAdminId: "" }];
  } else if (filter?.assignee) {
    where.assigneeAdminId = filter.assignee;
  }
  // Overdue is computed from SLA; only open statuses can be overdue.
  if (filter?.overdue) {
    where.status = { in: [...RETURN_OPEN_STATUSES] };
  }

  const rows = await prisma.returnRequest.findMany({
    where,
    include: {
      product: { select: { id: true, slug: true, nameAr: true, nameEn: true } },
      retailRequest: { select: { id: true, reference: true } },
    },
    orderBy: { createdAt: "desc" },
    take: 200,
  });

  if (!filter?.overdue) return rows;

  const config = await prisma.returnPolicyConfig.findUnique({
    where: { id: "default" },
    select: { responseSlaDays: true, slaWarnPercent: true },
  });
  const responseSlaDays =
    config?.responseSlaDays || DEFAULT_RETURN_COPY.responseSlaDays;
  const warnRatio = slaWarnRatioFromPercent(config?.slaWarnPercent);
  const now = new Date();
  return rows.filter((r) => {
    const sla = computeReturnSla({
      createdAt: r.createdAt,
      responseSlaDays,
      status: r.status,
      now,
      warnRatio,
    });
    return sla.state === "overdue";
  });
}

/** Nav badge: overdue first, then needs-reply (AWAITING_INFO), else open attention. */
export async function getReturnsNavBadge(): Promise<{
  count: number;
  kind: "overdue" | "needs_reply" | "open";
}> {
  const config = await prisma.returnPolicyConfig.findUnique({
    where: { id: "default" },
    select: { responseSlaDays: true, slaWarnPercent: true },
  });
  const responseSlaDays =
    config?.responseSlaDays || DEFAULT_RETURN_COPY.responseSlaDays;
  const warnRatio = slaWarnRatioFromPercent(config?.slaWarnPercent);
  const openRows = await prisma.returnRequest.findMany({
    where: { status: { in: [...RETURN_OPEN_STATUSES] } },
    select: { status: true, createdAt: true },
    take: 500,
  });
  const now = new Date();
  let overdueCount = 0;
  let needsReply = 0;
  let attention = 0;
  for (const r of openRows) {
    const sla = computeReturnSla({
      createdAt: r.createdAt,
      responseSlaDays,
      status: r.status,
      now,
      warnRatio,
    });
    if (sla.state === "overdue") overdueCount += 1;
    if (r.status === "AWAITING_INFO") needsReply += 1;
    if (
      r.status === "PENDING" ||
      r.status === "AWAITING_INFO" ||
      r.status === "UNDER_REVIEW" ||
      r.status === "AWAITING_ITEM" ||
      r.status === "REPLACEMENT_PENDING"
    ) {
      attention += 1;
    }
  }
  if (overdueCount > 0) return { count: overdueCount, kind: "overdue" };
  if (needsReply > 0) return { count: needsReply, kind: "needs_reply" };
  return { count: attention, kind: "open" };
}

export async function countReturnRequestsByStatus(): Promise<
  Record<string, number>
> {
  const rows = await prisma.returnRequest.groupBy({
    by: ["status"],
    _count: { _all: true },
  });
  const out: Record<string, number> = {};
  for (const row of rows) {
    out[row.status] = row._count._all;
  }
  return out;
}

export type ReturnsOverviewKpis = {
  openCount: number;
  overdueCount: number;
  avgResolutionDays: number | null;
  refundedThisMonthUsd: number;
  responseSlaDays: number;
};

export async function getReturnsOverviewKpis(): Promise<ReturnsOverviewKpis> {
  const config = await prisma.returnPolicyConfig.findUnique({
    where: { id: "default" },
    select: { responseSlaDays: true, slaWarnPercent: true },
  });
  const responseSlaDays =
    config?.responseSlaDays || DEFAULT_RETURN_COPY.responseSlaDays;
  const warnRatio = slaWarnRatioFromPercent(config?.slaWarnPercent);

  const openRows = await prisma.returnRequest.findMany({
    where: { status: { in: [...RETURN_OPEN_STATUSES] } },
    select: { id: true, createdAt: true, status: true },
    take: 500,
  });
  const now = new Date();
  let overdueCount = 0;
  for (const r of openRows) {
    const sla = computeReturnSla({
      createdAt: r.createdAt,
      responseSlaDays,
      status: r.status,
      now,
      warnRatio,
    });
    if (sla.state === "overdue") overdueCount += 1;
  }

  const closed = await prisma.returnRequest.findMany({
    where: {
      status: { in: ["COMPLETED", "REFUNDED", "REJECTED", "CANCELLED"] },
    },
    select: { createdAt: true, updatedAt: true },
    orderBy: { updatedAt: "desc" },
    take: 100,
  });
  let avgResolutionDays: number | null = null;
  if (closed.length) {
    const sum = closed.reduce(
      (acc, r) => acc + (r.updatedAt.getTime() - r.createdAt.getTime()),
      0
    );
    avgResolutionDays =
      Math.round((sum / closed.length / (24 * 60 * 60 * 1000)) * 10) / 10;
  }

  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const refunds = await prisma.returnRequest.findMany({
    where: {
      refundedAt: { gte: monthStart },
      refundAmount: { not: null },
    },
    select: { refundAmount: true },
    take: 500,
  });
  const refundedThisMonthUsd = refunds.reduce(
    (acc, r) => acc + (r.refundAmount != null ? Number(r.refundAmount) : 0),
    0
  );

  return {
    openCount: openRows.length,
    overdueCount,
    avgResolutionDays,
    refundedThisMonthUsd: Math.round(refundedThisMonthUsd * 100) / 100,
    responseSlaDays,
  };
}

export type ClaimKindChartSlice = { key: string; count: number };
export type TimelineChartPoint = {
  day: string;
  requests: number;
  refunded: number;
};

export async function getReturnsChartData(days = 30): Promise<{
  byClaimKind: ClaimKindChartSlice[];
  timeline: TimelineChartPoint[];
}> {
  const since = new Date();
  since.setDate(since.getDate() - days);
  since.setHours(0, 0, 0, 0);

  const [claimGroups, recent] = await Promise.all([
    prisma.returnRequest.groupBy({
      by: ["claimKind"],
      _count: { _all: true },
    }),
    prisma.returnRequest.findMany({
      where: { createdAt: { gte: since } },
      select: { createdAt: true, refundedAt: true, refundAmount: true },
      take: 1000,
    }),
  ]);

  const byClaimKind = claimGroups.map((g) => ({
    key: g.claimKind,
    count: g._count._all,
  }));

  const timelineMap = new Map<string, TimelineChartPoint>();
  for (let i = 0; i < days; i++) {
    const d = new Date(since);
    d.setDate(since.getDate() + i);
    const key = d.toISOString().slice(0, 10);
    timelineMap.set(key, { day: key, requests: 0, refunded: 0 });
  }
  for (const r of recent) {
    const key = r.createdAt.toISOString().slice(0, 10);
    const row = timelineMap.get(key);
    if (row) row.requests += 1;
  }
  const refunds = await prisma.returnRequest.findMany({
    where: { refundedAt: { gte: since }, refundAmount: { not: null } },
    select: { refundedAt: true, refundAmount: true },
    take: 1000,
  });
  for (const r of refunds) {
    if (!r.refundedAt) continue;
    const key = r.refundedAt.toISOString().slice(0, 10);
    const row = timelineMap.get(key);
    if (row) row.refunded += Number(r.refundAmount) || 0;
  }

  return {
    byClaimKind,
    timeline: [...timelineMap.values()],
  };
}

export async function listAdminAssignees(): Promise<
  { id: string; name: string; email: string; role: string }[]
> {
  return prisma.adminUser.findMany({
    select: { id: true, name: true, email: true, role: true },
    orderBy: { name: "asc" },
    take: 100,
  });
}

export async function getReturnRequest(id: string) {
  return prisma.returnRequest.findUnique({
    where: { id },
    include: {
      product: {
        select: {
          id: true,
          slug: true,
          nameAr: true,
          nameEn: true,
          retailPrice: true,
        },
      },
      retailRequest: {
        select: {
          id: true,
          reference: true,
          customerPhone: true,
          shippingCostAmount: true,
          shippingCostCurrency: true,
        },
      },
      events: { orderBy: { createdAt: "desc" }, take: 50 },
    },
  });
}

async function appendEvent(input: {
  requestId: string;
  kind:
    | "STATUS"
    | "DELIVERY_OVERRIDE"
    | "REFUND"
    | "NOTE"
    | "TEMPLATE"
    | "ASSIGN"
    | "TRACK_LINK_COPY"
    | "TRACK_WA_OPEN";
  note: string;
  actorAdminId?: string | null;
  actorLabel?: string;
  payload?: Prisma.InputJsonValue;
}) {
  await prisma.returnRequestEvent.create({
    data: {
      requestId: input.requestId,
      kind: input.kind,
      note: input.note,
      actorAdminId: input.actorAdminId || null,
      actorLabel: input.actorLabel || "",
      payload: input.payload,
    },
  });
}

/** Audit-only: admin copied the customer track link (no WhatsApp send). */
export async function auditReturnTrackLinkCopy(input: {
  id: string;
  actorAdminId?: string;
  actorLabel?: string;
}): Promise<{ ok: true } | { ok: false; error: "NOT_FOUND" }> {
  const row = await prisma.returnRequest.findUnique({
    where: { id: input.id },
    select: { id: true, reference: true },
  });
  if (!row) return { ok: false, error: "NOT_FOUND" };
  await appendEvent({
    requestId: row.id,
    kind: "TRACK_LINK_COPY",
    note: "Copied customer track link",
    actorAdminId: input.actorAdminId,
    actorLabel: input.actorLabel,
    payload: { reference: row.reference },
  });
  return { ok: true };
}

/** Audit-only: admin opened wa.me with prefilled track link (manual; not server send). */
export async function auditReturnTrackWaOpen(input: {
  id: string;
  actorAdminId?: string;
  actorLabel?: string;
}): Promise<{ ok: true } | { ok: false; error: "NOT_FOUND" }> {
  const row = await prisma.returnRequest.findUnique({
    where: { id: input.id },
    select: { id: true, reference: true },
  });
  if (!row) return { ok: false, error: "NOT_FOUND" };
  await appendEvent({
    requestId: row.id,
    kind: "TRACK_WA_OPEN",
    note: "Opened WhatsApp with track link (manual)",
    actorAdminId: input.actorAdminId,
    actorLabel: input.actorLabel,
    payload: { reference: row.reference, channel: "wa.me" },
  });
  return { ok: true };
}

export async function updateReturnRequestStatus(input: {
  id: string;
  status: string;
  adminNote?: string;
  actorAdminId?: string;
  actorLabel?: string;
}): Promise<
  | { ok: true; before: { status: string }; after: { status: string }; reference: string }
  | { ok: false; error: "NOT_FOUND" | "INVALID_STATUS" | "INVALID_TRANSITION" }
> {
  if (!RETURN_REQUEST_STATUSES.includes(input.status as ReturnRequestStatus)) {
    return { ok: false, error: "INVALID_STATUS" };
  }
  try {
    const before = await prisma.returnRequest.findUnique({
      where: { id: input.id },
      select: { status: true, reference: true },
    });
    if (!before) return { ok: false, error: "NOT_FOUND" };
    if (before.status === input.status) {
      // Same status: only the internal note changes — no status event.
      if (input.adminNote != null) {
        await prisma.returnRequest.update({
          where: { id: input.id },
          data: { adminNote: input.adminNote },
        });
      }
      return {
        ok: true,
        before: { status: before.status },
        after: { status: before.status },
        reference: before.reference,
      };
    }
    if (!canMoveReturnStatus(before.status, input.status)) {
      return { ok: false, error: "INVALID_TRANSITION" };
    }
    const after = { status: input.status };
    await prisma.returnRequest.update({
      where: { id: input.id },
      data: {
        status: input.status,
        ...(input.adminNote != null ? { adminNote: input.adminNote } : {}),
      },
    });
    await appendEvent({
      requestId: input.id,
      kind: "STATUS",
      note: `status ${before.status} → ${input.status}`,
      actorAdminId: input.actorAdminId,
      actorLabel: input.actorLabel,
      payload: {
        from: before.status,
        to: input.status,
        before: { status: before.status },
        after,
      },
    });
    return {
      ok: true,
      before: { status: before.status },
      after,
      reference: before.reference,
    };
  } catch {
    return { ok: false, error: "NOT_FOUND" };
  }
}

export async function overrideReturnDelivery(input: {
  id: string;
  deliveredAt: Date;
  reason: string;
  actorAdminId?: string;
  actorLabel?: string;
}): Promise<
  { ok: true } | { ok: false; error: "NOT_FOUND" | "INVALID" | "NO_WINDOW" }
> {
  const reason = input.reason.trim();
  if (!reason || reason.length < 3) return { ok: false, error: "INVALID" };
  if (Number.isNaN(input.deliveredAt.getTime())) return { ok: false, error: "INVALID" };

  const row = await prisma.returnRequest.findUnique({ where: { id: input.id } });
  if (!row) return { ok: false, error: "NOT_FOUND" };

  const windowDays = row.windowDays;
  const bounds =
    windowDays > 0
      ? windowBoundsFromDelivery(input.deliveredAt, windowDays)
      : { startsAt: input.deliveredAt, endsAt: null as Date | null };

  await prisma.returnRequest.update({
    where: { id: input.id },
    data: {
      deliveryStatus: "DELIVERED",
      windowStartsAt: bounds.startsAt,
      windowEndsAt: bounds.endsAt,
    },
  });
  await appendEvent({
    requestId: input.id,
    kind: "DELIVERY_OVERRIDE",
    note: reason,
    actorAdminId: input.actorAdminId,
    actorLabel: input.actorLabel,
    payload: {
      deliveredAt: input.deliveredAt.toISOString(),
      windowStartsAt: bounds.startsAt.toISOString(),
      windowEndsAt: bounds.endsAt?.toISOString() ?? null,
      windowDays,
    },
  });
  return { ok: true };
}

export async function recordReturnRefund(input: {
  id: string;
  amount: number;
  refundedAt: Date;
  note?: string;
  actorAdminId?: string;
  actorLabel?: string;
}): Promise<
  | {
      ok: true;
      before: { refundAmount: number | null; refundedAt: string | null };
      after: { refundAmount: number; refundedAt: string };
      reference: string;
      claimKind: string;
      status: string;
    }
  | {
      ok: false;
      error: "NOT_FOUND" | "INVALID" | "OVER_PAID" | "NOT_REFUNDABLE";
      maxUsd?: number;
    }
> {
  if (!Number.isFinite(input.amount) || input.amount <= 0) {
    return { ok: false, error: "INVALID" };
  }
  if (Number.isNaN(input.refundedAt.getTime())) return { ok: false, error: "INVALID" };

  try {
    const beforeRow = await prisma.returnRequest.findUnique({
      where: { id: input.id },
      select: {
        reference: true,
        claimKind: true,
        status: true,
        refundAmount: true,
        refundedAt: true,
        paidUsd: true,
        retailRequest: {
          select: { shippingCostAmount: true, shippingCostCurrency: true },
        },
      },
    });
    if (!beforeRow) return { ok: false, error: "NOT_FOUND" };
    if (!RETURN_REFUNDABLE_STATUSES.includes(beforeRow.status as ReturnRequestStatus)) {
      return { ok: false, error: "NOT_REFUNDABLE" };
    }
    const shipping = beforeRow.retailRequest;
    const cap = maxRefundUsd({
      paidUsd: Number(beforeRow.paidUsd),
      claimKind: beforeRow.claimKind,
      outboundShippingUsd:
        shipping?.shippingCostAmount != null &&
        (shipping.shippingCostCurrency || "USD").toUpperCase() === "USD"
          ? Number(shipping.shippingCostAmount)
          : null,
    });
    if (input.amount > cap + 0.004) {
      return { ok: false, error: "OVER_PAID", maxUsd: cap };
    }
    const moveToRefunded = beforeRow.status !== "REFUNDED";
    const before = {
      refundAmount:
        beforeRow.refundAmount != null ? Number(beforeRow.refundAmount) : null,
      refundedAt: beforeRow.refundedAt?.toISOString() ?? null,
    };
    const after = {
      refundAmount: input.amount,
      refundedAt: input.refundedAt.toISOString(),
    };
    await prisma.returnRequest.update({
      where: { id: input.id },
      data: {
        refundAmount: input.amount,
        refundedAt: input.refundedAt,
        refundedByAdminId: input.actorAdminId || null,
        refundedByName: input.actorLabel || "",
        refundNote: (input.note || "").trim(),
        ...(moveToRefunded ? { status: "REFUNDED" } : {}),
      },
    });
    if (moveToRefunded) {
      await appendEvent({
        requestId: input.id,
        kind: "STATUS",
        note: `status ${beforeRow.status} → REFUNDED`,
        actorAdminId: input.actorAdminId,
        actorLabel: input.actorLabel,
        payload: {
          from: beforeRow.status,
          to: "REFUNDED",
          before: { status: beforeRow.status },
          after: { status: "REFUNDED" },
          via: "refund_recorded",
        },
      });
    }
    await appendEvent({
      requestId: input.id,
      kind: "REFUND",
      note: input.note?.trim() || `refund ${input.amount}`,
      actorAdminId: input.actorAdminId,
      actorLabel: input.actorLabel,
      payload: {
        amount: input.amount,
        refundedAt: input.refundedAt.toISOString(),
        before,
        after,
      },
    });
    return {
      ok: true,
      before,
      after,
      reference: beforeRow.reference,
      claimKind: beforeRow.claimKind,
      status: beforeRow.status,
    };
  } catch {
    return { ok: false, error: "NOT_FOUND" };
  }
}

export async function assignReturnRequest(input: {
  id: string;
  assigneeAdminId: string | null;
  assigneeName: string;
  actorAdminId?: string;
  actorLabel?: string;
}): Promise<
  | {
      ok: true;
      before: { assigneeAdminId: string | null; assigneeName: string };
      after: { assigneeAdminId: string | null; assigneeName: string };
    }
  | { ok: false; error: "NOT_FOUND" }
> {
  try {
    const beforeRow = await prisma.returnRequest.findUnique({
      where: { id: input.id },
      select: { assigneeAdminId: true, assigneeName: true },
    });
    if (!beforeRow) return { ok: false, error: "NOT_FOUND" };
    const before = {
      assigneeAdminId: beforeRow.assigneeAdminId,
      assigneeName: beforeRow.assigneeName || "",
    };
    const after = {
      assigneeAdminId: input.assigneeAdminId,
      assigneeName: input.assigneeName || "",
    };
    await prisma.returnRequest.update({
      where: { id: input.id },
      data: {
        assigneeAdminId: input.assigneeAdminId,
        assigneeName: input.assigneeName || "",
      },
    });
    await appendEvent({
      requestId: input.id,
      kind: "ASSIGN",
      note: input.assigneeAdminId
        ? `assigned → ${input.assigneeName || input.assigneeAdminId}`
        : "unassigned",
      actorAdminId: input.actorAdminId,
      actorLabel: input.actorLabel,
      payload: { before, after },
    });
    return { ok: true, before, after };
  } catch {
    return { ok: false, error: "NOT_FOUND" };
  }
}

export async function bulkUpdateReturnRequests(input: {
  ids: string[];
  status?: string;
  assigneeAdminId?: string | null;
  assigneeName?: string;
  actorAdminId?: string;
  actorLabel?: string;
}): Promise<{ ok: true; updated: number } | { ok: false; error: string }> {
  const ids = [...new Set(input.ids.filter(Boolean))].slice(0, 50);
  if (!ids.length) return { ok: false, error: "INVALID" };
  if (
    input.status &&
    !RETURN_REQUEST_STATUSES.includes(input.status as ReturnRequestStatus)
  ) {
    return { ok: false, error: "INVALID_STATUS" };
  }

  let updated = 0;
  for (const id of ids) {
    if (input.status) {
      const res = await updateReturnRequestStatus({
        id,
        status: input.status,
        actorAdminId: input.actorAdminId,
        actorLabel: input.actorLabel,
      });
      if (res.ok) updated += 1;
    }
    if (input.assigneeAdminId !== undefined) {
      const res = await assignReturnRequest({
        id,
        assigneeAdminId: input.assigneeAdminId,
        assigneeName: input.assigneeName || "",
        actorAdminId: input.actorAdminId,
        actorLabel: input.actorLabel,
      });
      if (res.ok && !input.status) updated += 1;
    }
  }
  return { ok: true, updated };
}

export async function postReturnTemplateReply(input: {
  id: string;
  templateId: string;
  locale: "ar" | "en";
  actorAdminId?: string;
  actorLabel?: string;
}): Promise<{ ok: true; body: string } | { ok: false; error: "NOT_FOUND" | "INVALID" }> {
  let tpl = findReturnReplyTemplate(input.templateId);
  try {
    const dbTpl = await prisma.returnReplyTemplate.findFirst({
      where: {
        OR: [{ id: input.templateId }, { key: input.templateId }],
        active: true,
      },
    });
    if (dbTpl) {
      tpl = {
        id: dbTpl.id,
        key: dbTpl.key,
        labelAr: dbTpl.labelAr,
        labelEn: dbTpl.labelEn,
        bodyAr: dbTpl.bodyAr,
        bodyEn: dbTpl.bodyEn,
      };
    }
  } catch {
    /* pre-migration fallback */
  }
  if (!tpl) return { ok: false, error: "INVALID" };
  const row = await prisma.returnRequest.findUnique({
    where: { id: input.id },
    select: { id: true },
  });
  if (!row) return { ok: false, error: "NOT_FOUND" };
  const body = input.locale === "en" ? tpl.bodyEn : tpl.bodyAr;
  await appendEvent({
    requestId: input.id,
    kind: "TEMPLATE",
    note: body,
    actorAdminId: input.actorAdminId,
    actorLabel: input.actorLabel,
    payload: { templateId: tpl.id, locale: input.locale },
  });
  return { ok: true, body };
}

export type ReturnsCsvRow = {
  reference: string;
  status: string;
  claimKind: string;
  customerName: string;
  customerPhone: string;
  priceUsd: number;
  paidUsd?: number;
  orderReference?: string;
  windowDays?: number;
  deliveryStatus?: string;
  refundAmount?: number | null;
  refundedAt?: string | null;
  assigneeName: string;
  createdAt: string;
  updatedAt?: string;
  productName: string;
};

/** Deepened Phase D CSV — optional customer columns for privacy. */
export function buildReturnsCsv(
  rows: ReturnsCsvRow[],
  opts?: { hideCustomer?: boolean }
): string {
  const header = [
    "reference",
    "status",
    "claimKind",
    "product",
    "orderReference",
    "priceUsd",
    "paidUsd",
    "windowDays",
    "deliveryStatus",
    "refundAmount",
    "refundedAt",
    "assignee",
    "createdAt",
    "updatedAt",
    ...(opts?.hideCustomer ? [] : ["customerName", "customerPhone"]),
  ];
  const escape = (v: string | number | null | undefined) => {
    const s = v == null ? "" : String(v);
    if (/[",\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
    return s;
  };
  const lines = [header.join(",")];
  for (const r of rows) {
    const cols = [
      r.reference,
      r.status,
      r.claimKind,
      r.productName,
      r.orderReference ?? "",
      r.priceUsd,
      r.paidUsd ?? r.priceUsd,
      r.windowDays ?? "",
      r.deliveryStatus ?? "",
      r.refundAmount ?? "",
      r.refundedAt ?? "",
      r.assigneeName || "",
      r.createdAt,
      r.updatedAt ?? "",
      ...(opts?.hideCustomer ? [] : [r.customerName, r.customerPhone]),
    ];
    lines.push(cols.map(escape).join(","));
  }
  return lines.join("\n");
}

export function sortBySlaDue<
  T extends { createdAt: string | Date; status: string },
>(rows: T[], responseSlaDays: number, now = new Date()): T[] {
  return [...rows].sort((a, b) => {
    const sa = computeReturnSla({
      createdAt: a.createdAt,
      responseSlaDays,
      status: a.status,
      now,
    });
    const sb = computeReturnSla({
      createdAt: b.createdAt,
      responseSlaDays,
      status: b.status,
      now,
    });
    if (isTerminalReturnStatus(a.status) !== isTerminalReturnStatus(b.status)) {
      return isTerminalReturnStatus(a.status) ? 1 : -1;
    }
    return sa.remainingMs - sb.remainingMs;
  });
}

export async function updateReturnPolicyConfig(input: {
  enabled: boolean;
  copy: ReturnPolicyCopy;
  ops?: Partial<ReturnPolicyPayload>;
}): Promise<void> {
  const { returnShippingPayer, responseSlaDays, ...texts } = input.copy;
  const ops = input.ops ?? {};
  await prisma.returnPolicyConfig.upsert({
    where: { id: "default" },
    create: {
      id: "default",
      enabled: input.enabled,
      returnShippingPayer,
      responseSlaDays,
      ...texts,
      showOnPdp: ops.showOnPdp ?? true,
      photosEnabled: ops.photosEnabled ?? true,
      maxPhotos: ops.maxPhotos ?? 4,
      inspectSlaDays: ops.inspectSlaDays ?? 3,
      refundSlaDays: ops.refundSlaDays ?? 14,
      slaWarnPercent: ops.slaWarnPercent ?? 80,
      alertBadgeEnabled: ops.alertBadgeEnabled ?? true,
      alertEmailEnabled: ops.alertEmailEnabled ?? false,
    },
    update: {
      enabled: input.enabled,
      returnShippingPayer,
      responseSlaDays,
      ...texts,
      ...(ops.showOnPdp != null ? { showOnPdp: ops.showOnPdp } : {}),
      ...(ops.photosEnabled != null ? { photosEnabled: ops.photosEnabled } : {}),
      ...(ops.maxPhotos != null ? { maxPhotos: ops.maxPhotos } : {}),
      ...(ops.inspectSlaDays != null ? { inspectSlaDays: ops.inspectSlaDays } : {}),
      ...(ops.refundSlaDays != null ? { refundSlaDays: ops.refundSlaDays } : {}),
      ...(ops.slaWarnPercent != null ? { slaWarnPercent: ops.slaWarnPercent } : {}),
      ...(ops.alertBadgeEnabled != null
        ? { alertBadgeEnabled: ops.alertBadgeEnabled }
        : {}),
      ...(ops.alertEmailEnabled != null
        ? { alertEmailEnabled: ops.alertEmailEnabled }
        : {}),
    },
  });
}

export async function replaceReturnPolicyTiers(
  tiers: {
    id?: string;
    minUsd: number;
    maxUsd: number | null;
    windowDays: number;
    sortOrder: number;
    active: boolean;
    labelAr: string;
    labelEn: string;
  }[]
): Promise<void> {
  await prisma.$transaction(async (tx) => {
    await tx.returnPolicyTier.deleteMany({});
    if (tiers.length) {
      for (const [i, t] of tiers.entries()) {
        await tx.returnPolicyTier.create({
          data: {
            ...(t.id?.trim() ? { id: t.id.trim() } : {}),
            minUsd: t.minUsd,
            maxUsd: t.maxUsd,
            windowDays: t.windowDays,
            sortOrder: t.sortOrder ?? (i + 1) * 10,
            active: t.active,
            labelAr: t.labelAr || "",
            labelEn: t.labelEn || "",
          },
        });
      }
    }
  });
}

async function applyPayloadToLive(payload: ReturnPolicyPayload): Promise<void> {
  await updateReturnPolicyConfig({
    enabled: payload.enabled,
    copy: payload.copy,
    ops: payload,
  });
  await replaceReturnPolicyTiers(payload.tiers);
  await prisma.returnPolicyConfig.update({
    where: { id: "default" },
    data: {
      publishedAt: new Date(),
      draftPayload: payload as unknown as Prisma.InputJsonValue,
      draftUpdatedAt: new Date(),
    },
  });
}

/** Save draft only — storefront unchanged. */
export async function saveReturnPolicyDraft(
  payload: ReturnPolicyPayload
): Promise<void> {
  await prisma.returnPolicyConfig.upsert({
    where: { id: "default" },
    create: {
      id: "default",
      enabled: false,
      ...DEFAULT_RETURN_COPY,
      draftPayload: payload as unknown as Prisma.InputJsonValue,
      draftUpdatedAt: new Date(),
    },
    update: {
      draftPayload: payload as unknown as Prisma.InputJsonValue,
      draftUpdatedAt: new Date(),
    },
  });
}

export type PolicyPublishResult =
  | {
      ok: true;
      before: ReturnPolicyPayload;
      after: ReturnPolicyPayload;
    }
  | { ok: false; error: "NO_DRAFT" };

/** Publish draft → live; current live becomes previous. */
export async function publishReturnPolicyDraft(): Promise<PolicyPublishResult> {
  const bundle = await loadReturnPolicyBundle();
  const live = payloadFromLive({
    enabled: bundle.enabled,
    ops: bundle.ops,
    copy: bundle.copy,
    tiers: bundle.tiers,
  });
  const config = await prisma.returnPolicyConfig.findUnique({
    where: { id: "default" },
  });
  const draft = parsePolicyPayload(config?.draftPayload ?? null);
  const plan = planPublish({ live, draft });
  if ("error" in plan) return { ok: false, error: plan.error };

  await prisma.returnPolicyConfig.update({
    where: { id: "default" },
    data: {
      previousPayload: plan.nextPrevious as unknown as Prisma.InputJsonValue,
    },
  });
  await applyPayloadToLive(plan.nextLive);
  return { ok: true, before: live, after: plan.nextLive };
}

export type PolicyRestoreResult =
  | {
      ok: true;
      before: ReturnPolicyPayload;
      after: ReturnPolicyPayload;
    }
  | { ok: false; error: "NO_PREVIOUS" };

/** Restore previous published snapshot into live; park current as draft. */
export async function restoreReturnPolicyPrevious(): Promise<PolicyRestoreResult> {
  const bundle = await loadReturnPolicyBundle();
  const live = payloadFromLive({
    enabled: bundle.enabled,
    ops: bundle.ops,
    copy: bundle.copy,
    tiers: bundle.tiers,
  });
  const config = await prisma.returnPolicyConfig.findUnique({
    where: { id: "default" },
  });
  const previous = parsePolicyPayload(config?.previousPayload ?? null);
  const plan = planRestorePrevious({ live, previous });
  if ("error" in plan) return { ok: false, error: plan.error };

  await prisma.returnPolicyConfig.update({
    where: { id: "default" },
    data: {
      draftPayload: plan.nextDraft as unknown as Prisma.InputJsonValue,
      draftUpdatedAt: new Date(),
      previousPayload: plan.nextPrevious as unknown as Prisma.InputJsonValue,
    },
  });
  await applyPayloadToLive(plan.nextLive);
  return { ok: true, before: live, after: plan.nextLive };
}

export async function upsertReturnReplyTemplate(input: {
  id?: string;
  key?: string;
  labelAr: string;
  labelEn: string;
  bodyAr: string;
  bodyEn: string;
  sortOrder?: number;
  active?: boolean;
}): Promise<{ ok: true; id: string } | { ok: false; error: string }> {
  const labelAr = input.labelAr.trim();
  const labelEn = input.labelEn.trim();
  const bodyAr = input.bodyAr.trim();
  const bodyEn = input.bodyEn.trim();
  if (!labelAr || !bodyAr) return { ok: false, error: "INVALID" };

  if (input.id) {
    const existing = await prisma.returnReplyTemplate.findUnique({
      where: { id: input.id },
    });
    if (!existing) return { ok: false, error: "NOT_FOUND" };
    await prisma.returnReplyTemplate.update({
      where: { id: input.id },
      data: {
        labelAr,
        labelEn,
        bodyAr,
        bodyEn,
        ...(input.sortOrder != null ? { sortOrder: input.sortOrder } : {}),
        ...(input.active != null ? { active: input.active } : {}),
      },
    });
    return { ok: true, id: input.id };
  }

  const key =
    (input.key || "").trim() ||
    `custom_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
  const created = await prisma.returnReplyTemplate.create({
    data: {
      key,
      labelAr,
      labelEn,
      bodyAr,
      bodyEn,
      sortOrder: input.sortOrder ?? 100,
      active: input.active !== false,
      system: false,
    },
  });
  return { ok: true, id: created.id };
}

export async function updateProductReturnException(input: {
  productId: string;
  returnsExcluded: boolean;
  returnCustomWindowDays: number | null;
}): Promise<
  | {
      ok: true;
      before: { returnsExcluded: boolean; returnCustomWindowDays: number | null };
      after: { returnsExcluded: boolean; returnCustomWindowDays: number | null };
    }
  | { ok: false; error: "NOT_FOUND" | "INVALID" }
> {
  if (
    input.returnCustomWindowDays != null &&
    (!Number.isFinite(input.returnCustomWindowDays) ||
      input.returnCustomWindowDays < 0 ||
      input.returnCustomWindowDays > 365)
  ) {
    return { ok: false, error: "INVALID" };
  }
  try {
    const existing = await prisma.product.findUnique({
      where: { id: input.productId },
      select: { returnsExcluded: true, returnCustomWindowDays: true },
    });
    if (!existing) return { ok: false, error: "NOT_FOUND" };
    const before = {
      returnsExcluded: Boolean(existing.returnsExcluded),
      returnCustomWindowDays: existing.returnCustomWindowDays,
    };
    const after = {
      returnsExcluded: input.returnsExcluded,
      returnCustomWindowDays: input.returnsExcluded
        ? null
        : input.returnCustomWindowDays,
    };
    await prisma.product.update({
      where: { id: input.productId },
      data: {
        returnsExcluded: after.returnsExcluded,
        returnCustomWindowDays: after.returnCustomWindowDays,
      },
    });
    return { ok: true, before, after };
  } catch {
    return { ok: false, error: "NOT_FOUND" };
  }
}

export async function listProductsForReturnExceptions(take = 80) {
  return prisma.product.findMany({
    where: { status: { in: ["published", "draft"] } },
    select: {
      id: true,
      slug: true,
      nameAr: true,
      nameEn: true,
      retailPrice: true,
      currency: true,
      status: true,
      returnsExcluded: true,
      returnCustomWindowDays: true,
    },
    orderBy: [{ returnsExcluded: "desc" }, { updatedAt: "desc" }],
    take,
  });
}

export function emptyReturnCopy(): ReturnPolicyCopy {
  return { ...DEFAULT_RETURN_COPY };
}

/** @internal test helper — rebuild live payload from a raw config row shape */
export function livePayloadFromConfigRow(
  config: Record<string, unknown>,
  tiers: Parameters<typeof payloadFromLive>[0]["tiers"]
): ReturnPolicyPayload {
  return payloadFromLive({
    enabled: Boolean(config.enabled),
    ops: {
      showOnPdp: Boolean(config.showOnPdp ?? true),
      photosEnabled: Boolean(config.photosEnabled ?? true),
      maxPhotos: Number(config.maxPhotos) || 4,
      inspectSlaDays: Number(config.inspectSlaDays) || 3,
      refundSlaDays: Number(config.refundSlaDays) || 14,
      slaWarnPercent: Number(config.slaWarnPercent) || 80,
      alertBadgeEnabled: Boolean(config.alertBadgeEnabled ?? true),
      alertEmailEnabled: Boolean(config.alertEmailEnabled ?? false),
    },
    copy: copyFromConfig(config),
    tiers,
  });
}
