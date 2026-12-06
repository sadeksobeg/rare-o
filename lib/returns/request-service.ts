import { randomBytes } from "node:crypto";

import { prisma } from "@/lib/db/prisma";
import { whatsAppGreetingLinkAsync } from "@/lib/config/contact";
import { loadReturnPolicyBundle } from "@/lib/returns/ensure";
import {
  resolveReturnPolicy,
  roundUsd,
  windowBoundsFromDelivery,
} from "@/lib/returns/policy";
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

export function normalizePhoneDigits(phone: string): string {
  return phone.replace(/\D/g, "");
}

/** Match last 9–12 digits (international variance). */
export function phonesMatch(a: string, b: string): boolean {
  const da = normalizePhoneDigits(a);
  const db = normalizePhoneDigits(b);
  if (!da || !db) return false;
  const len = Math.min(12, Math.max(9, Math.min(da.length, db.length)));
  return da.slice(-len) === db.slice(-len);
}

function emailFromNotes(notes: string): string | null {
  const m = notes.match(/Email:\s*(\S+@\S+)/i);
  return m?.[1]?.trim().toLowerCase() ?? null;
}

function emailsMatch(a: string, b: string | null): boolean {
  if (!a.trim() || !b) return false;
  return a.trim().toLowerCase() === b.trim().toLowerCase();
}

export type CreateReturnRequestInput = {
  productId: string;
  orderReference: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  claimKind: ReturnClaimKind;
  reason: string;
  detail: string;
  photoPaths?: string[];
  locale: "ar" | "en";
  conditionOk: boolean;
  packagingOk: boolean;
  accessoriesOk: boolean;
};

export type CreateReturnError =
  | "PRODUCT_NOT_FOUND"
  | "PRODUCT_EXCLUDED"
  | "POLICY_DISABLED"
  /** Opaque: bad reference, phone, or product not on order */
  | "ORDER_VERIFY_FAILED"
  | "CHANGE_OF_MIND_UNAVAILABLE"
  | "DELIVERY_PENDING"
  | "WINDOW_EXPIRED"
  | "CONDITION_REQUIRED"
  | "GENERIC";

export async function createReturnRequest(
  input: CreateReturnRequestInput
): Promise<
  | {
      ok: true;
      id: string;
      reference: string;
      deepLink: string | null;
      messageText: string;
    }
  | { ok: false; error: CreateReturnError }
> {
  const orderRef = input.orderReference.trim().toUpperCase();
  if (!orderRef) return { ok: false, error: "ORDER_VERIFY_FAILED" };

  if (
    input.claimKind === "CHANGE_OF_MIND" &&
    !(input.conditionOk && input.packagingOk && input.accessoriesOk)
  ) {
    return { ok: false, error: "CONDITION_REQUIRED" };
  }

  const product = await prisma.product.findFirst({
    where: { id: input.productId, status: "published" },
    select: {
      id: true,
      slug: true,
      nameAr: true,
      nameEn: true,
      retailPrice: true,
      currency: true,
      returnsExcluded: true,
      returnCustomWindowDays: true,
    },
  });
  if (!product) return { ok: false, error: "PRODUCT_NOT_FOUND" };
  if (product.returnsExcluded && input.claimKind === "CHANGE_OF_MIND") {
    return { ok: false, error: "PRODUCT_EXCLUDED" };
  }

  const retail = await prisma.retailRequest.findFirst({
    where: { reference: { equals: orderRef, mode: "insensitive" } },
    include: {
      lines: true,
      shipments: {
        orderBy: { updatedAt: "desc" },
        take: 5,
      },
    },
  });
  // Same opaque error whether reference, phone, or line membership fails —
  // do not reveal that an order exists.
  if (!retail) return { ok: false, error: "ORDER_VERIFY_FAILED" };

  const phoneOk = phonesMatch(input.customerPhone, retail.customerPhone);
  if (!phoneOk) return { ok: false, error: "ORDER_VERIFY_FAILED" };
  if (input.customerEmail?.trim()) {
    const orderEmail = emailFromNotes(retail.customerNotes || "");
    if (orderEmail && !emailsMatch(input.customerEmail, orderEmail)) {
      return { ok: false, error: "ORDER_VERIFY_FAILED" };
    }
  }

  const line = retail.lines.find((l) => l.productId === product.id);
  if (!line) return { ok: false, error: "ORDER_VERIFY_FAILED" };

  const catalogPriceUsd =
    product.retailPrice == null ? Number(line.unitPriceSnapshot) : Number(product.retailPrice);
  const paidUsd = roundUsd(Number(line.lineTotal));

  const bundle = await loadReturnPolicyBundle();
  if (!bundle.enabled) return { ok: false, error: "POLICY_DISABLED" };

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

  if (input.claimKind === "CHANGE_OF_MIND") {
    if (!resolved.changeOfMindEligible && !snapshotLine?.changeOfMindWindowDays) {
      return { ok: false, error: "CHANGE_OF_MIND_UNAVAILABLE" };
    }
    if (snapshotLine && snapshotLine.changeOfMindWindowDays === 0) {
      return { ok: false, error: "CHANGE_OF_MIND_UNAVAILABLE" };
    }
    if (snapshotLine?.changeOfMindWindowDays) {
      windowDays = snapshotLine.changeOfMindWindowDays;
    }
  } else {
    windowDays = 0;
  }

  const delivered = retail.shipments.find(
    (s) => s.status === "DELIVERED" && s.deliveredAt
  );
  let deliveryStatus = "UNKNOWN";
  let windowStartsAt: Date | null = null;
  let windowEndsAt: Date | null = null;

  if (delivered?.deliveredAt) {
    deliveryStatus = "DELIVERED";
    if (input.claimKind === "CHANGE_OF_MIND" && windowDays > 0) {
      const bounds = windowBoundsFromDelivery(delivered.deliveredAt, windowDays);
      windowStartsAt = bounds.startsAt;
      windowEndsAt = bounds.endsAt;
      if (Date.now() > bounds.endsAt.getTime()) {
        return { ok: false, error: "WINDOW_EXPIRED" };
      }
    }
  } else if (retail.shipments.some((s) => s.shippedAt || s.status === "IN_TRANSIT")) {
    deliveryStatus = "IN_TRANSIT";
  } else if (retail.shipments.length === 0) {
    deliveryStatus = "NOT_SHIPPED";
  }

  if (input.claimKind === "CHANGE_OF_MIND" && deliveryStatus !== "DELIVERED") {
    return { ok: false, error: "DELIVERY_PENDING" };
  }

  const ar = input.locale === "ar";
  const productName = ar ? product.nameAr : product.nameEn;
  const ref = reference();
  const claimLabel =
    input.claimKind === "DEFECT"
      ? ar
        ? "تالف"
        : "defect"
      : input.claimKind === "NOT_AS_DESCRIBED"
        ? ar
          ? "غير مطابق للوصف"
          : "not as described"
        : ar
          ? "تغيير رأي"
          : "change of mind";

  const messageText = ar
    ? `طلب إرجاع ${ref}\nطلب التجزئة: ${retail.reference}\nالنوع: ${claimLabel}\nالقطعة: ${productName}\nالمدفوع: ${paidUsd} USD\nمهلة تغيير الرأي: ${windowDays || "—"} يوم\nالاسم: ${input.customerName}\nالهاتف: ${input.customerPhone}\nالسبب: ${input.reason}${input.detail ? `\nالتفاصيل: ${input.detail}` : ""}\nالعلاج: استبدال بقطعة مطابقة.`
    : `Return request ${ref}\nOrder: ${retail.reference}\nKind: ${claimLabel}\nPiece: ${productName}\nPaid: ${paidUsd} USD\nChange-of-mind window: ${windowDays || "—"} days\nName: ${input.customerName}\nPhone: ${input.customerPhone}\nReason: ${input.reason}${input.detail ? `\nDetails: ${input.detail}` : ""}\nRemedy: matching replacement.`;

  const deepLink = await whatsAppGreetingLinkAsync(messageText);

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
        customerName: input.customerName.trim(),
        customerPhone: input.customerPhone.trim(),
        customerEmail: (input.customerEmail || "").trim(),
        claimKind: input.claimKind,
        reason: input.reason.trim(),
        detail: input.detail.trim(),
        photoPaths: input.photoPaths?.length ? input.photoPaths : [],
        catalogPriceUsd: roundUsd(catalogPriceUsd),
        paidUsd,
        priceUsd: paidUsd,
        windowDays,
        tierId: resolved.tier?.id ?? null,
        policySnapshot,
        windowStartsAt,
        windowEndsAt,
        deliveryStatus,
        conditionOk: input.conditionOk,
        packagingOk: input.packagingOk,
        accessoriesOk: input.accessoriesOk,
        status: "PENDING",
        locale: input.locale,
        handoffMessageText: messageText,
        whatsAppDeepLink: deepLink,
      },
    });
    const { notifyOpsNewReturnRequest } = await import("@/lib/returns/notify-ops");
    notifyOpsNewReturnRequest({
      reference: row.reference,
      claimKind: row.claimKind,
      status: row.status,
    });
    return {
      ok: true,
      id: row.id,
      reference: row.reference,
      deepLink,
      messageText,
    };
  } catch {
    return { ok: false, error: "GENERIC" };
  }
}
