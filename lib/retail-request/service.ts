import { refundOwed } from "@/lib/refunds";
import { giveBackRetail, holdDeadline, releaseExpiredHolds } from "@/lib/inventory/hold";
import { releaseStock, reserveStock } from "@/lib/inventory/stock";
import { randomInt } from "node:crypto";
import { prisma } from "@/lib/db/prisma";
import { normalizePhoneDigits } from "@/lib/validation/customer-identity";
import { newOrderToken } from "@/lib/retail-request/order-page";
import type { RetailRequestCreateInput } from "@/lib/validation/schemas";
import {
  buildQuoteSnapshot,
  quote,
} from "@/lib/shipping/engine";
import {
  assertNoWhatsAppBusinessApiSend,
  prepareWhatsAppHandoff,
} from "@/lib/whatsapp/handoff-adapter";
import type { Prisma, Product } from "@prisma/client";
import {
  canTransitionRetailRequest,
  isRetailRequestStatus,
  type RetailRequestStatus,
} from "@/lib/retail-request/constants";
import type { HandoffPayload } from "@/lib/retail-request/types";
import {
  attachReservation,
  confirmRedemption,
  releaseRedemption,
  reserveCoupon,
  type Reservation,
} from "@/lib/coupons/service";

export type { HandoffPayload } from "@/lib/retail-request/types";

/** No 0/O/1/I/L — a reference read aloud or typed from a screenshot stays unambiguous. */
const REFERENCE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

/**
 * RO-YYYY-XXXXXX — 6 random characters (≈ 887 M combinations per year,
 * crypto-random). The DB unique index is the real guarantee; the retry loop
 * below absorbs the astronomically rare collision. Being unguessable also
 * makes the reference safe to use as a link key from WhatsApp messages.
 * (Legacy refs were RO-YYYY-NNNN and stay valid.)
 */
function buildReference(now = new Date()): string {
  const y = now.getUTCFullYear();
  let code = "";
  for (let i = 0; i < 6; i += 1) {
    code += REFERENCE_ALPHABET[randomInt(REFERENCE_ALPHABET.length)];
  }
  return `RO-${y}-${code}`;
}

function parsePayload(json: string): HandoffPayload {
  return JSON.parse(json) as HandoffPayload;
}

export async function createRetailRequestFromCart(
  input: RetailRequestCreateInput
) {
  assertNoWhatsAppBusinessApiSend();

  // Idempotent re-submit: same key returns the originally created request
  if (input.idempotencyKey) {
    const existing = await prisma.retailRequest.findUnique({
      where: { idempotencyKey: input.idempotencyKey },
      include: { lines: true },
    });
    if (existing) {
      return {
        request: existing,
        handoffPayload: parsePayload(existing.handoffPayloadJson),
      };
    }
  }

  const productIds = input.lines.map((l) => l.productId);
  const products: Product[] = await prisma.product.findMany({
    where: { id: { in: productIds } },
  });
  const byId = new Map(products.map((p) => [p.id, p]));
  const resolvedLines: Array<{
    productId: string;
    productNameAr: string;
    productNameEn: string;
    quantity: number;
    unitPriceSnapshot: number;
    lineTotal: number;
    currency: string;
  }> = [];

  for (const line of input.lines) {
    const product = byId.get(line.productId);
    // Soft-skip unavailable / draft / missing — client cart validate removes them too.
    if (!product) continue;
    if (product.status !== "published") continue;
    if (product.availability !== "available") continue;
    if (product.retailPrice == null || !product.currency) continue;
    const unit = Number(product.retailPrice);
    resolvedLines.push({
      productId: product.id,
      productNameAr: product.nameAr,
      productNameEn: product.nameEn,
      quantity: line.quantity,
      unitPriceSnapshot: unit,
      lineTotal: unit * line.quantity,
      currency: product.currency,
    });
  }

  if (resolvedLines.length === 0) {
    throw new Error(
      input.lines.length === 0 ? "EMPTY_CART" : "CART_ITEMS_UNAVAILABLE"
    );
  }

  const currencies = new Set(resolvedLines.map((l) => l.currency));
  if (currencies.size !== 1) {
    throw new Error("MIXED_CURRENCY_CART");
  }
  const currency = resolvedLines[0].currency;
  const subtotal = resolvedLines.reduce((s, l) => s + l.lineTotal, 0);

  const quoteResult = input.destinationCode
    ? await quote({
        destinationCode: input.destinationCode,
        items: resolvedLines.map((l) => ({
          productId: l.productId,
          qty: l.quantity,
        })),
        declaredValue: subtotal,
        audience: "CUSTOMER",
      })
    : null;
  const shippingWeightKg = quoteResult?.weightKg ?? null;
  let shippingMethodCode: string | null = null;
  let shippingMethodLabel: string | null = null;
  let shippingCostAmount: number | null = null;
  let shippingCostCurrency: string | null = null;
  let shippingQuoteSnapshot: Prisma.InputJsonValue | undefined;

  if (input.shippingMethodCode) {
    const match = quoteResult?.methods.find(
      (m) => m.methodCode === input.shippingMethodCode
    );
    if (!match) {
      throw new Error("SHIPPING_METHOD_NOT_AVAILABLE");
    }
    shippingMethodCode = match.methodCode;
    shippingMethodLabel =
      input.locale === "ar" ? match.labelAr : match.labelEn;
    shippingCostAmount = match.price.total;
    shippingCostCurrency = match.price.currency;
    shippingQuoteSnapshot = buildQuoteSnapshot(
      quoteResult!,
      shippingMethodCode
    ) as Prisma.InputJsonValue;
  } else if (quoteResult) {
    shippingQuoteSnapshot = buildQuoteSnapshot(
      quoteResult,
      null
    ) as Prisma.InputJsonValue;
  }

  // Free pieces whose hold has ended, then take the units so the last piece cannot be sold twice.
  await releaseExpiredHolds();
  const reservedStock = await reserveStock(
    resolvedLines.map((l) => ({ productId: l.productId, quantity: l.quantity }))
  );

  // One coupon per request, taken atomically; given back if the request is not created.
  let coupon: Reservation | null = null;
  if (input.couponCode) {
    try {
      const r = await reserveCoupon({
        code: input.couponCode,
        phone: input.customerPhone,
        lines: resolvedLines.map((l) => ({ productId: l.productId, quantity: l.quantity })),
        shippingCost: shippingCostAmount,
      });
      if (!r.ok) throw new Error(`COUPON_${r.result.code}`);
      coupon = r.reservation;
    } catch (e) {
      await releaseStock(reservedStock);
      throw e;
    }
  }
  const undoCoupon = async () => {
    if (!coupon) return;
    await releaseRedemption({ id: coupon.redemptionId }, "request not created").catch(() => {});
    coupon = null;
  };
  const discount = coupon ? Math.min(coupon.discount, coupon.freeShipping ? coupon.discount : subtotal) : 0;

  // Same person ordering again later → same Customer record (matched on the
  // phone's last 9 digits), so the history, the WhatsApp chat and the CRM
  // suggestions all point at ONE customer instead of a new duplicate per order.
  const phoneDigits = normalizePhoneDigits(input.customerPhone);
  const tail = phoneDigits.slice(-9);
  let customer = tail.length >= 8
    ? (await prisma.customer.findMany({
        where: { phone: { contains: tail } },
        orderBy: { createdAt: "asc" },
        take: 5,
      })).find((c) => normalizePhoneDigits(c.phone).slice(-9) === tail) ?? null
    : null;
  const customerWasCreated = !customer;
  if (customer) {
    // Keep the record fresh without losing history: adopt the newer name only when it is fuller.
    const longer = input.customerName.trim().split(/\s+/).length > customer.name.trim().split(/\s+/).length;
    if (longer) {
      customer = await prisma.customer.update({
        where: { id: customer.id },
        data: { name: input.customerName },
      });
    }
  } else {
    customer = await prisma.customer.create({
      data: {
        name: input.customerName,
        phone: input.customerPhone,
        notes: input.customerNotes || null,
      },
    });
  }
  const customerId = customer.id;

  // Expected delivery window of the chosen method, frozen on the request (editable by the team).
  const methodEta = shippingMethodCode
    ? await prisma.shippingMethod
        .findUnique({
          where: { code: shippingMethodCode },
          select: { etaMinDays: true, etaMaxDays: true },
        })
        .catch(() => null)
    : null;

  const status = input.status as RetailRequestStatus;
  const createdAt = new Date();

  // buildReference() draws from only 9000 values per year (RO-YYYY-1000..9999),
  // so a random collision is a real, if infrequent, production possibility —
  // not just a test artifact. Retry with a fresh reference on that specific
  // unique-constraint violation instead of failing the customer's submission.
  const MAX_REFERENCE_ATTEMPTS = 8;
  let request:
    | Prisma.RetailRequestGetPayload<{ include: { lines: true } }>
    | undefined;

  for (let attempt = 1; attempt <= MAX_REFERENCE_ATTEMPTS; attempt += 1) {
    const reference = buildReference();

    const handoffPayload: HandoffPayload = {
      reference,
      locale: input.locale,
      status,
      lines: resolvedLines.map((l) => ({
        productId: l.productId,
        nameAr: l.productNameAr,
        nameEn: l.productNameEn,
        qty: l.quantity,
        unitPriceSnapshot: l.unitPriceSnapshot,
        lineTotal: l.lineTotal,
        currency: l.currency,
      })),
      subtotal,
      currency,
      customer: {
        name: input.customerName,
        phone: input.customerPhone,
        notes: input.customerNotes || "",
      },
      destinationCountry: input.destinationCountry,
      destinationCode: input.destinationCode ?? null,
      shippingMethodCode,
      shippingMethodLabel,
      shippingCharge:
        shippingCostAmount != null && shippingCostCurrency != null
          ? { amount: shippingCostAmount, currency: shippingCostCurrency }
          : null,
      packagingCharge: null,
      coupon: coupon
        ? {
            code: coupon.code,
            discount,
            freeShipping: coupon.freeShipping,
            total: Math.round((subtotal - (coupon.freeShipping ? 0 : discount)) * 100) / 100,
          }
        : null,
      createdAt: createdAt.toISOString(),
    };

    let handoffMessageText: string | null = null;
    let whatsAppDeepLink: string | null = null;
    let handoffPreparedAt: Date | null = null;

    if (status === "ready_for_handoff") {
      const prepared = await prepareWhatsAppHandoff(handoffPayload);
      handoffMessageText = prepared.messageText;
      whatsAppDeepLink = prepared.deepLink;
      handoffPreparedAt = createdAt;
    }

    let returnPolicySnapshot: Prisma.InputJsonValue | undefined;
    try {
      const { loadReturnPolicyBundle } = await import("@/lib/returns/ensure");
      const { buildPurchaseSnapshot } = await import("@/lib/returns/policy");
      const bundle = await loadReturnPolicyBundle();
      returnPolicySnapshot = buildPurchaseSnapshot({
        enabled: bundle.enabled,
        copy: bundle.copy,
        tiers: bundle.tiers,
        lines: resolvedLines.map((l) => ({
          productId: l.productId,
          unitPriceUsd: l.unitPriceSnapshot,
          returnsExcluded: Boolean(byId.get(l.productId)?.returnsExcluded),
        })),
      }) as unknown as Prisma.InputJsonValue;
    } catch {
      returnPolicySnapshot = undefined;
    }

    try {
      request = await prisma.retailRequest.create({
        data: {
          reference,
          locale: input.locale,
          status,
          customerName: input.customerName,
          customerPhone: input.customerPhone,
          customerNotes: input.customerNotes || "",
          destinationCountry: input.destinationCountry,
          destinationCode: input.destinationCode ?? null,
          destinationArea: input.destinationArea?.trim() || null,
          shippingMethodCode,
          shippingMethodLabel,
          shippingCostAmount,
          shippingCostCurrency,
          shippingWeightKg,
          shippingQuoteSnapshot,
          whatsappShippingOptIn: Boolean(input.whatsappShippingOptIn),
          subtotal,
          currency,
          couponCode: coupon?.code ?? null,
          couponCampaignId: coupon?.campaignId ?? null,
          discountAmount: coupon ? discount : null,
          couponFreeShipping: coupon?.freeShipping ?? false,
          handoffPayloadJson: JSON.stringify(handoffPayload),
          handoffMessageText,
          whatsAppDeepLink,
          handoffPreparedAt,
          idempotencyKey: input.idempotencyKey ?? null,
          publicToken: newOrderToken(),
          etaMinDays: methodEta?.etaMinDays ?? null,
          etaMaxDays: methodEta?.etaMaxDays ?? null,
          customerId,
          returnPolicySnapshot,
          stockHoldUntil: await holdDeadline(),
          lines: {
            create: resolvedLines.map((l) => ({
              productId: l.productId,
              productNameAr: l.productNameAr,
              productNameEn: l.productNameEn,
              quantity: l.quantity,
              unitPriceSnapshot: l.unitPriceSnapshot,
              lineTotal: l.lineTotal,
              currency: l.currency,
            })),
          },
          handoffEvents:
            status === "ready_for_handoff"
              ? {
                  create: {
                    eventType: "prepared",
                    fromStatus: null,
                    toStatus: status,
                    actor: "customer",
                    note: "Initial handoff prepared from storefront",
                  },
                }
              : undefined,
        },
        include: { lines: true },
      });
      break;
    } catch (e) {
      const isUniqueViolation =
        typeof e === "object" &&
        e !== null &&
        (e as { code?: string }).code === "P2002";
      const target = (e as { meta?: { target?: unknown } })?.meta?.target;
      const targetsReference =
        Array.isArray(target) && target.includes("reference");

      // Concurrent duplicate submit lost the idempotency-key race: return
      // the winner instead of erroring the retrying client.
      if (input.idempotencyKey && isUniqueViolation && !targetsReference) {
        const winner = await prisma.retailRequest.findUnique({
          where: { idempotencyKey: input.idempotencyKey },
          include: { lines: true },
        });
        if (winner) {
          if (customerWasCreated) {
            await prisma.customer
              .delete({ where: { id: customerId } })
              .catch(() => {});
          }
          await releaseStock(reservedStock);
          await undoCoupon();
          request = winner;
          break;
        }
      }

      if (isUniqueViolation && targetsReference && attempt < MAX_REFERENCE_ATTEMPTS) {
        continue; // draw a new reference and retry
      }
      await releaseStock(reservedStock);
      await undoCoupon();
      if (customerWasCreated) {
        await prisma.customer
          .delete({ where: { id: customerId } })
          .catch(() => {});
      }
      throw e;
    }
  }

  if (coupon && request && request.couponCode === coupon.code) {
    await attachReservation(coupon.redemptionId, request.id);
  }

  if (!request) {
    // Unreachable in practice (the loop always either returns or throws),
    // but keeps this function's return type honest for TypeScript.
    throw new Error("RETAIL_REQUEST_CREATE_FAILED");
  }

  if (input.shippingInquiry) {
    await prisma.shippingInquiry.create({
      data: {
        destination: input.destinationCountry,
        countryCode: input.destinationCode ?? null,
        contactName: input.customerName,
        contactPhone: input.customerPhone,
        notes: input.customerNotes || "",
        audience: "CUSTOMER",
        status: "NEW",
        itemsJson: resolvedLines.map((l) => ({
          productId: l.productId,
          qty: l.quantity,
          reference: request.reference,
        })),
      },
    });
  }

  return { request, handoffPayload: parsePayload(request.handoffPayloadJson) };
}

export async function markRetailHandoffOpened(input: {
  requestId: string;
  actor: "customer" | "admin";
  actorAdminId?: string | null;
}) {
  const request = await prisma.retailRequest.findUnique({
    where: { id: input.requestId },
  });
  if (!request) throw new Error("REQUEST_NOT_FOUND");
  if (!isRetailRequestStatus(request.status)) {
    throw new Error("INVALID_STATUS");
  }

  const from = request.status;
  const now = new Date();

  // Opening again on a non-terminal request is allowed (retrigger path).
  // Status only advances when currently ready_for_handoff.
  let to: RetailRequestStatus = from;
  if (from === "ready_for_handoff") {
    to = "handoff_opened";
  } else if (from === "completed" || from === "cancelled") {
    throw new Error("HANDOFF_OPEN_NOT_ALLOWED");
  } else if (
    from !== "handoff_opened" &&
    from !== "in_follow_up" &&
    from !== "draft"
  ) {
    throw new Error("HANDOFF_OPEN_NOT_ALLOWED");
  }

  if (from === "draft") {
    throw new Error("HANDOFF_NOT_PREPARED");
  }

  const updated = await prisma.retailRequest.update({
    where: { id: request.id },
    data: {
      status: to,
      handoffOpenedAt: request.handoffOpenedAt ?? now,
      handoffEvents: {
        create: {
          eventType: "opened",
          fromStatus: from,
          toStatus: to,
          actor: input.actor,
          actorAdminId: input.actorAdminId ?? null,
          note:
            from === to
              ? "فُتح رابط التحويل مجدداً (الطلب نفسه)"
              : "فُتح رابط التحويل",
        },
      },
    },
  });

  return updated;
}

export async function transitionRetailRequestStatus(input: {
  requestId: string;
  toStatus: RetailRequestStatus;
  actorAdminId: string;
  note?: string;
}) {
  const request = await prisma.retailRequest.findUnique({
    where: { id: input.requestId },
  });
  if (!request) throw new Error("REQUEST_NOT_FOUND");
  if (!isRetailRequestStatus(request.status)) {
    throw new Error("INVALID_STATUS");
  }

  const from = request.status;
  if (!canTransitionRetailRequest(from, input.toStatus)) {
    throw new Error("INVALID_TRANSITION");
  }

  // The shipment and the money must agree with how the request ends.
  if (input.toStatus === "completed" || input.toStatus === "cancelled") {
    const open = await prisma.shipment.findFirst({
      where: { retailRequestId: request.id, status: { notIn: ["DELIVERED", "RETURNED", "CANCELLED", "FAILED"] } },
      select: { id: true },
    });
    if (open) throw new Error("SHIPMENT_OPEN");
  }
  if (input.toStatus === "completed" && request.paymentMode && !request.paymentConfirmedAt) {
    throw new Error("PAYMENT_NOT_CONFIRMED");
  }
  const moved = await prisma.retailRequest.updateMany({
    where: { id: request.id, status: from },
    data: { status: input.toStatus, ...(input.toStatus === "cancelled" ? refundOwed(request) : {}) },
  });
  if (moved.count !== 1) throw new Error("INVALID_TRANSITION");

  if (input.toStatus === "cancelled") {
    await giveBackRetail(request.id);
    await releaseRedemption({ retailRequestId: request.id }, "request cancelled");
  }
  if (input.toStatus === "completed") await confirmRedemption(request.id);

  return prisma.retailRequest.update({
    where: { id: request.id },
    data: {
      status: input.toStatus,
      handoffEvents: {
        create: {
          eventType: "status_changed",
          fromStatus: from,
          toStatus: input.toStatus,
          actor: "admin",
          actorAdminId: input.actorAdminId,
          note: input.note ?? null,
        },
      },
    },
  });
}

/**
 * Regenerate stored message + wa.me link on the same RetailRequest.
 * Does not create a duplicate request.
 */
export async function retriggerRetailHandoff(input: {
  requestId: string;
  actorAdminId: string;
}) {
  assertNoWhatsAppBusinessApiSend();

  const request = await prisma.retailRequest.findUnique({
    where: { id: input.requestId },
  });
  if (!request) throw new Error("REQUEST_NOT_FOUND");
  if (!isRetailRequestStatus(request.status)) {
    throw new Error("INVALID_STATUS");
  }
  if (request.status === "completed" || request.status === "cancelled") {
    throw new Error("HANDOFF_RETRIGGER_NOT_ALLOWED");
  }
  if (request.status === "draft") {
    throw new Error("HANDOFF_NOT_PREPARED");
  }

  const payload = parsePayload(request.handoffPayloadJson);
  payload.status = request.status;
  const prepared = await prepareWhatsAppHandoff(payload);
  const now = new Date();

  return prisma.retailRequest.update({
    where: { id: request.id },
    data: {
      handoffPayloadJson: JSON.stringify(payload),
      handoffMessageText: prepared.messageText,
      whatsAppDeepLink: prepared.deepLink,
      handoffPreparedAt: now,
      handoffEvents: {
        create: {
          eventType: "retriggered",
          fromStatus: request.status,
          toStatus: request.status,
          actor: "admin",
          actorAdminId: input.actorAdminId,
          note: "Handoff message/deep link regenerated (same request)",
        },
      },
    },
  });
}

export async function getDashboardCounts() {
  const [
    published,
    draft,
    unavailable,
    requests,
    draftRequests,
    readyRequests,
    handoffOpenedRequests,
    inFollowUpRequests,
    recentRequests,
  ] = await Promise.all([
    prisma.product.count({ where: { status: "published" } }),
    prisma.product.count({ where: { status: "draft" } }),
    prisma.product.count({ where: { availability: "unavailable" } }),
    prisma.retailRequest.count(),
    prisma.retailRequest.count({ where: { status: "draft" } }),
    prisma.retailRequest.count({ where: { status: "ready_for_handoff" } }),
    prisma.retailRequest.count({ where: { status: "handoff_opened" } }),
    prisma.retailRequest.count({ where: { status: "in_follow_up" } }),
    prisma.retailRequest.findMany({
      orderBy: { createdAt: "desc" },
      take: 8,
      select: {
        id: true,
        reference: true,
        status: true,
        customerName: true,
        createdAt: true,
        subtotal: true,
        currency: true,
      },
    }),
  ]);

  return {
    published,
    draft,
    unavailable,
    requests,
    draftRequests,
    readyRequests,
    handoffOpenedRequests,
    inFollowUpRequests,
    recentRequests,
  };
}
