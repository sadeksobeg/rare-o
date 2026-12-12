"use server";

import { requireTraderSession } from "@/lib/auth/trader-session";
import { prisma } from "@/lib/db/prisma";
import {
  TRADER_TOURS,
  isTraderTourId,
  type TourStatus,
} from "@/lib/trader/tours/registry";

/**
 * Record that the signed-in trader finished or skipped a guided tour, so it does not
 * show again on another device. Identity comes from the session cookie only; the tour id
 * is checked against the known list and the version comes from the server registry.
 * The JSONB merge is atomic, so two tabs closing tours at once cannot overwrite each other.
 */
export async function recordTraderTourAction(
  tourId: unknown,
  status: unknown
): Promise<{ ok: boolean }> {
  if (!isTraderTourId(tourId)) return { ok: false };
  const s: TourStatus = status === "done" ? "done" : "skipped";
  let traderId: string;
  try {
    traderId = (await requireTraderSession()).sub;
  } catch {
    return { ok: false };
  }
  const entry = JSON.stringify({
    v: TRADER_TOURS[tourId].version,
    s,
    at: new Date().toISOString(),
  });
  try {
    await prisma.$executeRaw`
      UPDATE "TraderAccount"
      SET "onboardingTours" = COALESCE("onboardingTours", '{}'::jsonb) || jsonb_build_object(${tourId}::text, ${entry}::jsonb)
      WHERE "id" = ${traderId}`;
    return { ok: true };
  } catch {
    return { ok: false };
  }
}
