/**
 * Fails if DEFAULT seed drifts from BASELINE v1.0 contract.
 */
import assert from "node:assert/strict";
import {
  RETURN_BASELINE,
  baselineCopy,
  baselineTiers,
  detectBaselineWarnings,
} from "../lib/returns/baseline";
import { DEFAULT_RETURN_COPY, DEFAULT_RETURN_TIERS } from "../lib/returns/policy";

function main() {
  assert.equal(RETURN_BASELINE.version, "1.0");
  assert.equal(RETURN_BASELINE.changeOfMindDays, 14);
  assert.equal(RETURN_BASELINE.under100WindowDays, 0);
  assert.equal(RETURN_BASELINE.defectReportDays, 7);

  assert.equal(DEFAULT_RETURN_TIERS.length, 2);
  assert.equal(DEFAULT_RETURN_TIERS[0]?.windowDays, 0);
  assert.equal(DEFAULT_RETURN_TIERS[0]?.maxUsd, 99.99);
  assert.equal(DEFAULT_RETURN_TIERS[1]?.windowDays, 14);
  assert.equal(DEFAULT_RETURN_TIERS[1]?.minUsd, 100);
  assert.equal(DEFAULT_RETURN_TIERS[1]?.maxUsd, null);

  assert.equal(DEFAULT_RETURN_COPY.responseSlaDays, 3);
  assert.match(DEFAULT_RETURN_COPY.defectCoverAr, /7/);
  assert.match(DEFAULT_RETURN_COPY.returnShippingAr, /أصلية/);
  assert.match(DEFAULT_RETURN_COPY.changeOfMindAr, /14/);

  const copy = baselineCopy();
  const tiers = baselineTiers();
  assert.equal(copy.defectCoverAr, DEFAULT_RETURN_COPY.defectCoverAr);
  assert.equal(tiers[1]?.windowDays, 14);

  const ok = detectBaselineWarnings({
    tiers: DEFAULT_RETURN_TIERS.map((t) => ({ ...t })),
    copy: DEFAULT_RETURN_COPY,
    enabled: true,
  });
  assert.equal(ok.length, 0, `baseline seed should not warn: ${ok.join(",")}`);

  const warn = detectBaselineWarnings({
    tiers: [
      { minUsd: 0, maxUsd: 99.99, windowDays: 0, active: true },
      { minUsd: 100, maxUsd: null, windowDays: 7, active: true },
    ],
    copy: {
      ...DEFAULT_RETURN_COPY,
      returnShippingAr: "المشتري يتحمل الشحن",
      returnShippingEn: "Buyer pays shipping",
    },
    enabled: true,
  });
  assert.ok(warn.includes("COM_WINDOW_BELOW_14:100-inf=7"));
  assert.ok(warn.includes("ORIGINAL_SHIPPING_REFUND_TEXT_MISSING"));

  console.log("returns-baseline-checks: OK");
}

main();
