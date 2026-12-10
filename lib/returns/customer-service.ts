import { prisma } from "@/lib/db/prisma";
import { RETURN_BASELINE } from "@/lib/returns/baseline";
import {
  buildCustomerJourney,
  isCustomerVisibleEventKind,
  nextStepHint,
  type CustomerJourneyState,
} from "@/lib/returns/customer-timeline";
import { loadReturnPolicyBundle } from "@/lib/returns/ensure";
import { roundUsd } from "@/lib/returns/policy";
import {
  normalizePhoneDigits,
  phonesMatch,
} from "@/lib/returns/request-service";
import {
  buildShippingInstructionsPdf,
  shippingPdfFilename,
} from "@/lib/returns/shipping-pdf";
import { findReturnReplyTemplate } from "@/lib/returns/templates";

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
  /** For STATUS rows: the status moved to — the page names it in its own language. */
  statusTo?: string;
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

/**
 * Public eligibility by order+phone is retired (WA-first Phase 1).
 * Always fail closed — never return order lines/prices to anonymous callers.
 */
export async function checkOrderReturnEligibility(_input: {
  orderReference: string;
  customerPhone: string;
}): Promise<EligibilityResult> {
  void _input;
  return { ok: false, error: "ORDER_VERIFY_FAILED" };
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
      // STATUS notes are internal ("status A → B"); never show that text.
      const payload = (e.payload ?? {}) as { to?: unknown };
      const statusTo =
        kind === "STATUS" && typeof payload.to === "string" ? payload.to : undefined;
      const body = kind === "STATUS" ? "" : e.note;
      return {
        id: e.id,
        kind,
        body,
        ...(statusTo ? { statusTo } : {}),
        at: e.createdAt.toISOString(),
        fromSupport: kind !== "CUSTOMER",
      };
    });
}

/**
 * Public track-by-reference+phone is retired (WA-first Phase 1). Fail closed.
 */
export async function loadCustomerReturnTrack(_input: {
  returnReference: string;
  customerPhone: string;
}): Promise<TrackResult> {
  void _input;
  return { ok: false, error: "ORDER_VERIFY_FAILED" };
}

function toCustomerTrackView(
  row: {
    reference: string;
    orderReference: string;
    status: string;
    claimKind: string;
    paidUsd: { toString(): string } | number;
    locale: string;
    createdAt: Date;
    product: { nameAr: string; nameEn: string };
    events: Array<{
      id: string;
      kind: string;
      note: string;
      actorLabel: string;
      createdAt: Date;
      payload: unknown;
    }>;
  },
  inspectSla: number
): CustomerTrackView {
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
  };
}

/** Secret-token track — no phone. Used by /returns/t/[token]. */
export async function loadCustomerReturnTrackByToken(
  token: string
): Promise<TrackResult> {
  const t = token.trim();
  if (!t || t.length < 20) return { ok: false, error: "ORDER_VERIFY_FAILED" };

  const row = await prisma.returnRequest.findFirst({
    where: { publicToken: t },
    include: {
      product: { select: { nameAr: true, nameEn: true } },
      events: { orderBy: { createdAt: "asc" }, take: 80 },
    },
  });
  if (!row) return { ok: false, error: "ORDER_VERIFY_FAILED" };

  const bundle = await loadReturnPolicyBundle();
  const inspectSla = bundle.ops?.inspectSlaDays ?? RETURN_BASELINE.inspectSlaDays;
  return { ok: true, view: toCustomerTrackView(row, inspectSla) };
}

/**
 * Customer message by phone is retired. Fail closed.
 */
export async function postCustomerReturnMessage(_input: {
  returnReference: string;
  customerPhone: string;
  body: string;
}): Promise<
  | { ok: true; message: CustomerMessageView }
  | { ok: false; error: OpaqueVerifyError | "INVALID" | "CLOSED" }
> {
  void _input;
  return { ok: false, error: "ORDER_VERIFY_FAILED" };
}

/** Shipping PDF by phone is retired. Fail closed. */
export async function buildCustomerShippingPdf(_input: {
  returnReference: string;
  customerPhone: string;
}): Promise<
  | { ok: true; filename: string; bytes: Buffer }
  | { ok: false; error: OpaqueVerifyError | "NOT_READY" }
> {
  void _input;
  return { ok: false, error: "ORDER_VERIFY_FAILED" };
}

/** Shipping PDF via secret track token (optional follow-up; used by token track UI). */
export async function buildCustomerShippingPdfByToken(
  token: string
): Promise<
  | { ok: true; filename: string; bytes: Buffer }
  | { ok: false; error: OpaqueVerifyError | "NOT_READY" }
> {
  const t = token.trim();
  if (!t || t.length < 20) return { ok: false, error: "ORDER_VERIFY_FAILED" };

  const row = await prisma.returnRequest.findFirst({
    where: { publicToken: t },
    include: { product: { select: { nameEn: true } } },
  });
  if (!row) return { ok: false, error: "ORDER_VERIFY_FAILED" };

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
