/**
 * House stock is one total split into three piles.
 * Retail orders take the retail pile. Wholesale orders take the offer pile.
 * Held stays in the house and is sold on neither path.
 * null retail means the piece is not tracked (unlimited), and then the
 * other two piles must be empty.
 */

export type SaleChannel = "retail" | "wholesale";

/** The pile a channel is allowed to sell. */
export function salePool(channel: SaleChannel): "retail" | "offer" {
  return channel === "retail" ? "retail" : "offer";
}

/** A public offer sells through the shop. A trader offer sells through wholesale. */
export function offerChannel(audience: string): "retail" | "wholesale" | "both" {
  if (audience === "trader") return "wholesale";
  if (audience === "public") return "retail";
  return "both";
}

export const ALLOCATION_MAX = 100_000;

export type AllocationInput = {
  tracked: boolean;
  retail: number;
  offer: number;
  held: number;
  threshold: number;
};

export type AllocationCode =
  | "NOT_INTEGER"
  | "NEGATIVE"
  | "TOO_LARGE"
  | "UNTRACKED_SPLIT"
  | "BAD_THRESHOLD";

export function checkAllocation(input: AllocationInput): AllocationCode | null {
  const nums = [input.retail, input.offer, input.held, input.threshold];
  if (nums.some((n) => !Number.isInteger(n))) return "NOT_INTEGER";
  if (input.retail < 0 || input.offer < 0 || input.held < 0 || input.threshold < 0) {
    return "NEGATIVE";
  }
  if (
    input.retail > ALLOCATION_MAX ||
    input.offer > ALLOCATION_MAX ||
    input.held > ALLOCATION_MAX ||
    input.threshold > ALLOCATION_MAX
  ) {
    return "TOO_LARGE";
  }
  if (!input.tracked && (input.offer > 0 || input.held > 0 || input.retail > 0)) {
    return "UNTRACKED_SPLIT";
  }
  return null;
}

export function houseTotal(input: {
  tracked: boolean;
  retail: number;
  offer: number;
  held: number;
}): number | null {
  if (!input.tracked) return null;
  return input.retail + input.offer + input.held;
}

export type RetailAlert = "untracked" | "out" | "low" | "ok";

export function retailAlert(
  retail: number | null,
  threshold: number
): RetailAlert {
  if (retail == null) return "untracked";
  if (retail <= 0) return "out";
  if (retail <= threshold) return "low";
  return "ok";
}
