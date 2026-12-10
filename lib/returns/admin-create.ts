import { randomBytes } from "node:crypto";

import { prisma } from "@/lib/db/prisma";
import { loadReturnPolicyBundle } from "@/lib/returns/ensure";
import {
  resolveReturnPolicy,
  roundUsd,
  windowBoundsFromDelivery,
} from "@/lib/returns/policy";
import { RETURN_CLOSED_FOR_DUPLICATE } from "@/lib/returns/status-flow";
import { newReturnTrackToken } from "@/lib/returns/track-token";
import type {
  ReturnClaimKind,
  ReturnPolicyPurchaseSnapshot,
} from "@/lib/returns/types";

function reference(): string {
  const d = new Date();
  const y = d.getUTCFullYear().toString().slice(-2);
  const m = String(d.getUTCMonth() + 1).padStart(2, "0");
  const day = String(d.getUTCDate()).padStart(2, "0");
  const r = randomBytes(3).toString("hex").toUpperCase();
  return `RR-${y}${m}${day}-${r}`;
}

export type AdminRetailMatchLine = {
  productId: string;
  slug: string;
  nameAr: string;
  nameEn: string;
  quantity: number;
  paidUsd: number;
  returnsExcluded: boolean;
};

export type AdminRetailMatchView = {
  retailRequestId: string;
  reference: string;
  customerName: string;
  customerPhone: string;
  status: string;
  deliveryStatus: "NOT_SHIPPED" | "IN_TRANSIT" | "DELIVERED" | "UNKNOWN";
  deliveredAt: string | null;
  lines: AdminRetailMatchLine[];
};

function deliveryMeta(
  shipments: Array<{
    status: string;
    deliveredAt: Date | null;
    shippedAt: Date | null;
  }>
): {
  deliveryStatus: AdminRetailMatchView["deliveryStatus"];
  deliveredAt: Date | null;
} {
  const delivered = shipments.find(
    (s) => s.status === "DELIVERED" && s.deliveredAt
  );
  if (delivered?.deliveredAt) {
    return { deliveryStatus: "DELIVERED", deliveredAt: delivered.deliveredAt };
  }
  if (shipments.some((s) => s.shippedAt || s.status === "IN_TRANSIT")) {
    return { deliveryStatus: "IN_TRANSIT", deliveredAt: null };
  }
  if (shipments.length === 0) {
    return { deliveryStatus: "NOT_SHIPPED", deliveredAt: null };
  }
  return { deliveryStatus: "UNKNOWN", deliveredAt: null };
}

/** Session-gated admin search — returns order lines for matching a return. */
export async function searchRetailForReturn(
  orderReference: string
): Promise<
  | { ok: true; view: AdminRetailMatchView }
  | { ok: false; error: "NOT_FOUND" | "INVALID" }
> {
  const orderRef = orderReference.trim().toUpperCase();
  if (orderRef.length < 4) return { ok: false, error: "INVALID" };

  const retail = await prisma.retailRequest.findFirst({
    where: { reference: { equals: orderRef, mode: "insensitive" } },
    include: {
      lines: true,
      shipments: { orderBy: { updatedAt: "desc" }, take: 5 },
    },
  });
  if (!retail) return { ok: false, error: "NOT_FOUND" };

  const { deliveryStatus, deliveredAt } = deliveryMeta(retail.shipments);
  const productIds = retail.lines
    .map((l) => l.productId)
    .filter((id): id is string => Boolean(id));
  const products = await prisma.product.findMany({
    where: { id: { in: productIds } },
    select: {
      id: true,
      slug: true,
      nameAr: true,
      nameEn: true,
      returnsExcluded: true,
    },
  });
  const byId = new Map(products.map((p) => [p.id, p]));

  const lines: AdminRetailMatchLine[] = [];
  for (const line of retail.lines) {
    if (!line.productId) continue;
    const product = byId.get(line.productId);
    if (!product) continue;
    lines.push({
      productId: product.id,
      slug: product.slug,
      nameAr: product.nameAr || line.productNameAr,
      nameEn: product.nameEn || line.productNameEn,
      quantity: line.quantity,
      paidUsd: roundUsd(Number(line.lineTotal)),
      returnsExcluded: product.returnsExcluded,
    });
  }
  if (!lines.length) return { ok: false, error: "NOT_FOUND" };

  return {
    ok: true,
    view: {
      retailRequestId: retail.id,
      reference: retail.reference,
      customerName: retail.customerName,
      customerPhone: retail.customerPhone,
      status: retail.status,
      deliveryStatus,
      deliveredAt: deliveredAt?.toISOString() ?? null,
      lines,
    },
  };
}

export type AdminCreateReturnInput = {
  retailRequestId: string;
  productId: string;
  claimKind: ReturnClaimKind;
  reason: string;
  detail?: string;
  locale?: "ar" | "en";
  actorAdminId?: string;
  actorLabel?: string;
};

export async function adminCreateReturnFromRetail(
  input: AdminCreateReturnInput
): Promise<
  | {
      ok: true;
      id: string;
      reference: string;
      publicToken: string;
    }
  | {
      ok: false;
      error: "NOT_FOUND" | "PRODUCT_NOT_ON_ORDER" | "DUPLICATE_OPEN" | "GENERIC";
      existingReference?: string;
    }
> {
  const retail = await prisma.retailRequest.findUnique({
    where: { id: input.retailRequestId },
    include: {
      lines: true,
      shipments: { orderBy: { updatedAt: "desc" }, take: 5 },
    },
  });
  if (!retail) return { ok: false, error: "NOT_FOUND" };

  const line = retail.lines.find((l) => l.productId === input.productId);
  if (!line) return { ok: false, error: "PRODUCT_NOT_ON_ORDER" };

  // One live file per order line: a second claim on the same piece waits
  // until the first is rejected or cancelled.
  const open = await prisma.returnRequest.findFirst({
    where: {
      retailRequestId: retail.id,
      productId: input.productId,
      status: { notIn: [...RETURN_CLOSED_FOR_DUPLICATE] },
    },
    select: { reference: true },
  });
  if (open) {
    return { ok: false, error: "DUPLICATE_OPEN", existingReference: open.reference };
  }

  const product = await prisma.product.findFirst({
    where: { id: input.productId },
    select: {
      id: true,
      slug: true,
      nameAr: true,
      nameEn: true,
      retailPrice: true,
      returnsExcluded: true,
      returnCustomWindowDays: true,
    },
  });
  if (!product) return { ok: false, error: "NOT_FOUND" };

  // Admin create is allowed even when the public care seal is off —
  // ops may open a case from a WA handoff while storefront UI is paused.
  const bundle = await loadReturnPolicyBundle();

  const catalogPriceUsd =
    product.retailPrice == null
      ? Number(line.unitPriceSnapshot)
      : Number(product.retailPrice);
  const paidUsd = roundUsd(Number(line.lineTotal));

  const snapshot = retail.returnPolicySnapshot as ReturnPolicyPurchaseSnapshot | null;
  const snapshotLine = snapshot?.lines?.find((l) => l.productId === product.id);
  const tiersForResolve = snapshot?.tiers
    ? snapshot.tiers.map((t, i) => ({
        id: t.id,
        minUsd: t.minUsd,
        maxUsd: t.maxUsd,
        windowDays: t.windowDays,
        sortOrder: (i + 1) * 10,
        active: true,
        labelAr: "",
        labelEn: "",
      }))
    : bundle.tiers;

  const resolved = resolveReturnPolicy({
    priceUsd: paidUsd,
    enabled: true,
    productExcluded: product.returnsExcluded,
    customWindowDays: product.returnCustomWindowDays,
    copy: snapshot?.copy ?? bundle.copy,
    tiers: tiersForResolve,
  });

  let windowDays =
    snapshotLine?.changeOfMindWindowDays ??
    (resolved.changeOfMindEligible ? resolved.windowDays : 0);
  if (input.claimKind !== "CHANGE_OF_MIND") {
    windowDays = 0;
  }

  const { deliveryStatus, deliveredAt } = deliveryMeta(retail.shipments);
  let windowStartsAt: Date | null = null;
  let windowEndsAt: Date | null = null;
  if (
    input.claimKind === "CHANGE_OF_MIND" &&
    deliveredAt &&
    windowDays > 0
  ) {
    const bounds = windowBoundsFromDelivery(deliveredAt, windowDays);
    windowStartsAt = bounds.startsAt;
    windowEndsAt = bounds.endsAt;
  }

  const locale = input.locale === "en" ? "en" : "ar";
  const ref = reference();
  const publicToken = newReturnTrackToken();

  const policySnapshot =
    snapshot ??
    ({
      capturedAt: new Date().toISOString(),
      enabled: bundle.enabled,
      responseSlaDays: bundle.copy.responseSlaDays,
      returnShippingPayer: bundle.copy.returnShippingPayer,
      remedy: "matching_replacement",
      paidBasis: "line_unit_snapshot",
      couponsLive: false,
      tierDirection: "step_up_cap_14",
      tiers: bundle.tiers.map((t) => ({
        id: t.id,
        minUsd: t.minUsd,
        maxUsd: t.maxUsd,
        windowDays: t.windowDays,
      })),
      lines: [
        {
          productId: product.id,
          unitPriceUsd: paidUsd,
          changeOfMindWindowDays: windowDays,
          returnsExcluded: product.returnsExcluded,
        },
      ],
      copy: bundle.copy,
    } satisfies ReturnPolicyPurchaseSnapshot);

  try {
    const row = await prisma.returnRequest.create({
      data: {
        reference: ref,
        productId: product.id,
        retailRequestId: retail.id,
        orderReference: retail.reference,
        customerName: retail.customerName,
        customerPhone: retail.customerPhone,
        customerEmail: "",
        claimKind: input.claimKind,
        reason: input.reason.trim() || "Admin-created return",
        detail: (input.detail || "").trim(),
        photoPaths: [],
        catalogPriceUsd: roundUsd(catalogPriceUsd),
        paidUsd,
        priceUsd: paidUsd,
        windowDays,
        tierId: resolved.tier?.id ?? null,
        policySnapshot,
        windowStartsAt,
        windowEndsAt,
        deliveryStatus,
        conditionOk: false,
        packagingOk: false,
        accessoriesOk: false,
        status: "PENDING",
        locale,
        publicToken,
      },
    });

    await prisma.returnRequestEvent.create({
      data: {
        requestId: row.id,
        kind: "NOTE",
        note: "Admin created return (WA-first)",
        actorAdminId: input.actorAdminId || null,
        actorLabel: input.actorLabel || "",
        payload: {
          source: "admin_create",
          retailRequestId: retail.id,
          orderReference: retail.reference,
        },
      },
    });

    try {
      const { notifyOpsNewReturnRequest } = await import(
        "@/lib/returns/notify-ops"
      );
      notifyOpsNewReturnRequest({
        reference: row.reference,
        claimKind: row.claimKind,
        status: row.status,
      });
    } catch {
      /* ignore */
    }

    // Label the customer's WhatsApp chat as a return in the inbox (best-effort).
    try {
      const { RETURNS_SYSTEM_TAG } = await import("@/lib/whatsapp/messaging/chat-kind");
      const tail = (retail.customerPhone || "").replace(/\D/g, "").slice(-9);
      const chats = await prisma.whatsAppConversation.findMany({
        where: {
          traderId: null,
          OR: [
            { linkType: "retail_request", linkId: retail.id },
            ...(tail.length === 9 ? [{ participantE164: { endsWith: tail } }] : []),
          ],
        },
        select: { id: true, tags: true },
        take: 5,
      });
      for (const c of chats) {
        if (c.tags.includes(RETURNS_SYSTEM_TAG)) continue;
        await prisma.whatsAppConversation.update({
          where: { id: c.id },
          data: { tags: [...c.tags, RETURNS_SYSTEM_TAG] },
        });
      }
    } catch {
      /* ignore */
    }

    return {
      ok: true,
      id: row.id,
      reference: row.reference,
      publicToken,
    };
  } catch {
    return { ok: false, error: "GENERIC" };
  }
}
