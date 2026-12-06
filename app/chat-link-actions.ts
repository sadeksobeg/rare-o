"use server";

import { getAdminSession } from "@/lib/auth/admin-session";
import { getTraderSessionDb } from "@/lib/auth/trader-session";
import { classifyPlatformHref, type PlatformLinkKind } from "@/lib/chat/platform-link";
import { prisma } from "@/lib/db/prisma";
import { getRequestLocale } from "@/lib/i18n/server";

export type PlatformLinkPreview = {
  href: string;
  title: string;
  detail: string;
  kind: PlatformLinkKind;
};

const DEAL_STATUS: Record<string, [string, string]> = {
  proposed: ["مقترحة", "Proposed"],
  negotiating: ["قيد التفاوض", "Negotiating"],
  accepted: ["مقبولة", "Accepted"],
  awaiting_payment: ["بانتظار الدفع", "Awaiting payment"],
  payment_confirmed: ["تم تأكيد الدفع", "Payment confirmed"],
  rejected: ["مرفوضة", "Rejected"],
  closed: ["مغلقة", "Closed"],
};

const WHOLESALE_STATUS: Record<string, [string, string]> = {
  submitted: ["وصلت", "Submitted"],
  under_review: ["قيد المراجعة", "Under review"],
  quote_provided: ["عرض سعر جاهز", "Quote ready"],
  confirmed: ["مؤكدة", "Confirmed"],
  completed: ["مكتملة", "Completed"],
  cancelled: ["ملغاة", "Cancelled"],
};

const BROKERAGE_STATUS: Record<string, [string, string]> = {
  SUBMITTED: ["طلب جديد", "New request"],
  NEEDS_INFO: ["نحتاج تفصيلاً", "Needs detail"],
  ACCEPTED: ["مقبول", "Accepted"],
  AWAITING_PAYMENT: ["بانتظار الدفع الآمن", "Awaiting secure payment"],
  PAYMENT_CONFIRMED: ["تم تأكيد الدفع", "Payment confirmed"],
  INSPECTION_SCHEDULED: ["معاينة مجدولة", "Inspection scheduled"],
  INSPECTED: ["اكتملت المعاينة", "Inspection done"],
  PURCHASED: ["تم الشراء", "Purchased"],
  SHIPPED: ["في الشحن", "Shipped"],
  DELIVERED: ["تم التسليم", "Delivered"],
  CLOSED: ["مغلقة", "Closed"],
  DECLINED: ["لا نشتري", "Not buying"],
  CANCELLED: ["ملغاة", "Cancelled"],
};

function statusLabel(map: Record<string, [string, string]>, status: string, ar: boolean) {
  const row = map[status];
  if (!row) return status;
  return ar ? row[0] : row[1];
}

function joinDetail(parts: Array<string | null | undefined>) {
  return parts.map((p) => p?.trim()).filter(Boolean).join(" · ");
}

/**
 * Safe snippet of a platform URL for the chat card.
 * Returns null when the viewer must not see that record.
 */
export async function previewPlatformLink(
  rawHref: string,
  surface: "admin" | "trader" = "trader"
): Promise<PlatformLinkPreview | null> {
  const classified = classifyPlatformHref(rawHref);
  if (!classified) return null;

  const [admin, trader, locale] = await Promise.all([
    surface === "admin" ? getAdminSession() : Promise.resolve(null),
    surface === "trader" ? getTraderSessionDb() : Promise.resolve(null),
    getRequestLocale(),
  ]);
  if (surface === "admin" && !admin) return null;
  if (surface === "trader" && !trader) return null;
  const ar = locale === "ar";
  const role = surface;
  const traderId = trader?.sub ?? null;

  if (classified.kind === "deal") {
    const row = await prisma.dealProposal.findUnique({
      where: { id: classified.id },
      select: { reference: true, title: true, status: true, destinationCountry: true, traderId: true },
    });
    if (!row || (role === "trader" && row.traderId !== traderId)) return null;
    return {
      kind: "deal",
      href: role === "admin" ? `/admin/deals/${classified.id}` : `/trader/deals/${classified.id}`,
      title: ar ? `صفقة ${row.reference}` : `Deal ${row.reference}`,
      detail: joinDetail([row.title, row.destinationCountry, statusLabel(DEAL_STATUS, row.status, ar)]),
    };
  }

  if (classified.kind === "wholesale") {
    const row = await prisma.wholesaleRequest.findUnique({
      where: { id: classified.id },
      select: {
        reference: true,
        status: true,
        destinationCountry: true,
        destinationArea: true,
        traderId: true,
      },
    });
    if (!row || (role === "trader" && row.traderId !== traderId)) return null;
    return {
      kind: "wholesale",
      href: role === "admin" ? `/admin/wholesale/${classified.id}` : `/trader/wholesale/${classified.id}`,
      title: ar ? `طلب جملة ${row.reference}` : `Wholesale ${row.reference}`,
      detail: joinDetail([
        row.destinationCountry,
        row.destinationArea,
        statusLabel(WHOLESALE_STATUS, row.status, ar),
      ]),
    };
  }

  if (classified.kind === "brokerage") {
    const row = await prisma.brokerageRequest.findUnique({
      where: { id: classified.id },
      select: { reference: true, status: true, cityAr: true, descriptionAr: true, traderId: true },
    });
    if (!row || (role === "trader" && row.traderId !== traderId)) return null;
    const blurb = row.descriptionAr.trim().slice(0, 72);
    return {
      kind: "brokerage",
      href: role === "admin" ? `/admin/brokerage/${classified.id}` : `/trader/brokerage/${classified.id}`,
      title: ar ? `وساطة ${row.reference}` : `Brokerage ${row.reference}`,
      detail: joinDetail([row.cityAr, blurb, statusLabel(BROKERAGE_STATUS, row.status, ar)]),
    };
  }

  if (classified.kind === "request") {
    if (role !== "admin") return null;
    const row = await prisma.retailRequest.findUnique({
      where: { id: classified.id },
      select: { reference: true, status: true, destinationCountry: true, destinationArea: true },
    });
    if (!row) return null;
    return {
      kind: "request",
      href: `/admin/requests/${classified.id}`,
      title: ar ? `طلب ${row.reference}` : `Request ${row.reference}`,
      detail: joinDetail([row.destinationCountry, row.destinationArea, row.status]),
    };
  }

  if (classified.kind === "invoice") {
    const token = classified.id;
    const [deal, wholesale, brokerage, retail] = await Promise.all([
      prisma.dealProposal.findUnique({
        where: { invoiceToken: token },
        select: { id: true, reference: true, traderId: true },
      }),
      prisma.wholesaleRequest.findUnique({
        where: { invoiceToken: token },
        select: { id: true, reference: true, traderId: true },
      }),
      prisma.brokerageRequest.findUnique({
        where: { invoiceToken: token },
        select: { id: true, reference: true, traderId: true },
      }),
      prisma.retailRequest.findUnique({
        where: { publicToken: token },
        select: { reference: true },
      }),
    ]);
    const owned = deal || wholesale || brokerage;
    if (owned && role === "trader" && owned.traderId !== traderId) return null;
    if (!owned && !retail) return null;
    if (retail && role !== "admin") return null;
    const reference = owned?.reference ?? retail?.reference ?? "";
    return {
      kind: "invoice",
      href: classified.path,
      title: ar ? `فاتورة ${reference}` : `Invoice ${reference}`,
      detail: ar ? "تُفتح داخل المنصة" : "Opens in this page",
    };
  }

  if (classified.kind === "shipment") {
    const row = await prisma.shipment.findUnique({
      where: { publicToken: classified.id },
      select: {
        status: true,
        destCountry: true,
        destCity: true,
        retailRequest: { select: { reference: true } },
        wholesaleRequest: { select: { reference: true, traderId: true } },
        brokerageRequest: { select: { reference: true, traderId: true } },
      },
    });
    if (!row) return null;
    const ownerId = row.wholesaleRequest?.traderId ?? row.brokerageRequest?.traderId ?? null;
    if (role === "trader" && ownerId && ownerId !== traderId) return null;
    if (role === "trader" && !ownerId && row.retailRequest) return null;
    const reference =
      row.wholesaleRequest?.reference ??
      row.brokerageRequest?.reference ??
      row.retailRequest?.reference ??
      "";
    return {
      kind: "shipment",
      href: classified.path,
      title: ar ? `شحنة ${reference}` : `Shipment ${reference}`,
      detail: joinDetail([row.destCity, row.destCountry, row.status]),
    };
  }

  return null;
}
