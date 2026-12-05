import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import { DEFAULT_RETURN_COPY, windowBoundsFromDelivery } from "@/lib/returns/policy";
import {
  RETURN_REQUEST_STATUSES,
  type ReturnPolicyCopy,
  type ReturnRequestStatus,
} from "@/lib/returns/types";

export async function listReturnRequests(filter?: { status?: string }) {
  return prisma.returnRequest.findMany({
    where: filter?.status ? { status: filter.status } : undefined,
    include: {
      product: { select: { id: true, slug: true, nameAr: true, nameEn: true } },
    },
    orderBy: { createdAt: "desc" },
    take: 200,
  });
}

/** Counts by status for the admin board KPI strip. */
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
        select: { id: true, reference: true, customerPhone: true },
      },
      events: { orderBy: { createdAt: "desc" }, take: 50 },
    },
  });
}

async function appendEvent(input: {
  requestId: string;
  kind: "STATUS" | "DELIVERY_OVERRIDE" | "REFUND" | "NOTE";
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

export async function updateReturnRequestStatus(input: {
  id: string;
  status: string;
  adminNote?: string;
  actorAdminId?: string;
  actorLabel?: string;
}): Promise<{ ok: true } | { ok: false; error: "NOT_FOUND" | "INVALID_STATUS" }> {
  if (!RETURN_REQUEST_STATUSES.includes(input.status as ReturnRequestStatus)) {
    return { ok: false, error: "INVALID_STATUS" };
  }
  try {
    const before = await prisma.returnRequest.findUnique({
      where: { id: input.id },
      select: { status: true },
    });
    if (!before) return { ok: false, error: "NOT_FOUND" };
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
      payload: { from: before.status, to: input.status },
    });
    return { ok: true };
  } catch {
    return { ok: false, error: "NOT_FOUND" };
  }
}

/** Manual delivery confirmation — no automatic shippedAt fallback. */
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
}): Promise<{ ok: true } | { ok: false; error: "NOT_FOUND" | "INVALID" }> {
  if (!Number.isFinite(input.amount) || input.amount < 0) {
    return { ok: false, error: "INVALID" };
  }
  if (Number.isNaN(input.refundedAt.getTime())) return { ok: false, error: "INVALID" };

  try {
    await prisma.returnRequest.update({
      where: { id: input.id },
      data: {
        refundAmount: input.amount,
        refundedAt: input.refundedAt,
        refundedByAdminId: input.actorAdminId || null,
        refundedByName: input.actorLabel || "",
        refundNote: (input.note || "").trim(),
      },
    });
    await appendEvent({
      requestId: input.id,
      kind: "REFUND",
      note: input.note?.trim() || `refund ${input.amount}`,
      actorAdminId: input.actorAdminId,
      actorLabel: input.actorLabel,
      payload: {
        amount: input.amount,
        refundedAt: input.refundedAt.toISOString(),
      },
    });
    return { ok: true };
  } catch {
    return { ok: false, error: "NOT_FOUND" };
  }
}

export async function updateReturnPolicyConfig(input: {
  enabled: boolean;
  copy: ReturnPolicyCopy;
}): Promise<void> {
  const { returnShippingPayer, responseSlaDays, ...texts } = input.copy;
  await prisma.returnPolicyConfig.upsert({
    where: { id: "default" },
    create: {
      id: "default",
      enabled: input.enabled,
      returnShippingPayer,
      responseSlaDays,
      ...texts,
    },
    update: {
      enabled: input.enabled,
      returnShippingPayer,
      responseSlaDays,
      ...texts,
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

export function emptyReturnCopy(): ReturnPolicyCopy {
  return { ...DEFAULT_RETURN_COPY };
}
