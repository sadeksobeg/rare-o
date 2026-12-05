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
  assert.equal(findReturnTier(100, tiers)?.windowDays, 4);
  assert.equal(findReturnTier(800, tiers)?.windowDays, 14);

  // Disabled → hide panel entirely
  const off = resolveReturnPolicy({ priceUsd: 200, enabled: false, tiers });
  assert.equal(off.showPanel, false);
  assert.equal(off.defectCovered, false);

  // Under $100: panel shows, defect covered, no change-of-mind
  expectWindow(80, 0, false);
  expectWindow(99.99, 0, false);

  // Edges
  expectWindow(100, 4, true);
  expectWindow(150, 4, true);
  expectWindow(151, 7, true);
  expectWindow(210, 7, true);
  expectWindow(211, 15, true);
  expectWindow(400, 15, true);
  expectWindow(401, 20, true);
  expectWindow(700, 20, true);
  expectWindow(701, 14, true);
  expectWindow(800, 14, true);

  // Rounding into bands
  expectWindow(99.994, 0, false);
  expectWindow(100.001, 4, true);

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

  const start = new Date("2026-01-01T12:00:00.000Z");
  const bounds = windowBoundsFromDelivery(start, 4);
  assert.equal(bounds.startsAt.toISOString(), "2026-01-01T12:00:00.000Z");
  assert.equal(bounds.endsAt.toISOString(), "2026-01-05T12:00:00.000Z");

  // Mid bands lengthen with price; top band is capped at 14 (owner 2026-12-05).
  const w100 = findReturnTier(120, tiers)!.windowDays;
  const w500 = findReturnTier(500, tiers)!.windowDays;
  const w800 = findReturnTier(800, tiers)!.windowDays;
  assert.ok(w500 > w100, "mid bands lengthen with price");
  assert.equal(w800, 14, "top band capped at 14 days");

  console.log("returns-policy-checks: OK");
}

main();
