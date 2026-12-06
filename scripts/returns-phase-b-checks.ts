/**
 * Phase B unit checks: draft/publish/restore transitions + permissions.
 * No DB / network.
 */
import assert from "node:assert/strict";
import {
  defaultPolicyPayload,
  draftDiffersFromLive,
  parsePolicyPayload,
  planPublish,
  planRestorePrevious,
  payloadFingerprint,
} from "../lib/returns/control-center";
import {
  canEditReturnPolicy,
  canReturns,
} from "../lib/returns/permissions";
import { resolveReturnPolicy } from "../lib/returns/policy";
import { DEFAULT_RETURN_TIERS } from "../lib/returns/policy";
import {
  computeReturnSla,
  slaWarnRatioFromPercent,
} from "../lib/returns/sla";

function main() {
  // Permissions — support cannot edit policy / templates / exceptions
  assert.equal(canEditReturnPolicy("owner"), true);
  assert.equal(canEditReturnPolicy("admin"), true);
  assert.equal(canEditReturnPolicy("support"), false);
  assert.equal(canReturns("support", "edit_policy"), false);
  assert.equal(canReturns("support", "template_reply"), true);

  const live = defaultPolicyPayload({
    enabled: true,
    copy: {
      ...defaultPolicyPayload().copy,
      introAr: "حي",
      introEn: "live",
      responseSlaDays: 3,
    },
  });
  const draft = defaultPolicyPayload({
    enabled: true,
    copy: {
      ...defaultPolicyPayload().copy,
      introAr: "مسودة",
      introEn: "draft",
      responseSlaDays: 5,
    },
    slaWarnPercent: 70,
  });

  assert.equal(draftDiffersFromLive(null, live), false);
  assert.equal(draftDiffersFromLive(live, live), false);
  assert.equal(draftDiffersFromLive(draft, live), true);

  const noDraft = planPublish({ live, draft: null });
  assert.ok("error" in noDraft && noDraft.error === "NO_DRAFT");

  const published = planPublish({ live, draft });
  assert.ok(!("error" in published));
  assert.equal(published.nextLive.copy.introAr, "مسودة");
  assert.equal(published.nextPrevious.copy.introAr, "حي");
  assert.equal(published.nextDraft.copy.introAr, "مسودة");
  // Buyer-visible change only after publish plan applies nextLive
  assert.notEqual(
    payloadFingerprint(published.nextLive),
    payloadFingerprint(live)
  );

  const noPrev = planRestorePrevious({ live: published.nextLive, previous: null });
  assert.ok("error" in noPrev && noPrev.error === "NO_PREVIOUS");

  const restored = planRestorePrevious({
    live: published.nextLive,
    previous: published.nextPrevious,
  });
  assert.ok(!("error" in restored));
  assert.equal(restored.nextLive.copy.introAr, "حي");
  assert.equal(restored.nextDraft.copy.introAr, "مسودة");

  const roundTrip = parsePolicyPayload(JSON.parse(JSON.stringify(draft)));
  assert.ok(roundTrip);
  assert.equal(roundTrip.copy.introEn, "draft");
  assert.equal(roundTrip.slaWarnPercent, 70);

  // Custom product window
  const tiers = DEFAULT_RETURN_TIERS.map((t, i) => ({ ...t, id: `t${i}` }));
  const custom = resolveReturnPolicy({
    priceUsd: 50,
    enabled: true,
    customWindowDays: 10,
    tiers,
  });
  assert.equal(custom.changeOfMindEligible, true);
  assert.equal(custom.windowDays, 10);

  const excludedWins = resolveReturnPolicy({
    priceUsd: 500,
    enabled: true,
    productExcluded: true,
    customWindowDays: 10,
    tiers,
  });
  assert.equal(excludedWins.changeOfMindEligible, false);
  assert.equal(excludedWins.windowDays, 0);

  // Configurable SLA warn percent
  assert.equal(slaWarnRatioFromPercent(80), 0.8);
  assert.equal(slaWarnRatioFromPercent(50), 0.5);
  const created = new Date("2026-12-01T00:00:00.000Z");
  const mid = new Date("2026-12-03T12:00:00.000Z"); // 2.5 / 5 = 0.5
  assert.equal(
    computeReturnSla({
      createdAt: created,
      responseSlaDays: 5,
      status: "PENDING",
      now: mid,
      warnRatio: 0.8,
    }).state,
    "ok"
  );
  assert.equal(
    computeReturnSla({
      createdAt: created,
      responseSlaDays: 5,
      status: "PENDING",
      now: mid,
      warnRatio: 0.4,
    }).state,
    "warn"
  );

  console.log("returns-phase-b-checks: ok");
}

main();
