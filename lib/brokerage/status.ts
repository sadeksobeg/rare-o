export const BROKERAGE_STATUSES = [
  "SUBMITTED",
  "NEEDS_INFO",
  "AWAITING_PAYMENT",
  "PAYMENT_CONFIRMED",
  "ACCEPTED",
  "INSPECTION_SCHEDULED",
  "INSPECTED",
  /** @deprecated legacy quote-first path — kept for historical rows */
  "QUOTE_SENT",
  /** @deprecated legacy quote-first path — kept for historical rows */
  "APPROVED",
  "PURCHASED",
  "SHIPPED",
  "DELIVERED",
  "CLOSED",
  "DECLINED",
  "REJECTED",
  "CANCELLED",
] as const;

export type BrokerageStatus = (typeof BROKERAGE_STATUSES)[number];

/**
 * Happy path: review → secure payment through us → inspection → buy only if score > 60 → shipping.
 * Rows already past an older order keep their stored status and can still move forward.
 */
export const BROKERAGE_LIFECYCLE: BrokerageStatus[] = [
  "SUBMITTED",
  "ACCEPTED",
  "AWAITING_PAYMENT",
  "PAYMENT_CONFIRMED",
  "INSPECTION_SCHEDULED",
  "INSPECTED",
  "PURCHASED",
  "SHIPPED",
  "DELIVERED",
];

const ADMIN_TRANSITIONS: Partial<Record<BrokerageStatus, BrokerageStatus[]>> = {
  SUBMITTED: ["NEEDS_INFO", "ACCEPTED", "DECLINED"],
  NEEDS_INFO: ["ACCEPTED", "DECLINED", "CANCELLED"],
  ACCEPTED: ["AWAITING_PAYMENT", "DECLINED", "CANCELLED"],
  INSPECTION_SCHEDULED: ["INSPECTED", "DECLINED", "CANCELLED"],
  INSPECTED: ["PURCHASED", "DECLINED", "CANCELLED"],
  PURCHASED: ["AWAITING_PAYMENT", "SHIPPED"],
  AWAITING_PAYMENT: ["PAYMENT_CONFIRMED", "CANCELLED"],
  PAYMENT_CONFIRMED: ["INSPECTION_SCHEDULED", "SHIPPED", "DECLINED", "CANCELLED"],
  SHIPPED: ["DELIVERED"],
  DELIVERED: ["CLOSED"],
  /* Legacy quote path — still transitionable for old rows */
  QUOTE_SENT: ["DECLINED"],
  APPROVED: ["PURCHASED", "CANCELLED"],
};

const TRADER_TRANSITIONS: Partial<Record<BrokerageStatus, BrokerageStatus[]>> = {
  /* Legacy */
  QUOTE_SENT: ["APPROVED", "REJECTED"],
  NEEDS_INFO: ["SUBMITTED", "CANCELLED"],
  SUBMITTED: ["CANCELLED"],
  ACCEPTED: ["CANCELLED"],
  INSPECTION_SCHEDULED: ["CANCELLED"],
  INSPECTED: ["CANCELLED"],
  AWAITING_PAYMENT: ["CANCELLED"],
  PAYMENT_CONFIRMED: ["CANCELLED"],
  SHIPPED: ["DELIVERED"],
};

export function canAdminTransition(from: string, to: string): boolean {
  return (ADMIN_TRANSITIONS[from as BrokerageStatus] ?? []).includes(
    to as BrokerageStatus
  );
}

export function canTraderTransition(from: string, to: string): boolean {
  return (TRADER_TRANSITIONS[from as BrokerageStatus] ?? []).includes(
    to as BrokerageStatus
  );
}

export function nextActor(status: string): "admin" | "trader" | "none" {
  switch (status) {
    case "SUBMITTED":
    case "ACCEPTED":
    case "INSPECTION_SCHEDULED":
    case "INSPECTED":
    case "PAYMENT_CONFIRMED":
    case "APPROVED":
    case "SHIPPED":
    case "DELIVERED":
    case "PURCHASED":
      return "admin";
    case "NEEDS_INFO":
    case "QUOTE_SENT":
    case "AWAITING_PAYMENT":
      return "trader";
    default:
      return "none";
  }
}

/** Terminal / inactive for KPI «active brokerage». */
export const BROKERAGE_TERMINAL: readonly BrokerageStatus[] = [
  "CLOSED",
  "DECLINED",
  "REJECTED",
  "CANCELLED",
];
