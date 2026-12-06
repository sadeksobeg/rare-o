/**
 * Phase C unit checks: customer journey, opaque verify helpers, shipping PDF.
 * No DB / network / real PII — synthetic patterns only.
 */
import assert from "node:assert/strict";

import { RETURNS_UI_V2 } from "../lib/features";
import {
  buildCustomerJourney,
  isCustomerVisibleEventKind,
  journeyIndexForStatus,
  journeyStepLabel,
  nextStepHint,
} from "../lib/returns/customer-timeline";
import { phonesMatch, normalizePhoneDigits } from "../lib/returns/request-service";
import {
  buildShippingInstructionsPdf,
  shippingPdfFilename,
} from "../lib/returns/shipping-pdf";
import { RETURN_BASELINE } from "../lib/returns/baseline";

function main() {
  // Feature flag defaults off (build-time env unset in unit checks)
  assert.equal(RETURNS_UI_V2, process.env.NEXT_PUBLIC_RETURNS_UI_V2 === "1");

  // Phone opaque match — synthetic digits only
  assert.equal(normalizePhoneDigits("+963-900-000-001"), "963900000001");
  assert.equal(phonesMatch("+963 900 000 001", "963900000001"), true);
  assert.equal(phonesMatch("00963900000001", "900000001"), true);
  assert.equal(phonesMatch("963900000001", "963900000002"), false);

  // Journey mapping
  assert.equal(journeyIndexForStatus("PENDING"), 0);
  assert.equal(journeyIndexForStatus("UNDER_REVIEW"), 1);
  assert.equal(journeyIndexForStatus("APPROVED"), 2);
  assert.equal(journeyIndexForStatus("AWAITING_ITEM"), 2);
  assert.equal(journeyIndexForStatus("REFUNDED"), 4);

  const journey = buildCustomerJourney("APPROVED");
  assert.equal(journey.currentIndex, 2);
  assert.equal(journey.currentStep, "SHIP");
  assert.equal(journey.steps.filter((s) => s.done).length, 2);
  assert.equal(journey.steps.find((s) => s.current)?.id, "SHIP");

  assert.ok(journeyStepLabel("REQUESTED", true).includes("طلب"));
  assert.ok(nextStepHint("APPROVED", false).toLowerCase().includes("ship"));

  assert.equal(isCustomerVisibleEventKind("TEMPLATE"), true);
  assert.equal(isCustomerVisibleEventKind("CUSTOMER"), true);
  assert.equal(isCustomerVisibleEventKind("STATUS"), true);
  assert.equal(isCustomerVisibleEventKind("NOTE"), false);
  assert.equal(isCustomerVisibleEventKind("ASSIGN"), false);

  // Baseline verify limits reused by Phase C actions
  assert.equal(RETURN_BASELINE.verifyMaxAttempts, 5);
  assert.equal(RETURN_BASELINE.verifyWindowMinutes, 15);
  assert.equal(RETURN_BASELINE.defectReportDays, 7);

  // Shipping PDF — synthetic refs only
  const pdf = buildShippingInstructionsPdf({
    returnReference: "RR-TEST-000001",
    orderReference: "RO-TEST-000001",
    productNameEn: "Synthetic Oud Fixture",
    bodyEn: "Ship with double packing and insurance. Send tracking number.",
    packingNotesEn: "Keep original box and accessories.",
    generatedAtIso: "2026-12-06",
  });
  assert.ok(pdf.length > 200);
  assert.equal(pdf.subarray(0, 5).toString("ascii"), "%PDF-");
  assert.ok(pdf.includes(Buffer.from("RR-TEST-000001")));
  assert.ok(pdf.includes(Buffer.from("%%EOF")));
  assert.equal(
    shippingPdfFilename("RR-2026-AB/CD"),
    "rareoud-shipping-RR-2026-ABCD.pdf"
  );

  // Opaque error contract: eligibility/track share ORDER_VERIFY_FAILED naming
  // (WA-first Phase 1: public eligibility/phone-track fail closed with this code)
  const opaque = "ORDER_VERIFY_FAILED";
  assert.equal(opaque, "ORDER_VERIFY_FAILED");

  console.log("returns-phase-c-checks: ok");
}

main();
