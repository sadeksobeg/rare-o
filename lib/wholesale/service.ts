import { refundOwed } from "@/lib/refunds";
import { randomBytes, randomInt } from "node:crypto";
import { giveBackWholesale, holdDeadline, releaseExpiredHolds } from "@/lib/inventory/hold";
import { releaseOfferStock, releaseStock, reserveOfferStock, reserveStock } from "@/lib/inventory/stock";
import { uiVisibleWholesaleWhere } from "@/lib/admin/ui-hidden";
import { prisma } from "@/lib/db/prisma";
import { publishInboxEvent } from "@/lib/whatsapp/messaging/inbox-events";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { notifyTrader } from "@/lib/trader/notifications";
import {
  buildQuoteSnapshot,
  quote,
} from "@/lib/shipping/engine";
import {
  WHOLESALE_QTY_TECHNICAL_MAX,
  wholesalePhase,
  canTransitionWholesale,
  isOpenWholesaleStatus,
  isWholesaleRequestMode,
  isWholesaleStatus,
  type WholesaleRequestMode,
  type WholesaleStatus,
} from "@/lib/wholesale/constants";

/**
 * Builds and persists the WhatsApp handoff for a just-confirmed wholesale
 * request. Best-effort: a missing WHATSAPP_BUSINESS_E164 must not block the
 * status transition that already committed — the request stays "confirmed"
 * and an admin can still reach the trader directly; this only skips the
 * prefilled deep link.
 */
async function prepareWholesaleHandoffForRequest(
  requestId: string,
  locale: "ar" | "en"
): Promise<void> {
  try {
    const request = await prisma.wholesaleRequest.findUnique({
      where: { id: requestId },
      include: {
        lines: true,
        trader: { select: { displayName: true, companyName: true, phone: true } },
      },
    });
    if (!request) return;

    const { buildWholesaleHandoffMessage, prepareWholesaleHandoff } =
      await import("@/lib/whatsapp/wholesale-handoff");

    const messageText = buildWholesaleHandoffMessage({
      locale,
      reference: request.reference,
      requestMode: request.requestMode as WholesaleRequestMode,
      traderName: request.trader.displayName,
      traderCompany: request.trader.companyName,
      traderPhone: request.trader.phone,
      lines: request.lines.map((l) => ({
        nameAr: l.productNameAr,
        nameEn: l.productNameEn,
        quantity: l.quantity,
        unitPrice:
          l.quotedUnitPrice != null
            ? Number(l.quotedUnitPrice)
            : l.proposedUnitPrice != null
              ? Number(l.proposedUnitPrice)
              : null,
        currency: l.currency,
      })),
      quoteMessage: request.quoteMessage,
      destinationCountry: request.destinationCountry,
      shippingMethodLabel: request.shippingMethodLabel,
      shippingCost:
        request.shippingCostAmount != null && request.shippingCostCurrency
          ? {
              amount: Number(request.shippingCostAmount),
              currency: request.shippingCostCurrency,
            }
          : null,
      traderNotes: request.traderNotes,
    });

    const prepared = await prepareWholesaleHandoff(messageText);
    await prisma.wholesaleRequest.update({
      where: { id: request.id },
      data: {
        handoffMessageText: prepared.messageText,
        whatsAppDeepLink: prepared.deepLink,
        handoffPreparedAt: new Date(),
      },
    });
  } catch (err) {
    console.error(
      "[wholesale] handoff preparation failed (status transition already committed):",
      err instanceof Error ? err.message : err
    );
  }
}

const REFERENCE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

/** WH-YYYY-XXXXXX — 6 unguessable characters (the old 4-digit form collided in practice). */
function buildReference(now = new Date()): string {
  const y = now.getUTCFullYear();
  let code = "";
  for (let i = 0; i < 6; i += 1) code += REFERENCE_ALPHABET[randomInt(REFERENCE_ALPHABET.length)];
  return `WH-${y}-${code}`;
}

export type WholesaleLineInput = {
  productId: string;
  quantity: number;
  /** Required when requestMode is propose_price */
  proposedUnitPrice?: number | null;
  currency?: string | null;
};

export type CreateWholesaleRequestInput = {
  /** Always from authenticated session — never from client as auth source */
  traderId: string;
  requestMode: WholesaleRequestMode;
  traderNotes?: string;
  lines: WholesaleLineInput[];
  destinationCountry?: string | null;
  destinationCode?: string | null;
  destinationArea?: string | null;
  shippingMethodCode?: string | null;
  shippingMethodLabel?: string | null;
};

export function isWholesaleEligibleProduct(product: {
  status: string;
  wholesaleEligible: boolean;
}): boolean {
  return product.status === "published" && product.wholesaleEligible === true;
}

export async function listWholesaleEligibleProducts() {
  return prisma.product.findMany({
    where: { status: "published", wholesaleEligible: true },
    orderBy: { nameEn: "asc" },
    select: {
      id: true,
      slug: true,
      nameAr: true,
      nameEn: true,
      currency: true,
      retailPrice: true,
      stockQuantity: true,
      stockOffer: true,
      wholesaleFromOffer: true,
      category: { select: { nameEn: true, nameAr: true, slug: true } },
      images: {
        orderBy: { sortOrder: "asc" },
        take: 1,
        select: { path: true, altAr: true, altEn: true },
      },
    },
  });
}

export async function createWholesaleRequest(input: CreateWholesaleRequestInput) {
  if (!isWholesaleRequestMode(input.requestMode)) {
    throw new Error("INVALID_REQUEST_MODE");
  }
  if (!input.lines.length) throw new Error("LINES_REQUIRED");

  const productIds = input.lines.map((l) => l.productId);
  const products = await prisma.product.findMany({
    where: { id: { in: productIds } },
  });
  const byId = new Map(products.map((p) => [p.id, p]));

  const resolved: Array<{
    productId: string;
    productNameAr: string;
    productNameEn: string;
    productSlugSnapshot: string;
    quantity: number;
    proposedUnitPrice: number | null;
    currency: string | null;
    catalogRetailPriceSnapshot: number | null;
    catalogCurrencySnapshot: string | null;
  }> = [];

  for (const line of input.lines) {
    if (
      !Number.isInteger(line.quantity) ||
      line.quantity < 1 ||
      line.quantity > WHOLESALE_QTY_TECHNICAL_MAX
    ) {
      throw new Error("INVALID_QUANTITY");
    }
    const product = byId.get(line.productId);
    if (!product) throw new Error("PRODUCT_NOT_FOUND");
    // Re-validate eligibility server-side at submission
    if (!isWholesaleEligibleProduct(product)) {
      throw new Error("PRODUCT_NOT_WHOLESALE_ELIGIBLE");
    }

    let proposedUnitPrice: number | null = null;
    let currency: string | null = null;

    if (input.requestMode === "propose_price") {
      if (
        line.proposedUnitPrice == null ||
        Number.isNaN(line.proposedUnitPrice) ||
        line.proposedUnitPrice < 0
      ) {
        throw new Error("PROPOSED_PRICE_REQUIRED");
      }
      if (!line.currency) throw new Error("CURRENCY_REQUIRED");
      proposedUnitPrice = line.proposedUnitPrice;
      currency = line.currency.trim().toUpperCase();
    } else {
      // request_quote: do not invent wholesale pricing
      proposedUnitPrice = null;
      currency = null;
    }

    resolved.push({
      productId: product.id,
      productNameAr: product.nameAr,
      productNameEn: product.nameEn,
      productSlugSnapshot: product.slug,
      quantity: line.quantity,
      proposedUnitPrice,
      currency,
      catalogRetailPriceSnapshot:
        product.retailPrice != null ? Number(product.retailPrice) : null,
      catalogCurrencySnapshot: product.currency ?? null,
    });
  }

  const reference = buildReference();
  const status: WholesaleStatus = "submitted";

  const declaredValue = resolved.reduce((sum, l) => {
    if (l.proposedUnitPrice == null) return sum;
    return sum + l.proposedUnitPrice * l.quantity;
  }, 0);
  const quoteResult = input.destinationCode
    ? await quote({
        destinationCode: input.destinationCode,
        items: resolved.map((l) => ({
          productId: l.productId,
          qty: l.quantity,
        })),
        declaredValue: declaredValue > 0 ? declaredValue : null,
        audience: "TRADER",
      })
    : null;
  const shippingWeightKg = quoteResult?.weightKg ?? null;
  let shippingMethodCode: string | null = null;
  let shippingMethodLabel: string | null = null;
  let shippingCostAmount: number | null = null;
  let shippingCostCurrency: string | null = null;
  let shippingQuoteSnapshot: ReturnType<typeof buildQuoteSnapshot> | undefined;

  if (input.destinationCode && input.shippingMethodCode) {
    const match = quoteResult?.methods.find(
      (m) => m.methodCode === input.shippingMethodCode
    );
    if (!match) throw new Error("SHIPPING_METHOD_NOT_AVAILABLE");
    shippingMethodCode = match.methodCode;
    shippingMethodLabel =
      input.shippingMethodLabel?.trim() || match.labelAr;
    shippingCostAmount = match.price.total;
    shippingCostCurrency = match.price.currency;
    shippingQuoteSnapshot = buildQuoteSnapshot(quoteResult!, shippingMethodCode);
  } else if (quoteResult) {
    shippingQuoteSnapshot = buildQuoteSnapshot(quoteResult, null);
  }

  await releaseExpiredHolds();
  // A piece the admin gave a wholesale-offer quantity sells from that pile.
  // Every other piece keeps the earlier rule and sells from retail.
  const modes = await prisma.product.findMany({
    where: { id: { in: resolved.map((l) => l.productId) } },
    select: { id: true, wholesaleFromOffer: true },
  });
  const offerIds = new Set(modes.filter((m) => m.wholesaleFromOffer).map((m) => m.id));
  const asStock = (l: (typeof resolved)[number]) => ({ productId: l.productId, quantity: l.quantity });
  const reservedOffer = await reserveOfferStock(resolved.filter((l) => offerIds.has(l.productId)).map(asStock));
  let reservedRetail: Awaited<ReturnType<typeof reserveStock>>;
  try {
    reservedRetail = await reserveStock(resolved.filter((l) => !offerIds.has(l.productId)).map(asStock));
  } catch (e) {
    await releaseOfferStock(reservedOffer);
    throw e;
  }
  const releaseReserved = async () => {
    await releaseOfferStock(reservedOffer);
    await releaseStock(reservedRetail);
  };
  const stockHoldUntil = await holdDeadline();
  const offerTaken = new Set(reservedOffer.map((l) => l.productId));
  const retailTaken = new Set(reservedRetail.map((l) => l.productId));

  const createOnce = (reference: string) =>
    prisma.wholesaleRequest.create({
    data: {
      reference,
      traderId: input.traderId,
      requestMode: input.requestMode,
      status,
      traderNotes: input.traderNotes?.trim() || "",
      stockHoldUntil,
      destinationCountry: input.destinationCountry?.trim() || null,
      destinationCode: input.destinationCode?.trim() || null,
      destinationArea: input.destinationArea?.trim() || null,
      shippingMethodCode,
      shippingMethodLabel,
      shippingCostAmount,
      shippingCostCurrency,
      shippingWeightKg,
      shippingQuoteSnapshot,
      lines: {
        create: resolved.map((l) => ({
          productId: l.productId,
          productNameAr: l.productNameAr,
          productNameEn: l.productNameEn,
          productSlugSnapshot: l.productSlugSnapshot,
          quantity: l.quantity,
          proposedUnitPrice: l.proposedUnitPrice,
          quotedUnitPrice: null,
          currency: l.currency,
          catalogRetailPriceSnapshot: l.catalogRetailPriceSnapshot,
          catalogCurrencySnapshot: l.catalogCurrencySnapshot,
          stockPool: offerTaken.has(l.productId) ? "offer" : retailTaken.has(l.productId) ? "retail" : "none",
        })),
      },
      events: {
        create: {
          eventType: "submitted",
          fromStatus: null,
          toStatus: status,
          actorRole: "trader",
          actorTraderId: input.traderId,
          note: null,
        },
      },
    },
    include: { lines: true },
  });

  let lastErr: unknown;
  for (let attempt = 0; attempt < 5; attempt += 1) {
    try {
      const created = await createOnce(attempt === 0 ? reference : buildReference());
      void publishInboxEvent("conversation.updated", {
        kind: "wholesale_submitted",
        domain: "wholesale",
        requestId: created.id,
        title: created.reference,
      });
      return created;
    } catch (e) {
      if ((e as { code?: string }).code !== "P2002") {
        await releaseReserved();
        throw e;
      }
      lastErr = e;
    }
  }
  await releaseReserved();
  throw lastErr;
}

/** Cancelled / declined wholesale requests give their pieces back. */
async function releaseWholesaleStock(requestId: string): Promise<void> {
  await giveBackWholesale(requestId);
}

export async function markWholesaleHandoffOpened(input: {
  requestId: string;
  traderId: string;
}) {
  const request = await prisma.wholesaleRequest.findFirst({
    where: { id: input.requestId, traderId: input.traderId },
  });
  if (!request) throw new Error("REQUEST_NOT_FOUND");
  if (request.handoffOpenedAt) return request;
  return prisma.wholesaleRequest.update({
    where: { id: input.requestId },
    data: { handoffOpenedAt: new Date() },
  });
}

/** Ownership-scoped fetch — prevents IDOR */
export async function getWholesaleRequestForTrader(
  requestId: string,
  traderId: string
) {
  const request = await prisma.wholesaleRequest.findFirst({
    where: { id: requestId, traderId },
    include: {
      lines: true,
      events: { orderBy: { createdAt: "asc" } },
      trader: {
        select: {
          id: true,
          email: true,
          displayName: true,
          companyName: true,
          phone: true,
        },
      },
    },
  });
  if (!request) throw new Error("REQUEST_NOT_FOUND");
  return request;
}

export async function listWholesaleRequestsForTrader(traderId: string) {
  // Trader always sees their own requests. Admin lists keep uiVisibleWholesaleWhere().
  return prisma.wholesaleRequest.findMany({
    where: { traderId },
    orderBy: { updatedAt: "desc" },
    include: {
      lines: true,
      _count: { select: { lines: true, events: true } },
    },
  });
}

export async function getWholesaleRequestForAdmin(requestId: string) {
  const request = await prisma.wholesaleRequest.findUnique({
    where: { id: requestId },
    include: {
      lines: true,
      events: { orderBy: { createdAt: "asc" } },
      trader: true,
    },
  });
  if (!request) throw new Error("REQUEST_NOT_FOUND");
  return request;
}

export async function listWholesaleRequestsForAdmin() {
  return prisma.wholesaleRequest.findMany({
    where: uiVisibleWholesaleWhere(),
    orderBy: { updatedAt: "desc" },
    take: 200,
    include: {
      trader: {
        select: { id: true, email: true, displayName: true, companyName: true },
      },
      _count: { select: { lines: true } },
    },
  });
}

export async function adminTransitionWholesaleStatus(input: {
  requestId: string;
  toStatus: WholesaleStatus;
  actorAdminId: string;
  note?: string;
  locale?: "ar" | "en";
}) {
  const request = await prisma.wholesaleRequest.findUnique({
    where: { id: input.requestId },
  });
  if (!request) throw new Error("REQUEST_NOT_FOUND");
  if (!isWholesaleStatus(request.status)) throw new Error("INVALID_STATUS");
  if (!canTransitionWholesale(request.status, input.toStatus)) {
    throw new Error("INVALID_TRANSITION");
  }

  // Confirming from under_review without quote is only for propose_price
  if (
    input.toStatus === "confirmed" &&
    request.status === "under_review" &&
    request.requestMode === "request_quote"
  ) {
    throw new Error("QUOTE_REQUIRED_BEFORE_CONFIRM");
  }

  // Only the trader can accept a quotation — the admin must not confirm over their head.
  if (input.toStatus === "confirmed" && request.status === "quote_provided") {
    throw new Error("TRADER_MUST_ACCEPT");
  }
  // Completion needs every step behind it: trader confirmation, payment, shipment.
  if (input.toStatus === "completed") {
    const phase = wholesalePhase(request);
    if (phase !== "ready_to_complete") throw new Error(`NOT_READY:${phase}`);
  }

  const now = new Date();
  const data: {
    status: WholesaleStatus;
    confirmedAt?: Date;
    completedAt?: Date;
    cancelledAt?: Date;
  } = { status: input.toStatus };

  if (input.toStatus === "confirmed") data.confirmedAt = now;
  if (input.toStatus === "completed") data.completedAt = now;
  if (input.toStatus === "cancelled") data.cancelledAt = now;

  if (input.toStatus === "cancelled") {
    Object.assign(data, refundOwed(request));
    // Claimed first, so stock is given back once however many times it is pressed.
    const claimed = await prisma.wholesaleRequest.updateMany({
      where: { id: request.id, status: request.status },
      data: { status: "cancelled" },
    });
    if (claimed.count !== 1) throw new Error("INVALID_TRANSITION");
  }
  const updated = await prisma.wholesaleRequest.update({
    where: { id: request.id },
    data: {
      ...data,
      events: {
        create: {
          eventType: "status_changed",
          fromStatus: request.status,
          toStatus: input.toStatus,
          actorRole: "admin",
          actorAdminId: input.actorAdminId,
          note: input.note ?? null,
        },
      },
    },
    include: { lines: true, events: { orderBy: { createdAt: "asc" } } },
  });

  if (input.toStatus === "cancelled") await releaseWholesaleStock(updated.id);
  if (input.toStatus === "confirmed") {
    await prepareWholesaleHandoffForRequest(updated.id, input.locale ?? "ar");
  }

  const statusAr =
    getDictionary("ar").trader.wholesaleStatus[input.toStatus] ?? input.toStatus;
  const statusEn =
    getDictionary("en").trader.wholesaleStatus[input.toStatus] ?? input.toStatus;
  await notifyTrader({
    traderId: updated.traderId,
    domain: "wholesale",
    titleAr: `تحديث طلب جملة · ${updated.reference}`,
    titleEn: `Wholesale update · ${updated.reference}`,
    bodyAr: `طلب الجملة أصبح: ${statusAr}`,
    bodyEn: `Wholesale request is now ${statusEn}.`,
    href: `/trader/wholesale/${updated.id}`,
  });

  return updated;
}

export type QuoteLineInput = {
  lineId: string;
  quotedUnitPrice: number;
};

export async function adminProvideWholesaleQuote(input: {
  requestId: string;
  actorAdminId: string;
  quoteMessage?: string;
  quoteCurrency: string;
  lineQuotes: QuoteLineInput[];
}) {
  const request = await prisma.wholesaleRequest.findUnique({
    where: { id: input.requestId },
    include: { lines: true },
  });
  if (!request) throw new Error("REQUEST_NOT_FOUND");
  if (!isWholesaleStatus(request.status)) throw new Error("INVALID_STATUS");
  if (request.status !== "under_review" && request.status !== "submitted") {
    // Allow quote from submitted by first moving conceptually — or require under_review
    if (
      request.status !== "quote_provided" &&
      !canTransitionWholesale(request.status, "quote_provided")
    ) {
      throw new Error("QUOTE_NOT_ALLOWED");
    }
  }
  if (
    request.status !== "submitted" &&
    request.status !== "under_review" &&
    request.status !== "quote_provided"
  ) {
    throw new Error("QUOTE_NOT_ALLOWED");
  }

  const currency = input.quoteCurrency.trim().toUpperCase();
  if (!currency) throw new Error("CURRENCY_REQUIRED");

  const lineIds = new Set(request.lines.map((l) => l.id));
  if (!input.lineQuotes.length) throw new Error("LINE_QUOTES_REQUIRED");
  for (const q of input.lineQuotes) {
    if (!lineIds.has(q.lineId)) throw new Error("INVALID_LINE");
    if (q.quotedUnitPrice < 0 || Number.isNaN(q.quotedUnitPrice)) {
      throw new Error("INVALID_QUOTE_PRICE");
    }
  }

  const from = request.status;
  const to: WholesaleStatus = "quote_provided";
  const now = new Date();

  const updated = await prisma.$transaction(async (tx) => {
    for (const q of input.lineQuotes) {
      await tx.wholesaleRequestLine.update({
        where: { id: q.lineId },
        data: {
          quotedUnitPrice: q.quotedUnitPrice,
          currency: currency,
        },
      });
    }

    return tx.wholesaleRequest.update({
      where: { id: request.id },
      data: {
        status: to,
        quoteMessage: input.quoteMessage?.trim() || null,
        quoteCurrency: currency,
        quotedAt: now,
        quotedByAdminId: input.actorAdminId,
        events: {
          create: {
            eventType: "quote_provided",
            fromStatus: from,
            toStatus: to,
            actorRole: "admin",
            actorAdminId: input.actorAdminId,
            note: input.quoteMessage?.trim() || null,
          },
        },
      },
      include: {
        lines: true,
        events: { orderBy: { createdAt: "asc" } },
        trader: true,
      },
    });
  });

  await notifyTrader({
    traderId: updated.traderId,
    domain: "wholesale",
    titleAr: `عرض سعر جملة · ${updated.reference}`,
    titleEn: `Wholesale quote · ${updated.reference}`,
    bodyAr: "وصلك عرض سعر من الإدارة — راجع وردّ.",
    bodyEn: "Admin sent a wholesale quote — review and respond.",
    href: `/trader/wholesale/${updated.id}`,
  });

  return updated;
}

export async function traderRespondToWholesaleQuote(input: {
  requestId: string;
  traderId: string;
  accept: boolean;
  note?: string;
  locale?: "ar" | "en";
}) {
  const request = await prisma.wholesaleRequest.findFirst({
    where: { id: input.requestId, traderId: input.traderId },
  });
  if (!request) throw new Error("REQUEST_NOT_FOUND");
  if (request.status !== "quote_provided") {
    throw new Error("RESPONSE_NOT_ALLOWED");
  }

  // Decline returns to under_review so admin can close or send another quote.
  const to: WholesaleStatus = input.accept ? "confirmed" : "under_review";
  const now = new Date();

  const updated = await prisma.wholesaleRequest.update({
    where: { id: request.id },
    data: {
      status: to,
      traderResponseNote: input.note?.trim() || null,
      confirmedAt: input.accept ? now : undefined,
      // Decline keeps stock reserved and clears cancelledAt so admin can re-quote or close.
      cancelledAt: input.accept ? undefined : null,
      events: {
        create: {
          eventType: input.accept ? "trader_accepted" : "trader_declined",
          fromStatus: request.status,
          toStatus: to,
          actorRole: "trader",
          actorTraderId: input.traderId,
          note: input.note?.trim() || null,
        },
      },
    },
    include: { lines: true, events: { orderBy: { createdAt: "asc" } } },
  });

  if (input.accept && updated.status === "confirmed") {
    await prepareWholesaleHandoffForRequest(updated.id, input.locale ?? "ar");
  }

  void publishInboxEvent("conversation.updated", {
    kind: input.accept ? "wholesale_quote_accepted" : "wholesale_quote_declined",
    domain: "wholesale",
    requestId: updated.id,
    title: updated.reference,
  });
  return updated;
}

export async function traderCancelWholesaleRequest(input: {
  requestId: string;
  traderId: string;
  note?: string;
}) {
  const request = await prisma.wholesaleRequest.findFirst({
    where: { id: input.requestId, traderId: input.traderId },
  });
  if (!request) throw new Error("REQUEST_NOT_FOUND");
  if (!isWholesaleStatus(request.status)) throw new Error("INVALID_STATUS");
  const phase = wholesalePhase(request);
  // Until money has arrived the trader can step back.
  if (!["new", "review", "quoted", "awaiting_trader", "payment"].includes(phase)) {
    throw new Error("CANCEL_NOT_ALLOWED");
  }
  if (!isOpenWholesaleStatus(request.status)) {
    throw new Error("CANCEL_NOT_ALLOWED");
  }

  const now = new Date();
  const claimed = await prisma.wholesaleRequest.updateMany({
    where: { id: request.id, status: request.status, paymentConfirmedAt: null },
    data: { status: "cancelled", cancelledAt: now },
  });
  if (claimed.count !== 1) throw new Error("CANCEL_NOT_ALLOWED");
  await releaseWholesaleStock(request.id);
  void publishInboxEvent("conversation.updated", {
    kind: "wholesale_cancelled",
    domain: "wholesale",
    requestId: request.id,
    title: request.reference,
  });
  return prisma.wholesaleRequest.update({
    where: { id: request.id },
    data: {
      status: "cancelled",
      cancelledAt: now,
      events: {
        create: {
          eventType: "status_changed",
          fromStatus: request.status,
          toStatus: "cancelled",
          actorRole: "trader",
          actorTraderId: input.traderId,
          note: input.note?.trim() || "Cancelled by trader",
        },
      },
    },
  });
}

/** D37b / Appendix S 8.3 — admin sets carrier + tracking. */
export async function adminUpdateWholesaleShipping(input: {
  requestId: string;
  actorAdminId: string;
  carrier: string;
  trackingReference: string;
  shippedAt?: Date | null;
}) {
  const request = await prisma.wholesaleRequest.findUnique({
    where: { id: input.requestId },
  });
  if (!request) throw new Error("REQUEST_NOT_FOUND");

  const phase = wholesalePhase(request);
  if (phase !== "shipping" && phase !== "ready_to_complete") {
    throw new Error(`NOT_READY:${phase}`);
  }
  const carrier = input.carrier.trim();
  const trackingReference = input.trackingReference.trim();
  // Tracking number is optional (some carriers/hand deliveries have none).
  if (!carrier) {
    throw new Error("SHIPPING_FIELDS_REQUIRED");
  }

  const updated = await prisma.wholesaleRequest.update({
    where: { id: request.id },
    data: {
      carrier,
      trackingReference: trackingReference || null,
      shippedAt: input.shippedAt ?? new Date(),
      events: {
        create: {
          eventType: "status_changed",
          fromStatus: request.status,
          toStatus: request.status,
          actorRole: "admin",
          actorAdminId: input.actorAdminId,
          note: trackingReference ? `الشحن: ${carrier} — رقم التتبع ${trackingReference}` : `الشحن: ${carrier}`,
        },
      },
    },
    include: {
      lines: true,
      events: { orderBy: { createdAt: "asc" } },
      trader: true,
    },
  });

  try {
    const { syncShipmentFromRequest } = await import("@/lib/shipping/parent-sync");
    await syncShipmentFromRequest({ parent: "wholesale", parentId: updated.id, carrier, tracking: trackingReference, shipped: true, actor: "admin" });
  } catch (e) {
    console.error("[wholesale] shipment sync failed", e instanceof Error ? e.message : e);
  }

  await notifyTrader({
    traderId: updated.traderId,
    domain: "wholesale",
    titleAr: `تحديث شحن الجملة · ${updated.reference}`,
    titleEn: `Wholesale shipping update · ${updated.reference}`,
    bodyAr: trackingReference ? `الناقل ${carrier} — رقم التتبع ${trackingReference}` : `الناقل ${carrier}`,
    bodyEn: trackingReference ? `Carrier ${carrier} — tracking ${trackingReference}` : `Carrier ${carrier}`,
    href: `/trader/wholesale/${updated.id}`,
  });

  return updated;
}


// ---------------------------------------------------------------------------
// Phased fulfilment after "confirmed"
// ---------------------------------------------------------------------------

/** The trader's final confirmation of the order, by the channel they choose. */
export async function traderConfirmWholesale(input: {
  requestId: string;
  traderId: string;
  via: "platform" | "whatsapp";
}) {
  const request = await prisma.wholesaleRequest.findFirst({
    where: { id: input.requestId, traderId: input.traderId },
  });
  if (!request) throw new Error("REQUEST_NOT_FOUND");
  if (request.status !== "confirmed") throw new Error("RESPONSE_NOT_ALLOWED");
  if (request.traderConfirmedAt) return request; // idempotent
  const updated = await prisma.wholesaleRequest.update({
    where: { id: request.id },
    data: {
      traderConfirmedAt: new Date(),
      traderConfirmedVia: input.via,
      ...(input.via === "whatsapp" && !request.handoffOpenedAt ? { handoffOpenedAt: new Date() } : {}),
      events: {
        create: {
          eventType: "trader_confirmed",
          fromStatus: request.status,
          toStatus: request.status,
          actorRole: "trader",
          actorTraderId: input.traderId,
          note: input.via === "whatsapp" ? "via_whatsapp" : "via_platform",
        },
      },
    },
  });
  void publishInboxEvent("conversation.updated", {
    kind: input.via === "whatsapp" ? "wholesale_trader_confirmed_wa" : "wholesale_trader_confirmed",
    domain: "wholesale",
    requestId: updated.id,
    title: updated.reference,
  });
  return updated;
}

/** Issues (once) the unguessable invoice link and records that it was sent. */
export async function adminIssueWholesaleInvoice(input: { requestId: string; actorAdminId: string }) {
  const request = await prisma.wholesaleRequest.findUnique({ where: { id: input.requestId } });
  if (!request) throw new Error("REQUEST_NOT_FOUND");
  const phase = wholesalePhase(request);
  if (phase !== "payment" && phase !== "shipping" && phase !== "ready_to_complete") {
    throw new Error(`NOT_READY:${phase}`);
  }
  const { freezeInvoice } = await import("@/lib/invoices/service");
  await freezeInvoice("wholesale", request.id, input.actorAdminId);
  const token = request.invoiceToken ?? randomBytes(18).toString("base64url");
  const updated = await prisma.wholesaleRequest.update({
    where: { id: request.id },
    data: {
      invoiceToken: token,
      invoiceIssuedAt: request.invoiceIssuedAt ?? new Date(),
      events: {
        create: {
          eventType: "invoice_sent",
          fromStatus: request.status,
          toStatus: request.status,
          actorRole: "admin",
          actorAdminId: input.actorAdminId,
        },
      },
    },
    select: { id: true, reference: true, traderId: true, invoiceToken: true },
  });
  return updated;
}

/** Admin confirms the (offline) payment arrived. */
export async function adminConfirmWholesalePayment(input: { requestId: string; actorAdminId: string }) {
  const request = await prisma.wholesaleRequest.findUnique({ where: { id: input.requestId } });
  if (!request) throw new Error("REQUEST_NOT_FOUND");
  if (wholesalePhase(request) !== "payment") throw new Error(`NOT_READY:${wholesalePhase(request)}`);
  if (!request.invoiceIssuedAt) throw new Error("INVOICE_REQUIRED");
  const updated = await prisma.wholesaleRequest.update({
    where: { id: request.id },
    data: {
      paymentConfirmedAt: new Date(),
      paymentConfirmedByAdminId: input.actorAdminId,
      events: {
        create: {
          eventType: "payment_confirmed",
          fromStatus: request.status,
          toStatus: request.status,
          actorRole: "admin",
          actorAdminId: input.actorAdminId,
        },
      },
    },
  });
  await notifyTrader({
    traderId: updated.traderId,
    domain: "wholesale",
    titleAr: `تم استلام الدفعة · ${updated.reference}`,
    titleEn: `Payment received · ${updated.reference}`,
    bodyAr: "أكدت الإدارة استلام الدفعة وسنجهّز الشحن.",
    bodyEn: "We confirmed your payment and will prepare shipping.",
    href: `/trader/wholesale/${updated.id}`,
  });
  return updated;
}

/** Trader says they sent the payment (admin still confirms receipt). Idempotent. */
export async function traderClaimWholesalePayment(input: { requestId: string; traderId: string }) {
  const request = await prisma.wholesaleRequest.findFirst({
    where: { id: input.requestId, traderId: input.traderId },
  });
  if (!request) throw new Error("REQUEST_NOT_FOUND");
  if (wholesalePhase(request) !== "payment") throw new Error("RESPONSE_NOT_ALLOWED");
  const dup = await prisma.wholesaleRequestEvent.findFirst({
    where: { requestId: request.id, eventType: "trader_paid_claim" },
    select: { id: true },
  });
  if (dup) return request;
  await prisma.wholesaleRequestEvent.create({
    data: {
      requestId: request.id,
      eventType: "trader_paid_claim",
      fromStatus: request.status,
      toStatus: request.status,
      actorRole: "trader",
      actorTraderId: input.traderId,
    },
  });
  void publishInboxEvent("conversation.updated", {
    kind: "wholesale_paid_claim",
    domain: "wholesale",
    requestId: request.id,
    title: request.reference,
  });
  return request;
}

/** The trader says the goods arrived; the admin then completes the request. Idempotent. */
export async function traderConfirmWholesaleReceipt(input: { requestId: string; traderId: string }) {
  const request = await prisma.wholesaleRequest.findFirst({
    where: { id: input.requestId, traderId: input.traderId },
  });
  if (!request) throw new Error("REQUEST_NOT_FOUND");
  if (wholesalePhase(request) !== "ready_to_complete") throw new Error("RESPONSE_NOT_ALLOWED");
  if (request.receivedAt) return request;
  const updated = await prisma.wholesaleRequest.update({
    where: { id: request.id },
    data: {
      receivedAt: new Date(),
      events: {
        create: {
          eventType: "trader_received",
          fromStatus: request.status,
          toStatus: request.status,
          actorRole: "trader",
          actorTraderId: input.traderId,
        },
      },
    },
  });
  void publishInboxEvent("conversation.updated", {
    kind: "wholesale_received",
    domain: "wholesale",
    requestId: request.id,
    title: request.reference,
  });
  return updated;
}

/** Public invoice view model, keyed by the unguessable token. */
export async function getWholesaleInvoiceByToken(token: string) {
  if (!/^[A-Za-z0-9_-]{20,40}$/.test(token)) return null;
  return prisma.wholesaleRequest.findUnique({
    where: { invoiceToken: token },
    include: { lines: true, trader: { select: { displayName: true, companyName: true, email: true, phone: true } } },
  });
}
