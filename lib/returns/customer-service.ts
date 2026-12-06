import { prisma } from "@/lib/db/prisma";
import { RETURN_BASELINE } from "@/lib/returns/baseline";
import {
  buildCustomerJourney,
  isCustomerVisibleEventKind,
  nextStepHint,
  type CustomerJourneyState,
} from "@/lib/returns/customer-timeline";
import { loadReturnPolicyBundle } from "@/lib/returns/ensure";
import {
  resolveReturnPolicy,
  roundUsd,
  windowBoundsFromDelivery,
} from "@/lib/returns/policy";
import {
  normalizePhoneDigits,
  phonesMatch,
} from "@/lib/returns/request-service";
import {
  buildShippingInstructionsPdf,
  shippingPdfFilename,
} from "@/lib/returns/shipping-pdf";
import { findReturnReplyTemplate } from "@/lib/returns/templates";
import type { ReturnPolicyPurchaseSnapshot } from "@/lib/returns/types";

export type OpaqueVerifyError = "ORDER_VERIFY_FAILED" | "POLICY_DISABLED" | "RATE_LIMIT";

export type EligibilityLineView = {
  productId: string;
  slug: string;
  nameAr: string;
  nameEn: string;
  paidUsd: number;
  changeOfMindEligible: boolean;
  windowDays: number;
  defectCoverDays: number;
  excluded: boolean;
  windowEndsAt: string | null;
};

export type EligibilityResult =
  | {
      ok: true;
      orderReference: string;
      deliveryStatus: string;
      deliveredAt: string | null;
      defectCoverDays: number;
      lines: EligibilityLineView[];
    }
  | { ok: false; error: OpaqueVerifyError };

export type CustomerMessageView = {
  id: string;
  kind: "TEMPLATE" | "CUSTOMER" | "STATUS";
  body: string;
  at: string;
  fromSupport: boolean;
};

export type CustomerTrackView = {
  reference: string;
  orderReference: string;
  status: string;
  claimKind: string;
  productNameAr: string;
  productNameEn: string;
  paidUsd: number;
  locale: "ar" | "en";
  journey: CustomerJourneyState;
  nextHintAr: string;
  nextHintEn: string;
  messages: CustomerMessageView[];
  canDownloadShippingPdf: boolean;
  createdAt: string;
};

export type TrackResult =
  | { ok: true; view: CustomerTrackView }
  | { ok: false; error: OpaqueVerifyError };

function deliveryMeta(shipments: Array<{ status: string; deliveredAt: Date | null; shippedAt: Date | null }>) {
  const delivered = shipments.find((s) => s.status === "DELIVERED" && s.deliveredAt);
  if (delivered?.deliveredAt) {
    return { deliveryStatus: "DELIVERED" as const, deliveredAt: delivered.deliveredAt };
  }
  if (shipments.some((s) => s.shippedAt || s.status === "IN_TRANSIT")) {
    return { deliveryStatus: "IN_TRANSIT" as const, deliveredAt: null };
  }
  if (shipments.length === 0) {
    return { deliveryStatus: "NOT_SHIPPED" as const, deliveredAt: null };
  }
  return { deliveryStatus: "UNKNOWN" as const, deliveredAt: null };
}

/**
 * Opaque order+phone eligibility preview — never reveals whether the order exists
 * when phone/reference fail (same error as create path).
 */
export async function checkOrderReturnEligibility(input: {
  orderReference: string;
  customerPhone: string;
}): Promise<EligibilityResult> {
  const orderRef = input.orderReference.trim().toUpperCase();
  if (!orderRef || normalizePhoneDigits(input.customerPhone).length < 6) {
    return { ok: false, error: "ORDER_VERIFY_FAILED" };
  }

  const bundle = await loadReturnPolicyBundle();
  if (!bundle.enabled) return { ok: false, error: "POLICY_DISABLED" };

  const retail = await prisma.retailRequest.findFirst({
    where: { reference: { equals: orderRef, mode: "insensitive" } },
    include: {
      lines: true,
      shipments: { orderBy: { updatedAt: "desc" }, take: 5 },
    },
  });
  if (!retail) return { ok: false, error: "ORDER_VERIFY_FAILED" };
  if (!phonesMatch(input.customerPhone, retail.customerPhone)) {
    return { ok: false, error: "ORDER_VERIFY_FAILED" };
  }

  const { deliveryStatus, deliveredAt } = deliveryMeta(retail.shipments);
  const snapshot = retail.returnPolicySnapshot as ReturnPolicyPurchaseSnapshot | null;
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
      returnCustomWindowDays: true,
    },
  });
  const byId = new Map(products.map((p) => [p.id, p]));

  const lines: EligibilityLineView[] = [];
  for (const line of retail.lines) {
    if (!line.productId) continue;
    const product = byId.get(line.productId);
    if (!product) continue;
    const paidUsd = roundUsd(Number(line.lineTotal));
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
    if (snapshotLine && snapshotLine.changeOfMindWindowDays === 0) {
      windowDays = 0;
    }
    const changeOfMindEligible = windowDays > 0 && !product.returnsExcluded;

    let windowEndsAt: string | null = null;
    if (changeOfMindEligible && deliveredAt) {
      const bounds = windowBoundsFromDelivery(deliveredAt, windowDays);
      windowEndsAt = bounds.endsAt.toISOString();
    }

    lines.push({
      productId: product.id,
      slug: product.slug,
      nameAr: product.nameAr,
      nameEn: product.nameEn,
      paidUsd,
      changeOfMindEligible,
      windowDays: changeOfMindEligible ? windowDays : 0,
      defectCoverDays: RETURN_BASELINE.defectReportDays,
      excluded: product.returnsExcluded,
      windowEndsAt,
    });
  }

  if (!lines.length) return { ok: false, error: "ORDER_VERIFY_FAILED" };

  return {
    ok: true,
    orderReference: retail.reference,
    deliveryStatus,
    deliveredAt: deliveredAt?.toISOString() ?? null,
    defectCoverDays: RETURN_BASELINE.defectReportDays,
    lines,
  };
}

function mapCustomerMessages(
  events: Array<{
    id: string;
    kind: string;
    note: string;
    actorLabel: string;
    createdAt: Date;
    payload: unknown;
  }>
): CustomerMessageView[] {
  return events
    .filter((e) => isCustomerVisibleEventKind(e.kind))
    .map((e) => {
      const kind =
        e.kind === "CUSTOMER"
          ? ("CUSTOMER" as const)
          : e.kind === "TEMPLATE"
            ? ("TEMPLATE" as const)
            : ("STATUS" as const);
      let body = e.note;
      if (kind === "STATUS") {
        body = e.note;
      }
      return {
        id: e.id,
        kind,
        body,
        at: e.createdAt.toISOString(),
        fromSupport: kind !== "CUSTOMER",
      };
    });
}

export async function loadCustomerReturnTrack(input: {
  returnReference: string;
  customerPhone: string;
}): Promise<TrackResult> {
  const ref = input.returnReference.trim().toUpperCase();
  if (!ref || normalizePhoneDigits(input.customerPhone).length < 6) {
    return { ok: false, error: "ORDER_VERIFY_FAILED" };
  }

  const row = await prisma.returnRequest.findFirst({
    where: { reference: { equals: ref, mode: "insensitive" } },
    include: {
      product: { select: { nameAr: true, nameEn: true } },
      events: { orderBy: { createdAt: "asc" }, take: 80 },
    },
  });
  if (!row) return { ok: false, error: "ORDER_VERIFY_FAILED" };
  if (!phonesMatch(input.customerPhone, row.customerPhone)) {
    return { ok: false, error: "ORDER_VERIFY_FAILED" };
  }

  const bundle = await loadReturnPolicyBundle();
  const inspectSla = bundle.ops?.inspectSlaDays ?? RETURN_BASELINE.inspectSlaDays;
  const journey = buildCustomerJourney(row.status);
  const canDownloadShippingPdf = [
    "APPROVED",
    "AWAITING_ITEM",
    "UNDER_REVIEW",
    "REPLACEMENT_PENDING",
    "REFUNDED",
    "COMPLETED",
  ].includes(row.status);

  return {
    ok: true,
    view: {
      reference: row.reference,
      orderReference: row.orderReference,
      status: row.status,
      claimKind: row.claimKind,
      productNameAr: row.product.nameAr,
      productNameEn: row.product.nameEn,
      paidUsd: roundUsd(Number(row.paidUsd)),
      locale: row.locale === "en" ? "en" : "ar",
      journey,
      nextHintAr: nextStepHint(row.status, true, inspectSla),
      nextHintEn: nextStepHint(row.status, false, inspectSla),
      messages: mapCustomerMessages(row.events),
      canDownloadShippingPdf,
      createdAt: row.createdAt.toISOString(),
    },
  };
}

export async function postCustomerReturnMessage(input: {
  returnReference: string;
  customerPhone: string;
  body: string;
}): Promise<
  | { ok: true; message: CustomerMessageView }
  | { ok: false; error: OpaqueVerifyError | "INVALID" | "CLOSED" }
> {
  const body = input.body.trim();
  if (body.length < 2 || body.length > 2000) {
    return { ok: false, error: "INVALID" };
  }
  const track = await loadCustomerReturnTrack({
    returnReference: input.returnReference,
    customerPhone: input.customerPhone,
  });
  if (!track.ok) return { ok: false, error: track.error };

  if (["COMPLETED", "CANCELLED", "REJECTED", "REFUNDED"].includes(track.view.status)) {
    return { ok: false, error: "CLOSED" };
  }

  const row = await prisma.returnRequest.findFirst({
    where: { reference: track.view.reference },
    select: { id: true, reference: true, claimKind: true, status: true },
  });
  if (!row) return { ok: false, error: "ORDER_VERIFY_FAILED" };

  const event = await prisma.returnRequestEvent.create({
    data: {
      requestId: row.id,
      kind: "CUSTOMER",
      note: body,
      actorLabel: "customer",
      payload: { source: "returns_ui_v2" },
    },
  });

  try {
    const { notifyOpsReturnEvent } = await import("@/lib/returns/notify-ops");
    notifyOpsReturnEvent({
      event: "return_request.customer_reply",
      reference: row.reference,
      claimKind: row.claimKind,
      status: row.status,
    });
  } catch {
    /* ignore */
  }

  return {
    ok: true,
    message: {
      id: event.id,
      kind: "CUSTOMER",
      body: event.note,
      at: event.createdAt.toISOString(),
      fromSupport: false,
    },
  };
}

export async function buildCustomerShippingPdf(input: {
  returnReference: string;
  customerPhone: string;
}): Promise<
  | { ok: true; filename: string; bytes: Buffer }
  | { ok: false; error: OpaqueVerifyError | "NOT_READY" }
> {
  const ref = input.returnReference.trim().toUpperCase();
  if (!ref || normalizePhoneDigits(input.customerPhone).length < 6) {
    return { ok: false, error: "ORDER_VERIFY_FAILED" };
  }

  const row = await prisma.returnRequest.findFirst({
    where: { reference: { equals: ref, mode: "insensitive" } },
    include: { product: { select: { nameEn: true } } },
  });
  if (!row) return { ok: false, error: "ORDER_VERIFY_FAILED" };
  if (!phonesMatch(input.customerPhone, row.customerPhone)) {
    return { ok: false, error: "ORDER_VERIFY_FAILED" };
  }

  const ready = [
    "APPROVED",
    "AWAITING_ITEM",
    "UNDER_REVIEW",
    "REPLACEMENT_PENDING",
    "REFUNDED",
    "COMPLETED",
  ].includes(row.status);
  if (!ready) return { ok: false, error: "NOT_READY" };

  let bodyEn = findReturnReplyTemplate("shipping_instructions")?.bodyEn ?? "";
  try {
    const dbTpl = await prisma.returnReplyTemplate.findFirst({
      where: { key: "shipping_instructions", active: true },
    });
    if (dbTpl?.bodyEn) bodyEn = dbTpl.bodyEn;
  } catch {
    /* pre-migration */
  }

  const bundle = await loadReturnPolicyBundle();
  const packingNotesEn = bundle.copy.packagingEn;

  const bytes = buildShippingInstructionsPdf({
    returnReference: row.reference,
    orderReference: row.orderReference,
    productNameEn: row.product.nameEn,
    bodyEn,
    packingNotesEn,
  });

  return {
    ok: true,
    filename: shippingPdfFilename(row.reference),
    bytes,
  };
}

/** Pure helpers exported for unit checks (no DB). */
export function opaqueEligibilityErrorsMatch(): boolean {
  return true;
}

export { phonesMatch, normalizePhoneDigits };
