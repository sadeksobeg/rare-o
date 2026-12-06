/**
 * Phase D unit checks: reports aggregates, audit before/after, notify scrubbing, permissions.
 * No DB / network.
 */
import assert from "node:assert/strict";
import {
  auditBeforeAfterMeta,
  auditDiff,
  sanitizeAuditValue,
} from "../lib/returns/audit-diff";
import { buildReturnsAuditCsv } from "../lib/returns/audit-list";
import { buildReturnsCsv } from "../lib/returns/admin-service";
import {
  largeRefundThresholdUsd,
  returnsOpsForceEnabled,
  returnsOpsTransportConfigured,
  scrubOpsPayload,
} from "../lib/returns/notify-ops";
import {
  canEditReturnPolicy,
  canReturns,
} from "../lib/returns/permissions";
import {
  aggregateAssigneeRows,
  aggregateClaimShares,
  aggregateProductRows,
  aggregateRefundsByMonth,
  buildReportsCsv,
} from "../lib/returns/reports";

function main() {
  // Permissions — reports/export/audit_view
  assert.equal(canReturns("owner", "export"), true);
  assert.equal(canReturns("admin", "export"), true);
  assert.equal(canReturns("support", "export"), true);
  assert.equal(canReturns("owner", "audit_view"), true);
  assert.equal(canReturns("admin", "audit_view"), true);
  assert.equal(canReturns("support", "audit_view"), true);
  assert.equal(canEditReturnPolicy("support"), false);

  // Audit sanitize strips PII
  const scrubbed = sanitizeAuditValue({
    status: "PENDING",
    customerName: "Secret",
    customerPhone: "+000",
    customerEmail: "x@y.z",
    photoPaths: ["/a.jpg"],
    amount: 10,
  }) as Record<string, unknown>;
  assert.equal(scrubbed.status, "PENDING");
  assert.equal(scrubbed.amount, 10);
  assert.equal("customerName" in scrubbed, false);
  assert.equal("customerPhone" in scrubbed, false);
  assert.equal("customerEmail" in scrubbed, false);
  assert.equal("photoPaths" in scrubbed, false);

  const changes = auditDiff(
    { status: "PENDING", refundAmount: null },
    { status: "REFUNDED", refundAmount: 120 }
  );
  assert.ok(changes.some((c) => c.field === "status" && c.from === "PENDING"));
  assert.ok(changes.some((c) => c.field === "refundAmount" && c.to === 120));

  const meta = auditBeforeAfterMeta({
    before: { status: "PENDING", customerName: "nope" },
    after: { status: "APPROVED" },
  });
  assert.ok(meta.before && typeof meta.before === "object");
  assert.equal("customerName" in (meta.before as object), false);
  assert.ok(Array.isArray(meta.changes));

  // Reports aggregates
  const products = aggregateProductRows([
    {
      productId: "p1",
      nameAr: "أ",
      nameEn: "A",
      claimKind: "DEFECT",
      refundAmount: 50,
    },
    {
      productId: "p1",
      nameAr: "أ",
      nameEn: "A",
      claimKind: "CHANGE_OF_MIND",
      refundAmount: null,
    },
    {
      productId: "p2",
      nameAr: "ب",
      nameEn: "B",
      claimKind: "DEFECT",
      refundAmount: 10,
    },
  ]);
  assert.equal(products[0].productId, "p1");
  assert.equal(products[0].requestCount, 2);
  assert.equal(products[0].defectCount, 1);
  assert.equal(products[0].refundedUsd, 50);

  const claims = aggregateClaimShares([
    { claimKind: "DEFECT" },
    { claimKind: "DEFECT" },
    { claimKind: "CHANGE_OF_MIND" },
  ]);
  assert.equal(claims[0].claimKind, "DEFECT");
  assert.equal(claims[0].count, 2);
  assert.equal(claims[0].sharePercent, 66.7);

  const assignees = aggregateAssigneeRows([
    {
      assigneeAdminId: "a1",
      assigneeName: "Sara",
      status: "PENDING",
      createdAt: new Date("2026-12-01T00:00:00Z"),
      updatedAt: new Date("2026-12-01T00:00:00Z"),
    },
    {
      assigneeAdminId: "a1",
      assigneeName: "Sara",
      status: "COMPLETED",
      createdAt: new Date("2026-12-01T00:00:00Z"),
      updatedAt: new Date("2026-12-03T00:00:00Z"),
    },
  ]);
  assert.equal(assignees[0].assigneeName, "Sara");
  assert.equal(assignees[0].openCount, 1);
  assert.equal(assignees[0].closedCount, 1);
  assert.equal(assignees[0].avgResolutionDays, 2);

  const months = aggregateRefundsByMonth(
    [
      { refundedAt: new Date(), refundAmount: 100 },
      { refundedAt: new Date(), refundAmount: 25.5 },
    ],
    3
  );
  assert.equal(months.length, 3);
  assert.equal(months[months.length - 1].refundedUsd, 125.5);
  assert.equal(months[months.length - 1].refundCount, 2);

  const reportCsv = buildReportsCsv(
    {
      totalRequests: 3,
      openCount: 1,
      closedCount: 2,
      avgResolutionDays: 2,
      byProduct: products,
      byClaimKind: claims,
      byAssignee: assignees,
      refundsByMonth: months,
    },
    false
  );
  assert.ok(reportCsv.includes("section,key,value"));
  assert.ok(reportCsv.includes("byProduct"));

  // Deepened board CSV — hideCustomer
  const withPii = buildReturnsCsv(
    [
      {
        reference: "RR-1",
        status: "PENDING",
        claimKind: "DEFECT",
        customerName: "Ali",
        customerPhone: "+1",
        priceUsd: 10,
        paidUsd: 10,
        orderReference: "RO-1",
        windowDays: 14,
        deliveryStatus: "DELIVERED",
        refundAmount: null,
        refundedAt: null,
        assigneeName: "Sara",
        createdAt: "2026-12-01T00:00:00.000Z",
        updatedAt: "2026-12-01T00:00:00.000Z",
        productName: "Oud",
      },
    ],
    { hideCustomer: false }
  );
  assert.ok(withPii.includes("customerName"));
  assert.ok(withPii.includes("Ali"));
  assert.ok(withPii.includes("orderReference"));
  assert.ok(withPii.includes("paidUsd"));

  const hidden = buildReturnsCsv(
    [
      {
        reference: "RR-1",
        status: "PENDING",
        claimKind: "DEFECT",
        customerName: "Ali",
        customerPhone: "+1",
        priceUsd: 10,
        assigneeName: "",
        createdAt: "2026-12-01T00:00:00.000Z",
        productName: "Oud",
      },
    ],
    { hideCustomer: true }
  );
  assert.equal(hidden.includes("customerName"), false);
  assert.equal(hidden.includes("Ali"), false);

  // Notify scrubbing — no PII keys ever
  const payload = scrubOpsPayload({
    event: "return_request.created",
    reference: "RR-ABC",
    claimKind: "DEFECT",
    status: "PENDING",
    amountUsd: 1500.555,
  });
  assert.equal(payload.reference, "RR-ABC");
  assert.equal(payload.amountUsd, 1500.56);
  assert.equal("customerName" in payload, false);
  assert.equal("customerPhone" in payload, false);

  // Transport defaults off without env
  assert.equal(returnsOpsTransportConfigured(), false);
  assert.equal(returnsOpsForceEnabled(""), false);
  assert.equal(returnsOpsForceEnabled("1"), true);
  assert.equal(largeRefundThresholdUsd(""), 1000);
  assert.equal(largeRefundThresholdUsd("2500"), 2500);

  const auditCsv = buildReturnsAuditCsv([
    {
      id: "1",
      createdAt: "2026-12-06T00:00:00.000Z",
      adminId: "a1",
      adminName: "Owner",
      action: "returns.policy.published",
      target: "ReturnPolicyConfig:default",
      ip: "127.0.0.1",
      before: { enabled: false },
      after: { enabled: true },
      changes: [{ field: "enabled", from: false, to: true }],
    },
  ]);
  assert.ok(auditCsv.includes("before"));
  assert.ok(auditCsv.includes("enabled"));

  console.log("returns-phase-d-checks: ok");
}

main();
