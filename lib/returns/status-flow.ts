import type { ReturnRequestStatus } from "@/lib/returns/types";

/**
 * Allowed status moves for a return request. A closed file (COMPLETED /
 * CANCELLED) never reopens; REJECTED may go back to review once (appeal).
 * Keeps the board honest: no refund on a rejected file, no silent reopen.
 */
export const RETURN_STATUS_FLOW: Record<ReturnRequestStatus, readonly ReturnRequestStatus[]> = {
  PENDING: ["AWAITING_INFO", "UNDER_REVIEW", "APPROVED", "REJECTED", "CANCELLED"],
  AWAITING_INFO: ["UNDER_REVIEW", "APPROVED", "REJECTED", "CANCELLED"],
  UNDER_REVIEW: ["AWAITING_INFO", "APPROVED", "REJECTED", "CANCELLED"],
  APPROVED: ["AWAITING_ITEM", "REPLACEMENT_PENDING", "REFUNDED", "UNDER_REVIEW", "CANCELLED"],
  AWAITING_ITEM: [
    "UNDER_REVIEW",
    "REPLACEMENT_PENDING",
    "REFUNDED",
    "REJECTED",
    "COMPLETED",
    "CANCELLED",
  ],
  REPLACEMENT_PENDING: ["AWAITING_ITEM", "COMPLETED", "CANCELLED"],
  REFUNDED: ["COMPLETED"],
  REJECTED: ["UNDER_REVIEW", "COMPLETED"],
  COMPLETED: [],
  CANCELLED: [],
};

export function allowedNextReturnStatuses(from: string): readonly ReturnRequestStatus[] {
  return RETURN_STATUS_FLOW[from as ReturnRequestStatus] ?? [];
}

export function canMoveReturnStatus(from: string, to: string): boolean {
  if (from === to) return false;
  return allowedNextReturnStatuses(from).includes(to as ReturnRequestStatus);
}

/** Statuses in which money may be recorded as returned to the customer. */
export const RETURN_REFUNDABLE_STATUSES: readonly ReturnRequestStatus[] = [
  "APPROVED",
  "AWAITING_ITEM",
  "REFUNDED",
];

/** Open files block a second return on the same order line. */
export const RETURN_CLOSED_FOR_DUPLICATE: readonly string[] = ["CANCELLED", "REJECTED"];

/**
 * Most that may be refunded on one file: the paid line, plus the original
 * outbound shipping when the claim is a defect / not as described (policy:
 * "we refund standard original outbound shipping").
 */
export function maxRefundUsd(input: {
  paidUsd: number;
  claimKind: string;
  outboundShippingUsd?: number | null;
}): number {
  const paid = Number.isFinite(input.paidUsd) ? Math.max(0, input.paidUsd) : 0;
  const ship =
    input.claimKind !== "CHANGE_OF_MIND" &&
    input.outboundShippingUsd != null &&
    Number.isFinite(input.outboundShippingUsd)
      ? Math.max(0, input.outboundShippingUsd)
      : 0;
  return Math.round((paid + ship) * 100) / 100;
}
