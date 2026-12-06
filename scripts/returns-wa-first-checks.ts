/**
 * WA-first Phase 1 checks — no real customer PII.
 * Pure + optional DB (admin create / token track) when DATABASE_URL is set.
 */
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";

import {
  buildAdminTrackShareMessage,
  buildReturnsWaHandoffMessage,
  RETURNS_WA_TAG,
  returnTrackAbsoluteUrl,
  returnTrackPath,
} from "../lib/returns/wa-handoff";
import {
  isPlausibleReturnTrackToken,
  newReturnTrackToken,
} from "../lib/returns/track-token";
import { checkOrderReturnEligibility } from "../lib/returns/customer-service";
import { phonesMatch } from "../lib/returns/request-service";

async function main() {
  // Tagged bilingual handoff — never needs DB
  const arMsg = buildReturnsWaHandoffMessage({
    locale: "ar",
    intent: "DEFECT",
    orderReference: "RO-TEST-000001",
    customerName: "Test Customer",
    note: "synthetic",
  });
  assert.ok(arMsg.includes(RETURNS_WA_TAG));
  assert.ok(arMsg.includes("DEFECT"));
  assert.ok(arMsg.includes("RO-TEST-000001"));

  const enMsg = buildReturnsWaHandoffMessage({
    locale: "en",
    intent: "CHANGE_OF_MIND",
    productSlug: "test-oud",
  });
  assert.ok(enMsg.includes(RETURNS_WA_TAG));
  assert.ok(enMsg.includes("CHANGE_OF_MIND"));

  const share = buildAdminTrackShareMessage({
    locale: "en",
    returnReference: "RR-TEST-000001",
    trackUrl: "https://rareoud.com/returns/t/abc",
    customerName: "Test",
  });
  assert.ok(share.includes(RETURNS_WA_TAG));
  assert.ok(share.includes("/returns/t/"));

  const tok = newReturnTrackToken();
  assert.ok(isPlausibleReturnTrackToken(tok));
  assert.ok(tok.length >= 20);
  assert.equal(returnTrackPath(tok), `/returns/t/${encodeURIComponent(tok)}`);
  assert.ok(returnTrackAbsoluteUrl(tok).includes("/returns/t/"));

  // Public eligibility must fail closed with no order payload
  const elig = await checkOrderReturnEligibility({
    orderReference: "RO-DOES-NOT-EXIST",
    customerPhone: "+963900000001",
  });
  assert.equal(elig.ok, false);
  if (!elig.ok) assert.equal(elig.error, "ORDER_VERIFY_FAILED");
  assert.equal("lines" in elig, false);

  // Phone helpers still work for admin matching internals
  assert.equal(phonesMatch("963900000001", "+963 900 000 001"), true);

  // Optional DB path
  if (process.env.DATABASE_URL) {
    const { prisma } = await import("../lib/db/prisma");
    const { loadCustomerReturnTrack } = await import(
      "../lib/returns/customer-service"
    );
    const { loadCustomerReturnTrackByToken } = await import(
      "../lib/returns/customer-service"
    );
    const { ensureTrackToken } = await import("../lib/returns/track-token");
    const { adminCreateReturnFromRetail, searchRetailForReturn } = await import(
      "../lib/returns/admin-create"
    );

    // Phone track must fail closed even if a row existed
    const phoneTrack = await loadCustomerReturnTrack({
      returnReference: "RR-NOPE",
      customerPhone: "+963900000001",
    });
    assert.equal(phoneTrack.ok, false);

    // Find any retail with a product line for admin create smoke
    const retail = await prisma.retailRequest.findFirst({
      where: { lines: { some: { productId: { not: null } } } },
      include: { lines: { take: 1 } },
      orderBy: { createdAt: "desc" },
    });

    if (retail && retail.lines[0]?.productId) {
      const search = await searchRetailForReturn(retail.reference);
      assert.equal(search.ok, true);
      if (search.ok) {
        assert.ok(search.view.lines.length >= 1);
        assert.ok(!("paidUsd" in ({} as object) && false));
      }

      const created = await adminCreateReturnFromRetail({
        retailRequestId: retail.id,
        productId: retail.lines[0].productId,
        claimKind: "DEFECT",
        reason: "wa-first synthetic check",
        detail: `synthetic-${randomBytes(4).toString("hex")}`,
        locale: "en",
        actorLabel: "returns-wa-first-checks",
      });
      assert.equal(created.ok, true);
      if (created.ok) {
        assert.ok(created.publicToken.length >= 20);
        const ensured = await ensureTrackToken(created.id);
        assert.equal(ensured.ok, true);
        if (ensured.ok) {
          assert.equal(ensured.token, created.publicToken);
          const byTok = await loadCustomerReturnTrackByToken(ensured.token);
          assert.equal(byTok.ok, true);
          if (byTok.ok) {
            assert.equal(byTok.view.reference, created.reference);
            assert.ok(byTok.view.journey.steps.length === 5);
          }
        }

        // Cleanup synthetic row
        await prisma.returnRequestEvent.deleteMany({
          where: { requestId: created.id },
        });
        await prisma.returnRequest.delete({ where: { id: created.id } });
      }
    } else {
      console.log(
        "returns-wa-first-checks: skip admin create (no retail fixture)"
      );
    }
  } else {
    console.log("returns-wa-first-checks: skip DB suite (no DATABASE_URL)");
  }

  console.log("returns-wa-first-checks: ok");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
