/**
 * Shipment operations (Phase 2c): state machine, create-from-request,
 * transitions with event log, trader in-app notification, and the minimal
 * public tracking view. No WhatsApp send here — in-app only.
 */
import { randomBytes } from "node:crypto";
import { prisma } from "@/lib/db/prisma";
import { notifyTrader } from "@/lib/trader/notifications";
import type { Prisma } from "@prisma/client";
import {
  SHIPMENT_FINAL_STATUSES,
  SHIPMENT_STATUS_AR,
  SHIPMENT_STATUS_EN,
  type AdminShipmentRow,
  type ShipmentStatus,
  type ShippableRequest,
} from "@/lib/shipping/shipments-shared";

export {
  SHIPMENT_STATUSES,
  SHIPMENT_STATUS_AR,
  SHIPMENT_STATUS_EN,
} from "@/lib/shipping/shipments-shared";
export type { AdminShipmentRow, ShipmentStatus, ShippableRequest };

const NEXT: Record<ShipmentStatus, ShipmentStatus[]> = {
  CONFIRMED: ["PACKED", "CANCELLED"],
  PACKED: ["HANDED_OVER", "CANCELLED"],
  HANDED_OVER: ["IN_TRANSIT", "FAILED", "RETURNED"],
  IN_TRANSIT: ["ARRIVED", "FAILED", "RETURNED"],
  ARRIVED: ["DELIVERED", "FAILED", "RETURNED"],
  FAILED: ["IN_TRANSIT", "RETURNED", "CANCELLED"],
  DELIVERED: [],
  RETURNED: [],
  CANCELLED: [],
};

export function allowedNextStatuses(from: string): ShipmentStatus[] {
  return NEXT[from as ShipmentStatus] ?? [];
}

export function canTransition(from: string, to: string): boolean {
  return allowedNextStatuses(from).includes(to as ShipmentStatus);
}

export function newPublicToken(): string {
  return randomBytes(18).toString("base64url");
}

/** Strip control chars / angle brackets; keeps free text safe for any sink. */
export function cleanText(s: unknown, max: number): string {
  return String(s ?? "")
    .replace(/[\u0000-\u001f\u007f<>]/g, "")
    .trim()
    .slice(0, max);
}

const TOKEN_RE = /^[A-Za-z0-9_-]{16,64}$/;
export function isPlausibleToken(t: string): boolean {
  return TOKEN_RE.test(t);
}

export type CreateShipmentInput = {
  parent: "wholesale" | "brokerage" | "retail";
  parentId: string;
  methodCode?: string;
  methodLabel?: string;
  carrierLabel?: string;
  destCountry?: string;
  destCity?: string;
  destAddress?: string;
  recipientName?: string;
  recipientPhone?: string;
  trackingNumber?: string;
  priceCharged?: number;
  currency?: string;
  actor: string;
};

export type OpResult<T = { id: string }> =
  | ({ ok: true } & T)
  | { ok: false; error: string };

export async function createShipment(
  input: CreateShipmentInput
): Promise<OpResult> {
  const price = Number(input.priceCharged ?? 0);
  if (!Number.isFinite(price) || price < 0 || price > 1_000_000) {
    return { ok: false, error: "INVALID_PRICE" };
  }
  const rawCurrency = String(input.currency ?? "").trim().toUpperCase() || "USD";
  if (!/^[A-Z]{3}$/.test(rawCurrency)) return { ok: false, error: "INVALID_CURRENCY" };
  const currency = rawCurrency;
  // A waybill without a recipient or destination cannot be used.
  if (!cleanText(input.recipientName, 120)) return { ok: false, error: "RECIPIENT_REQUIRED" };
  if (!cleanText(input.destCountry, 80)) return { ok: false, error: "DESTINATION_REQUIRED" };

  let wholesaleRequestId: string | null = null;
  let brokerageRequestId: string | null = null;
  let retailRequestId: string | null = null;
  let traderId: string | null = null;

  if (input.parent === "retail") {
    const r = await prisma.retailRequest.findUnique({
      where: { id: input.parentId },
      select: { id: true },
    });
    if (!r) return { ok: false, error: "PARENT_NOT_FOUND" };
    retailRequestId = r.id;
  } else if (input.parent === "wholesale") {
    const r = await prisma.wholesaleRequest.findUnique({
      where: { id: input.parentId },
      select: { id: true, traderId: true },
    });
    if (!r) return { ok: false, error: "PARENT_NOT_FOUND" };
    wholesaleRequestId = r.id;
    traderId = r.traderId;
  } else {
    const r = await prisma.brokerageRequest.findUnique({
      where: { id: input.parentId },
      select: { id: true, traderId: true },
    });
    if (!r) return { ok: false, error: "PARENT_NOT_FOUND" };
    brokerageRequestId = r.id;
    traderId = r.traderId;
  }

  // One active shipment per order: a cancelled one may be replaced.
  const existing = await prisma.shipment.count({
    where: {
      status: { not: "CANCELLED" },
      ...(retailRequestId
        ? { retailRequestId }
        : wholesaleRequestId
          ? { wholesaleRequestId }
          : { brokerageRequestId }),
    },
  });
  if (existing > 0) return { ok: false, error: "SHIPMENT_EXISTS" };

  const tracking = cleanText(input.trackingNumber, 64);
  const row = await prisma.shipment.create({
    data: {
      wholesaleRequestId,
      brokerageRequestId,
      retailRequestId,
      status: "CONFIRMED",
      methodCode: cleanText(input.methodCode, 80),
      methodLabel: cleanText(input.methodLabel, 160),
      carrierLabel: cleanText(input.carrierLabel, 120),
      destCountry: cleanText(input.destCountry, 80),
      destCity: cleanText(input.destCity, 80),
      destAddress: cleanText(input.destAddress, 300),
      recipientName: cleanText(input.recipientName, 120),
      recipientPhone: cleanText(input.recipientPhone, 40),
      trackingNumber: tracking || null,
      priceCharged: price,
      currency,
      publicToken: newPublicToken(),
      createdBy: cleanText(input.actor, 120),
      events: {
        create: { status: "CONFIRMED", note: "", actor: cleanText(input.actor, 120) },
      },
    },
    select: { id: true },
  });

  if (traderId && input.parent !== "retail") {
    await notifyTrader({
      traderId,
      domain: input.parent,
      titleAr: "تم إنشاء شحنة لطلبك",
      titleEn: "A shipment was created for your request",
      href: "/trader/shipments",
    }).catch(() => undefined);
  }
  await syncRequest(row.id);
  return { ok: true, id: row.id };
}

/** Keep the request's own carrier / tracking / delivery in step with its shipment (best effort). */
async function syncRequest(shipmentId: string) {
  try {
    const { syncRequestFromShipment } = await import("@/lib/shipping/parent-sync");
    await syncRequestFromShipment(shipmentId);
  } catch (e) {
    console.error("[shipping] request sync failed", e instanceof Error ? e.message : e);
  }
}

export async function transitionShipment(input: {
  id: string;
  to: string;
  note?: string;
  trackingNumber?: string;
  actor: string;
}): Promise<OpResult> {
  const s = await prisma.shipment.findUnique({
    where: { id: input.id },
    select: {
      id: true,
      status: true,
      wholesaleRequest: { select: { traderId: true } },
      brokerageRequest: { select: { traderId: true } },
    },
  });
  if (!s) return { ok: false, error: "NOT_FOUND" };
  if (!canTransition(s.status, input.to)) {
    return { ok: false, error: "INVALID_TRANSITION" };
  }
  const note = cleanText(input.note, 500);
  const tracking = cleanText(input.trackingNumber, 64);
  const now = new Date();

  await prisma.$transaction([
    prisma.shipment.update({
      where: { id: s.id },
      data: {
        status: input.to,
        ...(tracking ? { trackingNumber: tracking } : {}),
        ...(input.to === "HANDED_OVER" || input.to === "IN_TRANSIT"
          ? { shippedAt: now }
          : {}),
        ...(input.to === "DELIVERED" ? { deliveredAt: now } : {}),
      },
    }),
    prisma.shipmentEvent.create({
      data: {
        shipmentId: s.id,
        status: input.to,
        note,
        actor: cleanText(input.actor, 120),
        notified: true,
      },
    }),
  ]);

  await syncRequest(s.id);
  const traderId = s.wholesaleRequest?.traderId ?? s.brokerageRequest?.traderId;
  if (traderId) {
    await notifyTrader({
      traderId,
      domain: s.wholesaleRequest ? "wholesale" : "brokerage",
      titleAr: `الشحنة: ${SHIPMENT_STATUS_AR[input.to] ?? input.to}`,
      titleEn: `Shipment: ${SHIPMENT_STATUS_EN[input.to] ?? input.to}`,
      bodyAr: note,
      bodyEn: note,
      href: "/trader/shipments",
    }).catch(() => undefined);
  }
  return { ok: true, id: s.id };
}

const ADMIN_PAGE = 200;

function shipmentWhere(status?: string, q?: string): Prisma.ShipmentWhereInput {
  const and: Prisma.ShipmentWhereInput[] = [];
  if (status === "EXCEPTIONS") {
    and.push({
      OR: [
        { status: "FAILED" },
        {
          status: { in: ["HANDED_OVER", "IN_TRANSIT"] },
          updatedAt: { lt: new Date(Date.now() - 14 * 86_400_000) },
        },
        { status: "CONFIRMED", createdAt: { lt: new Date(Date.now() - 7 * 86_400_000) } },
      ],
    });
  } else if (status && status !== "ALL") {
    and.push({ status });
  }
  const term = cleanText(q, 80);
  if (term) {
    const has = { contains: term, mode: "insensitive" as const };
    and.push({
      OR: [
        { trackingNumber: has },
        { recipientName: has },
        { recipientPhone: has },
        { destCountry: has },
        { destCity: has },
        { carrierLabel: has },
        { retailRequest: { is: { OR: [{ reference: has }, { customerName: has }, { customerPhone: has }] } } },
        { wholesaleRequest: { is: { OR: [{ reference: has }, { trader: { is: { OR: [{ displayName: has }, { companyName: has }] } } }] } } },
        { brokerageRequest: { is: { OR: [{ reference: has }, { trader: { is: { OR: [{ displayName: has }, { companyName: has }] } } }] } } },
      ],
    });
  }
  return and.length ? { AND: and } : {};
}

/** Shipment counts per status (for the filter chips) and the total matching the search. */
export async function countAdminShipments(q?: string) {
  const [byStatus, exceptions] = await Promise.all([
    prisma.shipment.groupBy({ by: ["status"], where: shipmentWhere("ALL", q), _count: { _all: true } }),
    prisma.shipment.count({ where: shipmentWhere("EXCEPTIONS", q) }),
  ]);
  const counts: Record<string, number> = { EXCEPTIONS: exceptions };
  let all = 0;
  for (const g of byStatus) {
    counts[g.status] = g._count._all;
    all += g._count._all;
  }
  counts.ALL = all;
  return counts;
}

export async function listAdminShipments(
  status?: string,
  q?: string
): Promise<AdminShipmentRow[]> {
  const rows = await prisma.shipment.findMany({
    where: shipmentWhere(status, q),
    orderBy: { createdAt: "desc" },
    take: ADMIN_PAGE,
    select: {
      id: true,
      status: true,
      methodLabel: true,
      carrierLabel: true,
      destCountry: true,
      destCity: true,
      destAddress: true,
      recipientName: true,
      recipientPhone: true,
      trackingNumber: true,
      priceCharged: true,
      currency: true,
      publicToken: true,
      createdAt: true,
      retailRequest: { select: { id: true, reference: true, customerName: true } },
      wholesaleRequest: { select: { id: true, reference: true, trader: { select: { displayName: true, companyName: true } } } },
      brokerageRequest: { select: { id: true, reference: true, trader: { select: { displayName: true, companyName: true } } } },
      events: { orderBy: { at: "desc" }, take: 20, select: { status: true, note: true, actor: true, at: true } },
    },
  });
  return rows.map((r) => {
    const trader = r.wholesaleRequest?.trader ?? r.brokerageRequest?.trader;
    const parentKind = r.retailRequest
      ? ("retail" as const)
      : r.wholesaleRequest
        ? ("wholesale" as const)
        : r.brokerageRequest
          ? ("brokerage" as const)
          : ("unknown" as const);
    return {
      id: r.id,
      status: r.status,
      methodLabel: r.methodLabel,
      carrierLabel: r.carrierLabel,
      destCountry: r.destCountry,
      destCity: r.destCity,
      destAddress: r.destAddress,
      recipientName: r.recipientName,
      recipientPhone: r.recipientPhone,
      trackingNumber: r.trackingNumber,
      priceCharged: Number(r.priceCharged),
      currency: r.currency,
      publicToken: r.publicToken,
      createdAt: r.createdAt.toISOString(),
      parentKind,
      parentLabel:
        r.retailRequest?.reference ?? r.wholesaleRequest?.reference ?? r.brokerageRequest?.reference ?? "—",
      parentHref: r.retailRequest
        ? `/admin/requests/${r.retailRequest.id}`
        : r.wholesaleRequest
          ? `/admin/wholesale/${r.wholesaleRequest.id}`
          : r.brokerageRequest
            ? `/admin/brokerage/${r.brokerageRequest.id}`
            : null,
      partyName: r.retailRequest?.customerName || trader?.companyName || trader?.displayName || "",
      next: allowedNextStatuses(r.status),
      editable: !SHIPMENT_FINAL_STATUSES.includes(r.status),
      events: r.events.map((e) => ({ status: e.status, note: e.note, actor: e.actor, at: e.at.toISOString() })),
    };
  });
}

/**
 * Wholesale and quality-inspection requests a shipment can be created for, with what
 * the order already knows (recipient, destination, method, price) to prefill the form.
 * Requests that already have an active shipment are left out. Retail orders are sent to
 * shipping from the order page, which also tells the customer on WhatsApp.
 */
export async function listShippableRequests(): Promise<ShippableRequest[]> {
  const noActive = { shipments: { none: { status: { not: "CANCELLED" } } } };
  const trader = { select: { displayName: true, companyName: true, phone: true } };
  const [w, b] = await Promise.all([
    prisma.wholesaleRequest.findMany({
      where: { status: { in: ["confirmed", "completed"] }, ...noActive },
      orderBy: { createdAt: "desc" },
      take: 300,
      select: {
        id: true,
        reference: true,
        status: true,
        destinationCountry: true,
        destinationCode: true,
        destinationArea: true,
        shippingMethodCode: true,
        shippingMethodLabel: true,
        shippingCostAmount: true,
        shippingCostCurrency: true,
        quoteCurrency: true,
        carrier: true,
        trackingReference: true,
        trader,
      },
    }),
    prisma.brokerageRequest.findMany({
      where: { status: { in: ["PURCHASED", "SHIPPED", "APPROVED"] }, ...noActive },
      orderBy: { createdAt: "desc" },
      take: 300,
      select: {
        id: true,
        reference: true,
        status: true,
        carrier: true,
        trackingRef: true,
        trader,
      },
    }),
  ]);
  const name = (t: { displayName: string; companyName: string }) => t.companyName || t.displayName;
  return [
    ...w.map((r) => ({
      key: `wholesale:${r.id}`,
      parentKind: "wholesale" as const,
      reference: r.reference,
      partyName: name(r.trader),
      statusLabel: r.status,
      prefill: {
        recipientName: name(r.trader),
        recipientPhone: r.trader.phone,
        destCountry: r.destinationCountry || r.destinationCode || "",
        destCity: r.destinationArea || "",
        methodCode: r.shippingMethodCode || "",
        methodLabel: r.shippingMethodLabel || "",
        carrierLabel: r.carrier || "",
        trackingNumber: r.trackingReference || "",
        priceCharged: r.shippingCostAmount != null ? Number(r.shippingCostAmount) : null,
        currency: r.shippingCostCurrency || r.quoteCurrency || "USD",
      },
    })),
    ...b.map((r) => ({
      key: `brokerage:${r.id}`,
      parentKind: "brokerage" as const,
      reference: r.reference,
      partyName: name(r.trader),
      statusLabel: r.status,
      prefill: {
        recipientName: name(r.trader),
        recipientPhone: r.trader.phone,
        destCountry: "",
        destCity: "",
        methodCode: "",
        methodLabel: "",
        carrierLabel: r.carrier || "",
        trackingNumber: r.trackingRef || "",
        priceCharged: null,
        currency: "USD",
      },
    })),
  ];
}

/** Correct a shipment's details (carrier, tracking, recipient, address) while it is still open. */
export async function updateShipmentDetails(input: {
  id: string;
  methodLabel?: string;
  carrierLabel?: string;
  trackingNumber?: string;
  destCountry?: string;
  destCity?: string;
  destAddress?: string;
  recipientName?: string;
  recipientPhone?: string;
  actor: string;
}): Promise<OpResult> {
  const s = await prisma.shipment.findUnique({
    where: { id: input.id },
    select: {
      id: true,
      status: true,
      methodLabel: true,
      carrierLabel: true,
      trackingNumber: true,
      destCountry: true,
      destCity: true,
      destAddress: true,
      recipientName: true,
      recipientPhone: true,
    },
  });
  if (!s) return { ok: false, error: "NOT_FOUND" };
  if (SHIPMENT_FINAL_STATUSES.includes(s.status)) return { ok: false, error: "SHIPMENT_CLOSED" };
  const next = {
    methodLabel: cleanText(input.methodLabel, 160),
    carrierLabel: cleanText(input.carrierLabel, 120),
    trackingNumber: cleanText(input.trackingNumber, 64) || null,
    destCountry: cleanText(input.destCountry, 80),
    destCity: cleanText(input.destCity, 80),
    destAddress: cleanText(input.destAddress, 300),
    recipientName: cleanText(input.recipientName, 120),
    recipientPhone: cleanText(input.recipientPhone, 40),
  };
  if (!next.recipientName) return { ok: false, error: "RECIPIENT_REQUIRED" };
  if (!next.destCountry) return { ok: false, error: "DESTINATION_REQUIRED" };
  const changed = (Object.keys(next) as (keyof typeof next)[]).filter((k) => (s[k] ?? null) !== (next[k] ?? null) && !(s[k] == null && next[k] === ""));
  if (changed.length === 0) return { ok: false, error: "NO_CHANGES" };
  const FIELD_AR: Record<string, string> = {
    methodLabel: "الطريقة",
    carrierLabel: "الناقل",
    trackingNumber: "رقم التتبع",
    destCountry: "الدولة",
    destCity: "المدينة",
    destAddress: "العنوان",
    recipientName: "المستلم",
    recipientPhone: "الهاتف",
  };
  await prisma.$transaction([
    prisma.shipment.update({ where: { id: s.id }, data: next }),
    prisma.shipmentEvent.create({
      data: {
        shipmentId: s.id,
        status: s.status,
        note: `تعديل بيانات الشحنة: ${changed.map((k) => FIELD_AR[k]).join("، ")}`,
        actor: cleanText(input.actor, 120),
        notified: false,
      },
    }),
  ]);
  await syncRequest(s.id);
  return { ok: true, id: s.id };
}

export type PublicTracking = {
  status: string;
  destCountry: string;
  carrierLabel: string;
  trackingNumber: string | null;
  events: { status: string; note: string; at: string }[];
};

/** Public view: no names, phones, addresses, prices, actors or photos. */
export async function getPublicTracking(
  token: string
): Promise<PublicTracking | null> {
  if (!isPlausibleToken(token)) return null;
  const s = await prisma.shipment.findUnique({
    where: { publicToken: token },
    select: {
      status: true,
      destCountry: true,
      carrierLabel: true,
      trackingNumber: true,
      events: { orderBy: { at: "asc" }, select: { status: true, note: true, at: true } },
    },
  });
  if (!s) return null;
  return {
    status: s.status,
    destCountry: s.destCountry,
    carrierLabel: s.carrierLabel,
    trackingNumber: s.trackingNumber,
    events: s.events.map((e) => ({
      status: e.status,
      note: e.note,
      at: e.at.toISOString(),
    })),
  };
}

/**
 * A status change AND/OR a plain note on the shipment («وصلت إلى المكان المتفق عليه»).
 * Returns the resulting status so callers can build the customer message.
 */
export async function postShipmentUpdate(input: {
  id: string;
  to?: string | null;
  note?: string;
  trackingNumber?: string;
  actor: string;
}): Promise<OpResult<{ id: string; status: string }>> {
  const s = await prisma.shipment.findUnique({
    where: { id: input.id },
    select: { id: true, status: true },
  });
  if (!s) return { ok: false, error: "NOT_FOUND" };
  const note = cleanText(input.note, 500);
  const tracking = cleanText(input.trackingNumber, 64);
  if (input.to && input.to !== s.status) {
    const r = await transitionShipment({
      id: s.id,
      to: input.to,
      note,
      trackingNumber: tracking,
      actor: input.actor,
    });
    return r.ok ? { ok: true, id: s.id, status: input.to } : r;
  }
  if (!note && !tracking) return { ok: false, error: "NOTHING_TO_POST" };
  await prisma.$transaction([
    ...(tracking ? [prisma.shipment.update({ where: { id: s.id }, data: { trackingNumber: tracking } })] : []),
    prisma.shipmentEvent.create({
      data: {
        shipmentId: s.id,
        status: s.status,
        note: note || (tracking ? `رقم التتبع: ${tracking}` : ""),
        actor: cleanText(input.actor, 120),
        notified: true,
      },
    }),
  ]);
  return { ok: true, id: s.id, status: s.status };
}
