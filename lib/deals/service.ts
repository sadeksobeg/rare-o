import { randomBytes, randomInt } from "node:crypto";
import { bothTexts } from "@/lib/messaging/compose";
import { publishInboxEvent } from "@/lib/whatsapp/messaging/inbox-events";
import { notifyTraderChannels, traderPortalUrl } from "@/lib/trader/notify-channels";
import { uiVisibleDealWhere } from "@/lib/admin/ui-hidden";
import { prisma } from "@/lib/db/prisma";
import { refundOwed } from "@/lib/refunds";
import { findCatalogDealConflicts } from "@/lib/deals/conflict";
import {
  DEAL_KINDS,
  isDealStatus,
  isOpenDealStatus,
  nextDealStatusForAction,
  dealPhase,
  type DealKind,
  type DealStatus,
  type NegotiationAction,
  type NegotiationActorRole,
} from "@/lib/deals/constants";
import { hashPassword } from "@/lib/auth/trader-session";
import { notifyTrader } from "@/lib/trader/notifications";

const REFERENCE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

/** DP-YYYY-XXXXXX — unguessable, collision-safe (the old 4-digit form had only 9000 values). */
function buildDealReference(now = new Date()): string {
  const y = now.getUTCFullYear();
  let code = "";
  for (let i = 0; i < 6; i += 1) code += REFERENCE_ALPHABET[randomInt(REFERENCE_ALPHABET.length)];
  return `DP-${y}-${code}`;
}

export type CreateTraderInput = {
  email: string;
  password: string;
  displayName: string;
  companyName?: string;
  phone?: string;
  adminNotes?: string;
};

export async function createTraderAccount(input: CreateTraderInput) {
  const email = input.email.trim().toLowerCase();
  const existing = await prisma.traderAccount.findUnique({ where: { email } });
  if (existing) throw new Error("TRADER_EMAIL_EXISTS");

  const passwordHash = await hashPassword(input.password);
  return prisma.traderAccount.create({
    data: {
      email,
      passwordHash,
      displayName: input.displayName.trim(),
      companyName: input.companyName?.trim() || "",
      phone: input.phone?.trim() || "",
      adminNotes: input.adminNotes?.trim() || "",
      status: "active",
      mustChangePassword: true,
    },
  });
}

/** Admin reset: new temp password, forces the change-password screen on next sign-in. */
export async function resetTraderAccountPassword(
  traderId: string,
  tempPassword: string
) {
  const passwordHash = await hashPassword(tempPassword);
  return prisma.traderAccount.update({
    where: { id: traderId },
    data: { passwordHash, mustChangePassword: true },
  });
}

export async function setTraderAccountStatus(
  traderId: string,
  status: "active" | "disabled"
) {
  return prisma.traderAccount.update({
    where: { id: traderId },
    data: { status },
  });
}

export type CreateDealInput = {
  /** Always from session — never from client body as source of truth */
  traderId: string;
  dealKind: DealKind;
  title: string;
  productId?: string | null;
  modelNumber?: string;
  /** Required — trader-stated price (payment-first, 2026-11-03) */
  proposedPrice: number;
  currency: string;
  quantity?: number | null;
  conditionsNotes?: string;
  message?: string;
  destinationCountry: string;
};

export async function createDealProposal(input: CreateDealInput) {
  if (!DEAL_KINDS.includes(input.dealKind)) {
    throw new Error("INVALID_DEAL_KIND");
  }
  const modelNumber = (input.modelNumber ?? "").trim(); // optional
  if (!Number.isFinite(input.proposedPrice) || input.proposedPrice <= 0) {
    throw new Error("PRICE_REQUIRED");
  }
  const currency = input.currency.trim().toUpperCase();
  if (!currency) throw new Error("CURRENCY_REQUIRED");
  const destinationCountry = input.destinationCountry.trim();
  if (destinationCountry.length < 2) throw new Error("COUNTRY_REQUIRED");

  let productId: string | null = null;
  let title = input.title.trim();
  if (input.dealKind === "catalog") {
    if (!input.productId) throw new Error("CATALOG_PRODUCT_REQUIRED");
    const product = await prisma.product.findUnique({
      where: { id: input.productId },
    });
    if (!product) throw new Error("PRODUCT_NOT_FOUND");
    productId = product.id;
    if (!title) title = (product.nameAr || product.nameEn || product.slug).slice(0, 200);
  } else {
    if (input.productId) throw new Error("NON_CATALOG_MUST_NOT_REFERENCE_PRODUCT");
    if (!title) throw new Error("TITLE_REQUIRED");
    productId = null;
  }
  if (!input.quantity || input.quantity < 1) throw new Error("QUANTITY_REQUIRED");

  const status: DealStatus = "proposed";

  const createOnce = (reference: string) =>
    prisma.dealProposal.create({
    data: {
      reference,
      traderId: input.traderId,
      dealKind: input.dealKind,
      title,
      productId,
      modelNumber,
      proposedPrice: input.proposedPrice,
      currency,
      quantity: input.quantity,
      conditionsNotes: input.conditionsNotes?.trim() || "",
      destinationCountry,
      status,
      entries: {
        create: {
          action: "propose",
          actorRole: "trader",
          actorTraderId: input.traderId,
          message: input.message?.trim() || input.conditionsNotes?.trim() || "",
          proposedPrice: input.proposedPrice,
          currency,
          quantity: input.quantity ?? null,
          conditionsNotes: input.conditionsNotes?.trim() || null,
        },
      },
    },
    select: { id: true, reference: true, status: true, productId: true },
  });

  let lastErr: unknown;
  for (let attempt = 0; attempt < 5; attempt += 1) {
    try {
      const created = await createOnce(buildDealReference());
      void publishInboxEvent("conversation.updated", {
        kind: "deal_proposed",
        domain: "deal",
        requestId: created.id,
        title: created.reference,
      });
      return created;
    } catch (e) {
      if ((e as { code?: string }).code !== "P2002") throw e;
      lastErr = e;
    }
  }
  throw lastErr;
}

export type AddNegotiationInput = {
  dealId: string;
  action: NegotiationAction;
  actorRole: NegotiationActorRole;
  actorTraderId?: string | null;
  actorAdminId?: string | null;
  message?: string;
  proposedPrice?: number | null;
  currency?: string | null;
  quantity?: number | null;
  conditionsNotes?: string | null;
};

/**
 * Append a negotiation entry and update deal status.
 * Ownership / admin checks must be done by the caller using session identity.
 */
export async function addNegotiationEntry(input: AddNegotiationInput) {
  if (input.action === "propose") {
    throw new Error("PROPOSE_ONLY_ON_CREATE");
  }

  const deal = await prisma.dealProposal.findUnique({
    where: { id: input.dealId },
  });
  if (!deal) throw new Error("DEAL_NOT_FOUND");
  if (!isDealStatus(deal.status)) throw new Error("INVALID_STATUS");
  if (!isOpenDealStatus(deal.status)) {
    throw new Error("DEAL_NOT_OPEN");
  }

  if (input.actorRole === "trader") {
    if (!input.actorTraderId || input.actorTraderId !== deal.traderId) {
      throw new Error("FORBIDDEN");
    }
  }

  // Turn-based: you can only accept the OTHER side's latest offer, never your own.
  if (input.action === "accept") {
    const lastOffer = await prisma.negotiationEntry.findFirst({
      where: { dealId: deal.id, action: { in: ["propose", "counter"] } },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      select: { actorRole: true },
    });
    if (lastOffer && lastOffer.actorRole === input.actorRole) {
      throw new Error("OWN_OFFER_CANNOT_ACCEPT");
    }
  }
  if (input.action === "counter") {
    const hasPrice = input.proposedPrice != null && Number(input.proposedPrice) > 0;
    const hasQty = input.quantity != null && Number(input.quantity) > 0;
    const hasNotes = Boolean(input.conditionsNotes?.trim());
    if (!hasPrice && !hasQty && !hasNotes) throw new Error("COUNTER_EMPTY");
  }

  const nextStatus = nextDealStatusForAction(deal.status, input.action);

  let conflictWarnings: Awaited<ReturnType<typeof findCatalogDealConflicts>> =
    [];
  if (
    input.action === "accept" &&
    input.actorRole === "admin" &&
    deal.dealKind === "catalog" &&
    deal.productId
  ) {
    conflictWarnings = await findCatalogDealConflicts({
      productId: deal.productId,
      excludeDealId: deal.id,
      otherThanTraderId: deal.traderId,
    });
  }

  const price =
    input.proposedPrice === undefined ? undefined : input.proposedPrice;
  const currency =
    input.currency === undefined
      ? undefined
      : input.currency?.trim().toUpperCase() || null;

  const updated = await prisma.$transaction(async (tx) => {
    await tx.negotiationEntry.create({
      data: {
        dealId: deal.id,
        action: input.action,
        actorRole: input.actorRole,
        actorTraderId: input.actorTraderId ?? null,
        actorAdminId: input.actorAdminId ?? null,
        message: input.message?.trim() || "",
        proposedPrice: price === undefined ? null : price,
        currency: currency === undefined ? null : currency,
        quantity: input.quantity === undefined ? null : input.quantity,
        conditionsNotes:
          input.conditionsNotes === undefined
            ? null
            : input.conditionsNotes?.trim() || null,
      },
    });

    const dealUpdate: {
      status: DealStatus;
      proposedPrice?: number | null;
      currency?: string | null;
      quantity?: number | null;
      conditionsNotes?: string;
      handoffMessageText?: string | null;
      whatsAppDeepLink?: string | null;
      handoffPreparedAt?: Date | null;
    } = { status: nextStatus };

    // A counter-offer can change the price, quantity and terms; the other side must accept it.
    if (input.action === "counter") {
      if (price != null && Number(price) > 0) {
        dealUpdate.proposedPrice = Number(price);
        if (currency) dealUpdate.currency = currency;
      }
      if (input.quantity != null) dealUpdate.quantity = input.quantity;
      if (input.conditionsNotes !== undefined) {
        dealUpdate.conditionsNotes = input.conditionsNotes?.trim() || "";
      }
    }

    return tx.dealProposal.update({
      where: { id: deal.id },
      data: dealUpdate,
      select: {
        id: true,
        status: true,
        proposedPrice: true,
        currency: true,
        quantity: true,
        traderId: true,
        reference: true,
        title: true,
        modelNumber: true,
      },
    });
  });

  // After accept → prepare WhatsApp payment handoff on the deal row.
  if (input.action === "accept" && updated.status === "awaiting_payment") {
    try {
      const trader = await prisma.traderAccount.findUnique({
        where: { id: updated.traderId },
        select: { displayName: true, email: true },
      });
      const {
        buildDealPaymentHandoffMessage,
        preparePaymentHandoff,
      } = await import("@/lib/whatsapp/payment-handoff");
      const priceStr =
        updated.proposedPrice != null ? String(updated.proposedPrice) : "—";
      const messageText = buildDealPaymentHandoffMessage({
        locale: "ar",
        reference: updated.reference,
        title: updated.title,
        modelNumber: updated.modelNumber ?? "",
        price: priceStr,
        currency: updated.currency ?? "USD",
        traderName: trader?.displayName || trader?.email || "",
      });
      const prepared = await preparePaymentHandoff(messageText);
      await prisma.dealProposal.update({
        where: { id: updated.id },
        data: {
          handoffMessageText: prepared.messageText,
          whatsAppDeepLink: prepared.deepLink,
          handoffPreparedAt: new Date(),
        },
      });
    } catch {
      /* E164 missing — status still awaiting_payment */
    }
  }

  // Live toast for the admin team when the trader acts.
  if (input.actorRole === "trader") {
    void publishInboxEvent("conversation.updated", {
      kind:
        input.action === "accept"
          ? "deal_trader_accepted"
          : input.action === "reject"
            ? "deal_trader_rejected"
            : input.action === "close"
              ? "deal_trader_closed"
              : "deal_trader_reply",
      domain: "deal",
      requestId: updated.id,
      title: updated.reference,
    });
  }

  // Notify the trader when admin acts (status center — §3.4).
  if (input.actorRole === "admin") {
    const actionLabelAr =
      input.action === "accept"
        ? "تم قبول شروط صفقتك — بانتظار الدفع"
        : input.action === "reject"
          ? "تم رفض الصفقة"
          : input.action === "close"
            ? "تم إغلاق الصفقة"
            : input.action === "counter"
              ? "ردّ جديد من الإدارة على صفقتك"
              : "تحديث على صفقتك";
    const actionLabelEn =
      input.action === "accept"
        ? "Terms accepted — awaiting payment"
        : input.action === "reject"
          ? "Deal rejected"
          : input.action === "close"
            ? "Deal closed"
            : input.action === "counter"
              ? "Admin reply (price unchanged)"
              : "Deal update";
    const rejectReason =
      input.action === "reject" ? input.message?.trim() || "" : "";
    await notifyTrader({
      traderId: updated.traderId,
      domain: "deal",
      titleAr: `${actionLabelAr} · ${updated.reference}`,
      titleEn: `${actionLabelEn} · ${updated.reference}`,
      bodyAr: rejectReason
        ? `${updated.title} — ${rejectReason}`
        : updated.title,
      bodyEn: rejectReason
        ? `${updated.title} — ${rejectReason}`
        : updated.title,
      href: `/trader/deals/${updated.id}`,
    });
    // Platform inbox + WhatsApp, so a WhatsApp outage never leaves the trader unaware.
    if (input.actorAdminId) {
      const tr = await prisma.traderAccount.findUnique({
        where: { id: updated.traderId },
        select: { displayName: true },
      });
      await notifyTraderChannels({
        traderId: updated.traderId,
        adminId: input.actorAdminId,
        ...bothTexts({
          ar: true,
          trader: true,
          name: tr?.displayName,
          headline: actionLabelAr,
          context: `الصفقة رقم ${updated.reference}`,
          note: rejectReason ? `السبب: ${rejectReason}` : null,
          linkLabel: "تفاصيل الصفقة:",
          link: traderPortalUrl(`/trader/deals/${updated.id}`),
        }),
      });
    }
  }

  return { deal: updated, conflictWarnings };
}

/** Timeline text of the trader's "transfer sent" report (also how it is recognised). */
export const DEAL_PAID_REPORT = "أبلغ التاجر بإرسال الدفعة";

/** Confirm offline payment — admin or trader (after chat agreement). */
export async function confirmDealPayment(input: {
  dealId: string;
  adminId?: string;
  traderId?: string;
}) {
  const deal = await prisma.dealProposal.findUnique({ where: { id: input.dealId } });
  if (!deal) throw new Error("DEAL_NOT_FOUND");
  if (deal.status !== "awaiting_payment") throw new Error("INVALID_STATUS");
  if (!deal.invoiceIssuedAt) throw new Error("INVOICE_REQUIRED");
  if (input.traderId && input.traderId !== deal.traderId) throw new Error("FORBIDDEN");
  if (!input.adminId && !input.traderId) throw new Error("ACTOR_REQUIRED");

  const actorRole = input.adminId ? "admin" : "trader";
  const updated = await prisma.dealProposal.update({
    where: { id: input.dealId },
    data: {
      status: "payment_confirmed",
      paymentConfirmedAt: new Date(),
      paymentConfirmedByAdminId: input.adminId ?? deal.paymentConfirmedByAdminId,
      entries: {
        create: {
          action: "continue",
          actorRole,
          actorAdminId: input.adminId ?? null,
          actorTraderId: input.traderId ?? null,
          message:
            actorRole === "admin"
              ? "تأكيد استلام الدفعة من الإدارة"
              : "تأكيد استلام الدفعة من التاجر",
        },
      },
    },
  });

  if (input.adminId) {
    await notifyTrader({
      traderId: deal.traderId,
      domain: "deal",
      titleAr: `تأكيد دفع الصفقة · ${deal.reference}`,
      titleEn: `Deal payment confirmed · ${deal.reference}`,
      bodyAr: "أُكّد استلام الدفع — نتابع تجهيز الشحن.",
      bodyEn: "Payment receipt confirmed — we continue with shipping prep.",
      href: `/trader/deals/${deal.id}`,
    });
    const dealTrader = await prisma.traderAccount.findUnique({
      where: { id: deal.traderId },
      select: { displayName: true },
    });
    await notifyTraderChannels({
      traderId: deal.traderId,
      adminId: input.adminId,
      ...bothTexts({
        ar: true,
        trader: true,
        name: dealTrader?.displayName,
        headline: "تم تأكيد استلام دفعتك",
        context: `الصفقة رقم ${deal.reference}`,
        linkLabel: "تفاصيل الصفقة:",
        link: traderPortalUrl(`/trader/deals/${deal.id}`),
      }),
    });
  } else {
    void publishInboxEvent("conversation.updated", {
      kind: "deal_payment_confirmed_trader",
      domain: "deal",
      requestId: updated.id,
      title: updated.reference,
    });
  }

  return updated;
}

export async function markDealHandoffOpened(input: {
  dealId: string;
  traderId: string;
}) {
  const deal = await prisma.dealProposal.findFirst({
    where: { id: input.dealId, traderId: input.traderId },
  });
  if (!deal) throw new Error("DEAL_NOT_FOUND");
  if (deal.handoffOpenedAt) return deal;
  return prisma.dealProposal.update({
    where: { id: input.dealId },
    data: { handoffOpenedAt: new Date() },
  });
}

/** Trader-scoped fetch — enforces ownership by session traderId. */
export async function getDealForTrader(dealId: string, traderId: string) {
  const deal = await prisma.dealProposal.findFirst({
    where: { id: dealId, traderId },
    include: {
      entries: { orderBy: { createdAt: "asc" } },
      product: true,
      trader: {
        select: {
          id: true,
          email: true,
          displayName: true,
          companyName: true,
          phone: true,
          status: true,
        },
      },
    },
  });
  if (!deal) throw new Error("DEAL_NOT_FOUND");
  return deal;
}

export async function listDealsForTrader(traderId: string) {
  // Trader always sees their own deals. Admin lists keep uiVisibleDealWhere().
  return prisma.dealProposal.findMany({
    where: { traderId },
    orderBy: { updatedAt: "desc" },
    include: {
      product: { select: { id: true, slug: true, nameEn: true, nameAr: true } },
      entries: {
        orderBy: { createdAt: "desc" },
        take: 1,
        select: { actorRole: true },
      },
      _count: { select: { entries: true } },
    },
  });
}

export async function getDealForAdmin(dealId: string) {
  const deal = await prisma.dealProposal.findUnique({
    where: { id: dealId },
    include: {
      entries: { orderBy: { createdAt: "asc" } },
      product: true,
      trader: true,
      curatedOffers: { orderBy: { updatedAt: "desc" } },
    },
  });
  if (!deal) throw new Error("DEAL_NOT_FOUND");
  return deal;
}

export async function listDealsForAdmin() {
  return prisma.dealProposal.findMany({
    where: uiVisibleDealWhere(),
    orderBy: { updatedAt: "desc" },
    take: 200,
    include: {
      trader: {
        select: { id: true, email: true, displayName: true, companyName: true },
      },
      product: { select: { id: true, slug: true, nameEn: true, nameAr: true } },
      entries: {
        orderBy: { createdAt: "desc" },
        take: 1,
        select: { actorRole: true },
      },
      _count: { select: { entries: true } },
    },
  });
}


// ---------------------------------------------------------------------------
// Phased follow-up after acceptance: invoice → payment → shipping → completion
// ---------------------------------------------------------------------------

/** Issues (once) the unguessable invoice link. */
export async function adminIssueDealInvoice(input: { dealId: string; adminId?: string }) {
  const deal = await prisma.dealProposal.findUnique({ where: { id: input.dealId } });
  if (!deal) throw new Error("DEAL_NOT_FOUND");
  if (dealPhase(deal) !== "payment") throw new Error(`NOT_READY:${dealPhase(deal)}`);
  const { freezeInvoice } = await import("@/lib/invoices/service");
  await freezeInvoice("deal", deal.id, input.adminId ?? "");
  const token = deal.invoiceToken ?? randomBytes(18).toString("base64url");
  const issuedAt = deal.invoiceIssuedAt ?? new Date();
  return prisma.dealProposal.update({
    where: { id: deal.id },
    data: {
      invoiceToken: token,
      invoiceIssuedAt: issuedAt,
      ...(deal.invoiceIssuedAt
        ? {}
        : {
            entries: {
              create: {
                action: "continue",
                actorRole: "admin",
                actorAdminId: input.adminId ?? null,
                message: "أُصدرت فاتورة الصفقة",
              },
            },
          }),
    },
    select: { id: true, reference: true, traderId: true, title: true, invoiceToken: true },
  });
}

/** Trader opens a payment discussion (platform or WhatsApp) — not a «I paid» claim. */
export async function traderClaimDealPayment(input: {
  dealId: string;
  traderId: string;
  via: "platform" | "whatsapp";
}) {
  const deal = await prisma.dealProposal.findFirst({ where: { id: input.dealId, traderId: input.traderId } });
  if (!deal) throw new Error("DEAL_NOT_FOUND");
  if (dealPhase(deal) !== "payment") throw new Error("RESPONSE_NOT_ALLOWED");
  if (deal.paymentClaimedAt) return deal;
  const updated = await prisma.dealProposal.update({
    where: { id: deal.id },
    data: {
      paymentClaimedAt: new Date(),
      paymentClaimedVia: input.via,
      entries: {
        create: {
          action: "continue",
          actorRole: "trader",
          actorTraderId: input.traderId,
          message:
            input.via === "whatsapp"
              ? "طلب مناقشة الدفع عبر واتساب"
              : "طلب مناقشة الدفع عبر المنصة",
        },
      },
    },
  });
  void publishInboxEvent("conversation.updated", {
    kind: input.via === "whatsapp" ? "deal_payment_discuss_wa" : "deal_payment_discuss",
    domain: "deal",
    requestId: updated.id,
    title: updated.reference,
  });
  return updated;
}

/** The trader says the transfer was sent. Only an admin confirms that money arrived. */
export async function traderReportDealPayment(input: { dealId: string; traderId: string }) {
  const deal = await prisma.dealProposal.findFirst({ where: { id: input.dealId, traderId: input.traderId } });
  if (!deal) throw new Error("DEAL_NOT_FOUND");
  if (dealPhase(deal) !== "payment" || !deal.invoiceIssuedAt) throw new Error("RESPONSE_NOT_ALLOWED");
  const dup = await prisma.negotiationEntry.findFirst({
    where: { dealId: deal.id, message: DEAL_PAID_REPORT },
    select: { id: true },
  });
  if (dup) return deal;
  await prisma.negotiationEntry.create({
    data: {
      dealId: deal.id,
      action: "continue",
      actorRole: "trader",
      actorTraderId: input.traderId,
      message: DEAL_PAID_REPORT,
    },
  });
  void publishInboxEvent("conversation.updated", {
    kind: "deal_payment_confirmed_trader",
    domain: "deal",
    requestId: deal.id,
    title: deal.reference,
  });
  return deal;
}

/** Ends an agreed deal before it ships: the admin any time, the trader while nothing is paid. */
export async function cancelAgreedDeal(input: { dealId: string; adminId?: string; traderId?: string; reason: string }) {
  const deal = await prisma.dealProposal.findUnique({ where: { id: input.dealId } });
  if (!deal) throw new Error("DEAL_NOT_FOUND");
  if (!input.adminId && !input.traderId) throw new Error("ACTOR_REQUIRED");
  if (input.traderId && input.traderId !== deal.traderId) throw new Error("FORBIDDEN");
  const phase = dealPhase(deal);
  if (phase !== "payment" && !(phase === "shipping" && input.adminId)) throw new Error(`NOT_READY:${phase}`);
  const reason = input.reason.trim().slice(0, 500);
  const moved = await prisma.dealProposal.updateMany({
    where: { id: deal.id, status: deal.status, shippedAt: null },
    data: { status: "closed", ...refundOwed(deal) },
  });
  if (moved.count !== 1) throw new Error("INVALID_STATUS");
  await prisma.negotiationEntry.create({
    data: {
      dealId: deal.id,
      action: "close",
      actorRole: input.adminId ? "admin" : "trader",
      actorAdminId: input.adminId ?? null,
      actorTraderId: input.adminId ? null : input.traderId,
      message: `أُلغيت الصفقة بعد الاتفاق${reason ? `: ${reason}` : ""}`,
    },
  });
  if (!input.adminId) {
    void publishInboxEvent("conversation.updated", {
      kind: "deal_trader_closed",
      domain: "deal",
      requestId: deal.id,
      title: deal.reference,
    });
  }
  return { id: deal.id, reference: deal.reference, traderId: deal.traderId, title: deal.title, refund: Boolean(deal.paymentConfirmedAt) };
}

/** Records the shipment (carrier required, tracking optional). Needs the payment confirmed. */
export async function adminUpdateDealShipping(input: {
  dealId: string;
  carrier: string;
  trackingReference: string;
  adminId?: string;
}) {
  const deal = await prisma.dealProposal.findUnique({ where: { id: input.dealId } });
  if (!deal) throw new Error("DEAL_NOT_FOUND");
  const phase = dealPhase(deal);
  if (phase !== "shipping" && phase !== "ready_to_complete") throw new Error(`NOT_READY:${phase}`);
  const carrier = input.carrier.trim();
  if (!carrier) throw new Error("SHIPPING_FIELDS_REQUIRED");
  return prisma.dealProposal.update({
    where: { id: deal.id },
    data: {
      carrier,
      trackingReference: input.trackingReference.trim() || null,
      shippedAt: deal.shippedAt ?? new Date(),
      entries: {
        create: {
          action: "continue",
          actorRole: "admin",
          actorAdminId: input.adminId ?? null,
          message:
            carrier === "تسليم مباشر"
              ? "سُجّل تسليم مباشر — جاهزة للإغلاق"
              : `سُجّل الشحن: ${carrier}${input.trackingReference.trim() ? ` · ${input.trackingReference.trim()}` : ""}`,
        },
      },
    },
    select: { id: true, reference: true, traderId: true, title: true, carrier: true, trackingReference: true },
  });
}

/** Closes the deal — admin or trader, once shipped (or handed over directly). */
export async function adminCompleteDeal(input: {
  dealId: string;
  adminId?: string;
  traderId?: string;
}) {
  const deal = await prisma.dealProposal.findUnique({ where: { id: input.dealId } });
  if (!deal) throw new Error("DEAL_NOT_FOUND");
  if (dealPhase(deal) !== "ready_to_complete") throw new Error(`NOT_READY:${dealPhase(deal)}`);
  if (input.traderId && input.traderId !== deal.traderId) throw new Error("FORBIDDEN");
  if (!input.adminId && !input.traderId) throw new Error("ACTOR_REQUIRED");
  const actorRole = input.adminId ? "admin" : "trader";
  return prisma.dealProposal.update({
    where: { id: deal.id },
    data: {
      completedAt: new Date(),
      entries: {
        create: {
          action: "close",
          actorRole,
          actorAdminId: input.adminId ?? null,
          actorTraderId: input.traderId ?? null,
          message: "أُغلقت الصفقة",
        },
      },
    },
    select: { id: true, reference: true, traderId: true, title: true },
  });
}

export async function getDealInvoiceByToken(token: string) {
  if (!/^[A-Za-z0-9_-]{20,40}$/.test(token)) return null;
  return prisma.dealProposal.findUnique({
    where: { invoiceToken: token },
    include: { trader: { select: { displayName: true, companyName: true, phone: true } } },
  });
}
