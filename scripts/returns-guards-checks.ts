/**
 * Returns simple guards — pure checks, no DB, no PII.
 * Status flow (no reopen after close, no refund on a rejected file),
 * refund ceiling, and the customer-facing WhatsApp message wording.
 */
import {
  RETURNS_MESSAGE_MARKER,
  inboxChatKind,
  stripHandoffMarkerLine,
  systemTagsForInboundText,
} from "../lib/whatsapp/messaging/chat-kind";
import assert from "node:assert/strict";

import {
  allowedNextReturnStatuses,
  canMoveReturnStatus,
  maxRefundUsd,
  RETURN_REFUNDABLE_STATUSES,
  RETURN_STATUS_FLOW,
} from "../lib/returns/status-flow";
import { RETURN_REQUEST_STATUSES } from "../lib/returns/types";
import {
  buildReturnsWaHandoffMessage,
  RETURNS_WA_TAG,
} from "../lib/returns/wa-handoff";
import { buildCustomerJourney } from "../lib/returns/customer-timeline";

function main() {
  // Every status has a flow entry, every target is a real status.
  for (const s of RETURN_REQUEST_STATUSES) {
    assert.ok(Array.isArray(RETURN_STATUS_FLOW[s]), `flow for ${s}`);
    for (const t of RETURN_STATUS_FLOW[s]) {
      assert.ok(RETURN_REQUEST_STATUSES.includes(t), `${s} → ${t} is a status`);
      assert.notEqual(s, t, `${s} does not loop to itself`);
    }
  }

  // Closed files never reopen.
  assert.equal(allowedNextReturnStatuses("COMPLETED").length, 0);
  assert.equal(allowedNextReturnStatuses("CANCELLED").length, 0);
  assert.equal(canMoveReturnStatus("COMPLETED", "PENDING"), false);
  assert.equal(canMoveReturnStatus("CANCELLED", "APPROVED"), false);

  // No refund straight from a rejected or new file.
  assert.equal(canMoveReturnStatus("REJECTED", "REFUNDED"), false);
  assert.equal(canMoveReturnStatus("PENDING", "REFUNDED"), false);
  assert.ok(!RETURN_REFUNDABLE_STATUSES.includes("REJECTED"));
  assert.ok(!RETURN_REFUNDABLE_STATUSES.includes("PENDING"));

  // Normal path works.
  assert.ok(canMoveReturnStatus("PENDING", "UNDER_REVIEW"));
  assert.ok(canMoveReturnStatus("UNDER_REVIEW", "APPROVED"));
  assert.ok(canMoveReturnStatus("APPROVED", "AWAITING_ITEM"));
  assert.ok(canMoveReturnStatus("AWAITING_ITEM", "REFUNDED"));
  assert.ok(canMoveReturnStatus("REFUNDED", "COMPLETED"));
  assert.ok(canMoveReturnStatus("REJECTED", "UNDER_REVIEW"), "appeal");
  assert.equal(canMoveReturnStatus("APPROVED", "APPROVED"), false);
  assert.equal(canMoveReturnStatus("NOT_A_STATUS", "APPROVED"), false);

  // Refund ceiling.
  assert.equal(maxRefundUsd({ paidUsd: 150, claimKind: "CHANGE_OF_MIND", outboundShippingUsd: 40 }), 150);
  assert.equal(maxRefundUsd({ paidUsd: 150, claimKind: "DEFECT", outboundShippingUsd: 40 }), 190);
  assert.equal(maxRefundUsd({ paidUsd: 150, claimKind: "NOT_AS_DESCRIBED", outboundShippingUsd: null }), 150);
  assert.equal(maxRefundUsd({ paidUsd: Number.NaN, claimKind: "DEFECT" }), 0);
  assert.equal(maxRefundUsd({ paidUsd: 99.995, claimKind: "DEFECT", outboundShippingUsd: 0.004 }), 100);

  // Customer message: tagged, readable, no internal field names.
  const ar = buildReturnsWaHandoffMessage({
    locale: "ar",
    intent: "DEFECT",
    orderReference: "RO-TEST-000001",
    productName: "عود تجريبي",
    productSlug: "test-oud",
  });
  assert.ok(ar.startsWith(RETURNS_WA_TAG));
  assert.ok(ar.includes("#DEFECT"), "intent stays searchable");
  assert.ok(!ar.includes("Intent code"), "no English field label in Arabic");
  assert.ok(!ar.includes("Slug:"), "no internal slug label");
  assert.ok(ar.includes("/product/test-oud"), "piece link instead of slug");

  // Journey: rejected / cancelled are not shown as a refund.
  const rejected = buildCustomerJourney("REJECTED");
  assert.equal(rejected.outcome, "REJECTED");
  const cancelled = buildCustomerJourney("CANCELLED");
  assert.equal(cancelled.outcome, "CANCELLED");
  const refunded = buildCustomerJourney("REFUNDED");
  assert.equal(refunded.outcome, "REFUNDED");
  const repl = buildCustomerJourney("REPLACEMENT_PENDING");
  assert.equal(repl.currentStep, "RESOLVE");

  // Inbox: a return message labels its chat as a return, over the retail link.
  assert.equal(RETURNS_MESSAGE_MARKER, RETURNS_WA_TAG);
  const waText = buildReturnsWaHandoffMessage({
    locale: "ar",
    intent: "DEFECT",
    orderReference: "RO-2026-ABC123",
    customerName: "",
    customerPhone: "",
    productName: "عود",
    productSlug: "",
    note: "",
  });
  assert.deepEqual(systemTagsForInboundText(waText), ["returns"]);
  assert.deepEqual(systemTagsForInboundText("مرحباً، أريد طلب RO-2026-ABC123"), []);
  assert.equal(
    inboxChatKind({ tags: ["returns"], linkType: "retail_request", isTrader: false }),
    "returns"
  );
  assert.equal(inboxChatKind({ tags: [], linkType: "retail_request", isTrader: false }), "retail");
  assert.equal(
    inboxChatKind({ tags: [], linkType: "retail_request", isTrader: false, texts: [waText] }),
    "returns"
  );
  assert.equal(inboxChatKind({ tags: [], linkType: "none", isTrader: true }), "trader");
  assert.equal(inboxChatKind({ tags: [], linkType: "none", isTrader: false }), "general");
  assert.ok(!stripHandoffMarkerLine(waText).includes("[RAREOUD-RETURNS]"));

  console.log("returns-guards-checks: OK");
}

main();
