/**
 * Phase A unit checks: permissions, SLA badges, eligibility strip.
 * No DB / network.
 */
import assert from "node:assert/strict";
import { buildEligibilityStrip } from "../lib/returns/eligibility";
import {
  canDecideOrRefundAmount,
  canEditReturnPolicy,
  canManageReturnsPermissions,
  canReturns,
  DEFAULT_SUPPORT_REFUND_LIMIT_USD,
} from "../lib/returns/permissions";
import { computeReturnSla, formatSlaRemaining } from "../lib/returns/sla";
import { RETURN_REQUEST_STATUSES } from "../lib/returns/types";

function main() {
  assert.ok(RETURN_REQUEST_STATUSES.includes("AWAITING_INFO"));
  assert.ok(RETURN_REQUEST_STATUSES.includes("AWAITING_ITEM"));
  assert.ok(RETURN_REQUEST_STATUSES.includes("REFUNDED"));
  assert.ok(RETURN_REQUEST_STATUSES.includes("PENDING"));

  assert.equal(canEditReturnPolicy("owner"), true);
  assert.equal(canEditReturnPolicy("admin"), true);
  assert.equal(canEditReturnPolicy("support"), false);
  assert.equal(canManageReturnsPermissions("owner"), true);
  assert.equal(canManageReturnsPermissions("admin"), false);
  assert.equal(canManageReturnsPermissions("support"), false);
  assert.equal(canReturns("support", "status"), true);
  assert.equal(canReturns("support", "export"), true);
  assert.equal(canReturns("support", "edit_policy"), false);

  assert.equal(canDecideOrRefundAmount("owner", 9999), true);
  assert.equal(canDecideOrRefundAmount("admin", 9999), true);
  assert.equal(
    canDecideOrRefundAmount("support", DEFAULT_SUPPORT_REFUND_LIMIT_USD),
    true
  );
  assert.equal(
    canDecideOrRefundAmount("support", DEFAULT_SUPPORT_REFUND_LIMIT_USD + 1),
    false
  );
  assert.equal(canDecideOrRefundAmount("support", -1), false);

  const created = new Date("2026-12-01T00:00:00.000Z");
  const slaDays = 5;
  const warnAt = new Date(created.getTime() + 4.1 * 24 * 60 * 60 * 1000);
  const overdueAt = new Date(created.getTime() + 6 * 24 * 60 * 60 * 1000);
  const okAt = new Date(created.getTime() + 1 * 24 * 60 * 60 * 1000);

  assert.equal(
    computeReturnSla({
      createdAt: created,
      responseSlaDays: slaDays,
      status: "PENDING",
      now: okAt,
    }).state,
    "ok"
  );
  assert.equal(
    computeReturnSla({
      createdAt: created,
      responseSlaDays: slaDays,
      status: "PENDING",
      now: warnAt,
    }).state,
    "warn"
  );
  assert.equal(
    computeReturnSla({
      createdAt: created,
      responseSlaDays: slaDays,
      status: "PENDING",
      now: overdueAt,
    }).state,
    "overdue"
  );
  assert.equal(
    computeReturnSla({
      createdAt: created,
      responseSlaDays: slaDays,
      status: "COMPLETED",
      now: overdueAt,
    }).state,
    "closed"
  );
  assert.ok(
    formatSlaRemaining(
      computeReturnSla({
        createdAt: created,
        responseSlaDays: slaDays,
        status: "PENDING",
        now: overdueAt,
      }),
      true
    ).includes("متأخر")
  );

  const eligible = buildEligibilityStrip({
    claimKind: "DEFECT",
    windowDays: 7,
    paidUsd: 200,
    deliveryStatus: "DELIVERED",
    windowStartsAt: "2026-12-01T00:00:00.000Z",
    windowEndsAt: "2026-12-08T00:00:00.000Z",
    now: new Date("2026-12-03T00:00:00.000Z"),
  });
  assert.equal(eligible.verdict, "eligible");
  assert.equal(eligible.dayInWindow, 3);

  const expired = buildEligibilityStrip({
    claimKind: "CHANGE_OF_MIND",
    windowDays: 14,
    paidUsd: 200,
    deliveryStatus: "DELIVERED",
    windowStartsAt: "2026-11-01T00:00:00.000Z",
    windowEndsAt: "2026-11-15T00:00:00.000Z",
    now: new Date("2026-12-01T00:00:00.000Z"),
  });
  assert.equal(expired.verdict, "window_expired");

  const noCom = buildEligibilityStrip({
    claimKind: "CHANGE_OF_MIND",
    windowDays: 0,
    paidUsd: 50,
    deliveryStatus: "DELIVERED",
    windowStartsAt: null,
    windowEndsAt: null,
  });
  assert.equal(noCom.verdict, "change_of_mind_unavailable");

  const pendingDelivery = buildEligibilityStrip({
    claimKind: "CHANGE_OF_MIND",
    windowDays: 14,
    paidUsd: 200,
    deliveryStatus: "IN_TRANSIT",
    windowStartsAt: null,
    windowEndsAt: null,
  });
  assert.equal(pendingDelivery.verdict, "delivery_pending");

  console.log("returns-phase-a-checks: ok");
}

main();
