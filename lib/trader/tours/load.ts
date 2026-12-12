import "server-only";
import { prisma } from "@/lib/db/prisma";
import { parseTourSeenState, type TourSeenState } from "@/lib/trader/tours/registry";

/** Server-only: the tours this trader already finished or skipped. Never throws. */
export async function loadTraderTourState(traderId: string): Promise<TourSeenState> {
  try {
    const row = await prisma.traderAccount.findUnique({
      where: { id: traderId },
      select: { onboardingTours: true },
    });
    return parseTourSeenState(row?.onboardingTours);
  } catch {
    return {};
  }
}
