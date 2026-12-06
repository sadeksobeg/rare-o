/**
 * Phase D — returns reporting aggregates.
 * Pure helpers are unit-tested; loaders hit Prisma.
 */
import { prisma } from "@/lib/db/prisma";
import { isTerminalReturnStatus } from "@/lib/returns/sla";

export type ReturnsProductReportRow = {
  productId: string;
  nameAr: string;
  nameEn: string;
  requestCount: number;
  refundedUsd: number;
  defectCount: number;
};

export type ReturnsClaimReportRow = {
  claimKind: string;
  count: number;
  sharePercent: number;
};

export type ReturnsAssigneeReportRow = {
  assigneeAdminId: string | null;
  assigneeName: string;
  openCount: number;
  closedCount: number;
  avgResolutionDays: number | null;
};

export type ReturnsMonthRefundRow = {
  month: string;
  refundedUsd: number;
  refundCount: number;
};

export type ReturnsReportsBundle = {
  totalRequests: number;
  closedCount: number;
  openCount: number;
  avgResolutionDays: number | null;
  byProduct: ReturnsProductReportRow[];
  byClaimKind: ReturnsClaimReportRow[];
  byAssignee: ReturnsAssigneeReportRow[];
  refundsByMonth: ReturnsMonthRefundRow[];
};

export function aggregateClaimShares(
  rows: { claimKind: string }[]
): ReturnsClaimReportRow[] {
  const map = new Map<string, number>();
  for (const r of rows) {
    const key = r.claimKind || "OTHER";
    map.set(key, (map.get(key) || 0) + 1);
  }
  const total = rows.length || 1;
  return [...map.entries()]
    .map(([claimKind, count]) => ({
      claimKind,
      count,
      sharePercent: Math.round((count / total) * 1000) / 10,
    }))
    .sort((a, b) => b.count - a.count);
}

export function aggregateProductRows(
  rows: {
    productId: string;
    nameAr: string;
    nameEn: string;
    claimKind: string;
    refundAmount: number | null;
  }[]
): ReturnsProductReportRow[] {
  const map = new Map<string, ReturnsProductReportRow>();
  for (const r of rows) {
    const cur = map.get(r.productId) || {
      productId: r.productId,
      nameAr: r.nameAr,
      nameEn: r.nameEn,
      requestCount: 0,
      refundedUsd: 0,
      defectCount: 0,
    };
    cur.requestCount += 1;
    if (r.claimKind === "DEFECT") cur.defectCount += 1;
    if (r.refundAmount != null && Number.isFinite(r.refundAmount)) {
      cur.refundedUsd += r.refundAmount;
    }
    map.set(r.productId, cur);
  }
  return [...map.values()]
    .map((r) => ({
      ...r,
      refundedUsd: Math.round(r.refundedUsd * 100) / 100,
    }))
    .sort((a, b) => b.requestCount - a.requestCount);
}

export function aggregateAssigneeRows(
  rows: {
    assigneeAdminId: string | null;
    assigneeName: string;
    status: string;
    createdAt: Date;
    updatedAt: Date;
  }[]
): ReturnsAssigneeReportRow[] {
  type Acc = {
    assigneeAdminId: string | null;
    assigneeName: string;
    openCount: number;
    closedCount: number;
    resolutionMs: number[];
  };
  const map = new Map<string, Acc>();
  for (const r of rows) {
    const key = r.assigneeAdminId || "__unassigned__";
    const cur = map.get(key) || {
      assigneeAdminId: r.assigneeAdminId,
      assigneeName: r.assigneeName || (r.assigneeAdminId ? "" : "—"),
      openCount: 0,
      closedCount: 0,
      resolutionMs: [] as number[],
    };
    if (isTerminalReturnStatus(r.status)) {
      cur.closedCount += 1;
      cur.resolutionMs.push(r.updatedAt.getTime() - r.createdAt.getTime());
    } else {
      cur.openCount += 1;
    }
    map.set(key, cur);
  }
  return [...map.values()]
    .map((a) => ({
      assigneeAdminId: a.assigneeAdminId,
      assigneeName: a.assigneeName || "—",
      openCount: a.openCount,
      closedCount: a.closedCount,
      avgResolutionDays: a.resolutionMs.length
        ? Math.round(
            (a.resolutionMs.reduce((s, n) => s + n, 0) /
              a.resolutionMs.length /
              (24 * 60 * 60 * 1000)) *
              10
          ) / 10
        : null,
    }))
    .sort((a, b) => b.closedCount + b.openCount - (a.closedCount + a.openCount));
}

export function aggregateRefundsByMonth(
  rows: { refundedAt: Date; refundAmount: number }[],
  months = 6
): ReturnsMonthRefundRow[] {
  const now = new Date();
  const keys: string[] = [];
  for (let i = months - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    keys.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`);
  }
  const map = new Map(keys.map((k) => [k, { month: k, refundedUsd: 0, refundCount: 0 }]));
  for (const r of rows) {
    const k = `${r.refundedAt.getFullYear()}-${String(r.refundedAt.getMonth() + 1).padStart(2, "0")}`;
    const cur = map.get(k);
    if (!cur) continue;
    cur.refundCount += 1;
    cur.refundedUsd += r.refundAmount;
  }
  return keys.map((k) => {
    const row = map.get(k)!;
    return {
      ...row,
      refundedUsd: Math.round(row.refundedUsd * 100) / 100,
    };
  });
}

export function buildReportsCsv(bundle: ReturnsReportsBundle, ar: boolean): string {
  const escape = (v: string | number | null) => {
    const s = v == null ? "" : String(v);
    if (/[",\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
    return s;
  };
  const lines: string[] = [];
  lines.push("section,key,value");
  lines.push(`summary,totalRequests,${bundle.totalRequests}`);
  lines.push(`summary,openCount,${bundle.openCount}`);
  lines.push(`summary,closedCount,${bundle.closedCount}`);
  lines.push(
    `summary,avgResolutionDays,${bundle.avgResolutionDays ?? ""}`
  );
  for (const p of bundle.byProduct) {
    lines.push(
      [
        "byProduct",
        escape(ar ? p.nameAr : p.nameEn),
        escape(
          `requests=${p.requestCount};defects=${p.defectCount};refundedUsd=${p.refundedUsd}`
        ),
      ].join(",")
    );
  }
  for (const c of bundle.byClaimKind) {
    lines.push(
      ["byClaimKind", escape(c.claimKind), escape(`${c.count};${c.sharePercent}%`)].join(
        ","
      )
    );
  }
  for (const a of bundle.byAssignee) {
    lines.push(
      [
        "byAssignee",
        escape(a.assigneeName),
        escape(
          `open=${a.openCount};closed=${a.closedCount};avgDays=${a.avgResolutionDays ?? ""}`
        ),
      ].join(",")
    );
  }
  for (const m of bundle.refundsByMonth) {
    lines.push(
      [
        "refundsByMonth",
        escape(m.month),
        escape(`usd=${m.refundedUsd};count=${m.refundCount}`),
      ].join(",")
    );
  }
  return lines.join("\n");
}

export async function loadReturnsReportsBundle(
  take = 2000
): Promise<ReturnsReportsBundle> {
  const rows = await prisma.returnRequest.findMany({
    orderBy: { createdAt: "desc" },
    take,
    select: {
      productId: true,
      claimKind: true,
      status: true,
      assigneeAdminId: true,
      assigneeName: true,
      refundAmount: true,
      refundedAt: true,
      createdAt: true,
      updatedAt: true,
      product: { select: { nameAr: true, nameEn: true } },
    },
  });

  const byProduct = aggregateProductRows(
    rows.map((r) => ({
      productId: r.productId,
      nameAr: r.product.nameAr,
      nameEn: r.product.nameEn,
      claimKind: r.claimKind,
      refundAmount: r.refundAmount != null ? Number(r.refundAmount) : null,
    }))
  );
  const byClaimKind = aggregateClaimShares(rows);
  const byAssignee = aggregateAssigneeRows(rows);
  const refundsByMonth = aggregateRefundsByMonth(
    rows
      .filter((r) => r.refundedAt && r.refundAmount != null)
      .map((r) => ({
        refundedAt: r.refundedAt!,
        refundAmount: Number(r.refundAmount),
      }))
  );

  const closed = rows.filter((r) => isTerminalReturnStatus(r.status));
  let avgResolutionDays: number | null = null;
  if (closed.length) {
    const sum = closed.reduce(
      (acc, r) => acc + (r.updatedAt.getTime() - r.createdAt.getTime()),
      0
    );
    avgResolutionDays =
      Math.round((sum / closed.length / (24 * 60 * 60 * 1000)) * 10) / 10;
  }

  return {
    totalRequests: rows.length,
    closedCount: closed.length,
    openCount: rows.length - closed.length,
    avgResolutionDays,
    byProduct: byProduct.slice(0, 50),
    byClaimKind,
    byAssignee: byAssignee.slice(0, 40),
    refundsByMonth,
  };
}
