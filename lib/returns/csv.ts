/** Returns CSV export — pure, so the admin list can build it in the browser. */
export type ReturnsCsvRow = {
  reference: string;
  status: string;
  claimKind: string;
  customerName: string;
  customerPhone: string;
  priceUsd: number;
  paidUsd?: number;
  orderReference?: string;
  windowDays?: number;
  deliveryStatus?: string;
  refundAmount?: number | null;
  refundedAt?: string | null;
  assigneeName: string;
  createdAt: string;
  updatedAt?: string;
  productName: string;
};

/** Deepened Phase D CSV — optional customer columns for privacy. */
export function buildReturnsCsv(
  rows: ReturnsCsvRow[],
  opts?: { hideCustomer?: boolean }
): string {
  const header = [
    "reference",
    "status",
    "claimKind",
    "product",
    "orderReference",
    "priceUsd",
    "paidUsd",
    "windowDays",
    "deliveryStatus",
    "refundAmount",
    "refundedAt",
    "assignee",
    "createdAt",
    "updatedAt",
    ...(opts?.hideCustomer ? [] : ["customerName", "customerPhone"]),
  ];
  const escape = (v: string | number | null | undefined) => {
    const s = v == null ? "" : String(v);
    if (/[",\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
    return s;
  };
  const lines = [header.join(",")];
  for (const r of rows) {
    const cols = [
      r.reference,
      r.status,
      r.claimKind,
      r.productName,
      r.orderReference ?? "",
      r.priceUsd,
      r.paidUsd ?? r.priceUsd,
      r.windowDays ?? "",
      r.deliveryStatus ?? "",
      r.refundAmount ?? "",
      r.refundedAt ?? "",
      r.assigneeName || "",
      r.createdAt,
      r.updatedAt ?? "",
      ...(opts?.hideCustomer ? [] : [r.customerName, r.customerPhone]),
    ];
    lines.push(cols.map(escape).join(","));
  }
  return lines.join("\n");
}
