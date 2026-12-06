/**
 * Unit checks for return-policy tier edges, rounding, and panel visibility.
 * No DB / network.
 */
import assert from "node:assert/strict";
import {
  DEFAULT_RETURN_TIERS,
  findReturnTier,
  resolveReturnPolicy,
  roundUsd,
  windowBoundsFromDelivery,
} from "../lib/returns/policy";

const tiers = DEFAULT_RETURN_TIERS.map((t, i) => ({ ...t, id: `t${i}` }));

function expectWindow(price: number, days: number, changeOfMind: boolean) {
  const r = resolveReturnPolicy({
    priceUsd: price,
    enabled: true,
    tiers,
  });
  assert.equal(r.showPanel, true, `showPanel @ ${price}`);
  assert.equal(r.defectCovered, true, `defectCovered @ ${price}`);
  assert.equal(r.changeOfMindEligible, changeOfMind, `changeOfMind @ ${price}`);
  assert.equal(r.windowDays, days, `windowDays @ ${price}`);
}

function main() {
  assert.equal(roundUsd(99.994), 99.99);
  assert.equal(roundUsd(99.995), 100);
  assert.equal(roundUsd(100.001), 100);
  assert.equal(roundUsd(800.004), 800);

  assert.equal(findReturnTier(99.99, tiers)?.windowDays, 0);
  assert.equal(findReturnTier(100, tiers)?.windowDays, 14);
  assert.equal(findReturnTier(800, tiers)?.windowDays, 14);

  // Disabled → hide panel entirely
  const off = resolveReturnPolicy({ priceUsd: 200, enabled: false, tiers });
  assert.equal(off.showPanel, false);
  assert.equal(off.defectCovered, false);

  // Under $100: panel shows, defect covered, no change-of-mind
  expectWindow(80, 0, false);
  expectWindow(99.99, 0, false);

  // ≥ $100 → 14 days only
  expectWindow(100, 14, true);
  expectWindow(150, 14, true);
  expectWindow(151, 14, true);
  expectWindow(210, 14, true);
  expectWindow(211, 14, true);
  expectWindow(260, 14, true);
  expectWindow(400, 14, true);
  expectWindow(500, 14, true);
  expectWindow(700, 14, true);
  expectWindow(701, 14, true);
  expectWindow(800, 14, true);

  // Rounding into bands
  expectWindow(99.994, 0, false);
  expectWindow(100.001, 14, true);

  // Excluded product: panel + defect, no change-of-mind
  const excl = resolveReturnPolicy({
    priceUsd: 500,
    enabled: true,
    productExcluded: true,
    tiers,
  });
  assert.equal(excl.showPanel, true);
  assert.equal(excl.defectCovered, true);
  assert.equal(excl.changeOfMindEligible, false);

  // Product custom window overrides price tier
  const custom = resolveReturnPolicy({
    priceUsd: 50,
    enabled: true,
    customWindowDays: 10,
    tiers,
  });
  assert.equal(custom.changeOfMindEligible, true);
  assert.equal(custom.windowDays, 10);

  const start = new Date("2026-01-01T12:00:00.000Z");
  const bounds = windowBoundsFromDelivery(start, 14);
  assert.equal(bounds.startsAt.toISOString(), "2026-01-01T12:00:00.000Z");
  assert.equal(bounds.endsAt.toISOString(), "2026-01-15T12:00:00.000Z");

  assert.equal(tiers.length, 2, "two seed tiers (0 and 14)");
  assert.equal(findReturnTier(211, tiers)?.windowDays, 14);

  console.log("returns-policy-checks: OK");
}

main();
