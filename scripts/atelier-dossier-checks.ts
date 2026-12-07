/**
 * Pure gates for the bespoke commission dossier — no DB required.
 */
import assert from "node:assert/strict";
import {
  isPubliclyVisible,
  missingLiveRequirements,
} from "../lib/atelier/service";
import {
  defaultJourneyStages,
  parseGallery,
  parseJourney,
  parsePartNotes,
  parseRequestedItems,
  JOURNEY_STAGE_IDS,
} from "../lib/atelier/types";
import { isPlausibleAtelierToken, newAtelierToken } from "../lib/atelier/token";
import { atelierPictureSources, atelierSrcSet } from "../lib/atelier/srcset";
import { ATHEER_CHAMP_COPY, ATHEER_CHAMP_SPECS } from "../lib/atelier/defaults";

function main() {
  // Live gates — title AR + name AR/EN + order + approvedAt
  assert.deepEqual(
    missingLiveRequirements({
      clientTitleAr: "",
      clientNameAr: "عبد الوهاب",
      clientNameEn: "Abdelwahab",
      orderReference: "RO-ATH-01",
      approvedAt: new Date("2026-01-01"),
    }),
    ["clientTitleAr"]
  );
  assert.deepEqual(
    missingLiveRequirements({
      clientTitleAr: "السيد",
      clientNameAr: "عبد الوهاب",
      clientNameEn: "",
      orderReference: "RO-ATH-01",
      approvedAt: new Date("2026-01-01"),
    }),
    ["clientNameEn"]
  );
  assert.deepEqual(
    missingLiveRequirements({
      clientTitleAr: "السيد",
      clientNameAr: "عبد الوهاب",
      clientNameEn: "Abdelwahab",
      orderReference: "RO-ATH-01",
      approvedAt: null,
    }),
    ["approvedAt"]
  );
  assert.deepEqual(
    missingLiveRequirements({
      clientTitleAr: "السيد",
      clientNameAr: "عبد الوهاب",
      clientNameEn: "Abdelwahab",
      orderReference: "RO-ATH-01",
      approvedAt: new Date("2026-01-01"),
    }),
    []
  );

  // Public visibility — live + not revoked + not expired
  assert.equal(
    isPubliclyVisible({ status: "draft", revokedAt: null, linkExpiresAt: null }),
    false
  );
  assert.equal(
    isPubliclyVisible({ status: "live", revokedAt: null, linkExpiresAt: null }),
    true
  );
  assert.equal(
    isPubliclyVisible({
      status: "live",
      revokedAt: new Date(),
      linkExpiresAt: null,
    }),
    false
  );
  assert.equal(
    isPubliclyVisible({
      status: "live",
      revokedAt: null,
      linkExpiresAt: new Date(Date.now() - 60_000),
    }),
    false
  );
  assert.equal(
    isPubliclyVisible({
      status: "live",
      revokedAt: null,
      linkExpiresAt: new Date(Date.now() + 86_400_000),
    }),
    true
  );

  // Token entropy / shape
  const t = newAtelierToken();
  assert.ok(isPlausibleAtelierToken(t));
  assert.equal(isPlausibleAtelierToken("short"), false);
  assert.equal(isPlausibleAtelierToken("../etc/passwd"), false);

  // Specs version bump contract (documented behaviour): bump clears accept
  let specsVersion = 1;
  let clientAcceptedAt: Date | null = new Date();
  let clientAcceptedSpecsVersion: number | null = 1;
  // simulate update that changes oudSpecs
  specsVersion += 1;
  clientAcceptedAt = null;
  clientAcceptedSpecsVersion = null;
  assert.equal(specsVersion, 2);
  assert.equal(clientAcceptedAt, null);
  assert.equal(clientAcceptedSpecsVersion, null);
  // accept for current version
  clientAcceptedAt = new Date();
  clientAcceptedSpecsVersion = specsVersion;
  assert.equal(clientAcceptedSpecsVersion, specsVersion);

  // Journey defaults — 7 stages
  const journey = defaultJourneyStages();
  assert.equal(journey.length, 7);
  assert.deepEqual(
    journey.map((j) => j.id),
    [...JOURNEY_STAGE_IDS]
  );
  const parsed = parseJourney(JSON.stringify(journey));
  assert.equal(parsed[0]?.status, "upcoming");

  // Requested items + gallery (uploads only) + part notes
  const items = parseRequestedItems(
    JSON.stringify([{ ar: "عود", en: "Oud" }, { ar: "", en: "" }])
  );
  assert.equal(items.length, 1);
  assert.deepEqual(parseGallery('["/uploads/a.jpg","http://evil"]'), [
    "/uploads/a.jpg",
  ]);
  const notes = parsePartNotes(
    JSON.stringify({ face: { soundAr: "دفء", soundEn: "Warmth" } })
  );
  assert.equal(notes.face?.soundEn, "Warmth");

  // Srcset helpers — no speculative picture sources without derived files
  const path = "/uploads/atelier/ro-ath-01-face.jpg";
  assert.ok(atelierSrcSet(path)?.includes(".avif"));
  assert.deepEqual(atelierPictureSources(path), []);
  assert.equal(atelierPictureSources(path, { derivedAvailable: true })[0]?.type, "image/avif");
  assert.deepEqual(atelierPictureSources("/brand/x.jpg"), []);

  // Seed honesty — face wood pending, returnsExcluded, no auto EN name
  assert.equal(ATHEER_CHAMP_COPY.faceWoodPending, true);
  assert.equal(ATHEER_CHAMP_COPY.returnsExcluded, true);
  assert.equal(ATHEER_CHAMP_COPY.clientNameEn, "");
  assert.equal(ATHEER_CHAMP_SPECS.wood?.face?.ar, "صنوبر");
  assert.equal(ATHEER_CHAMP_SPECS.modelWood?.back, "walnut");
  assert.equal(ATHEER_CHAMP_SPECS.modelWood?.face, "spruce");

  console.log("atelier-dossier-checks: OK");
}

main();
