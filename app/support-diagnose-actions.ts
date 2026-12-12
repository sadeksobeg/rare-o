"use server";

import { revalidatePath } from "next/cache";
import { writeAdminAudit } from "@/lib/auth/admin-audit";
import { prisma } from "@/lib/db/prisma";
import { giveBackRetail, giveBackWholesale, releaseExpiredHolds } from "@/lib/inventory/hold";
import { mediaReport, STOCK_TRACKING_SINCE } from "@/lib/ops/diagnostics";
import { requireSupportSession } from "@/lib/staff/roles";

const PAGE = "/admin/support/diagnose";

/** Runs the same sweep the shop runs: orders past their hold hour are cancelled and their pieces return. */
export async function releaseExpiredHoldsNowAction(): Promise<void> {
  const s = await requireSupportSession();
  const released = await releaseExpiredHolds();
  await writeAdminAudit({ adminId: s.sub, action: "support.stock.release_expired", meta: { released } });
  revalidatePath(PAGE);
  revalidatePath("/admin/inventory");
}

/**
 * Gives back the pieces of ONE cancelled order that never returned them.
 * Only cancelled orders made after stock tracking began qualify; the give-back
 * itself is idempotent, so a double click cannot add pieces twice.
 */
export async function giveBackCancelledOrderAction(formData: FormData): Promise<void> {
  const s = await requireSupportSession();
  const kind = String(formData.get("kind") || "");
  const id = String(formData.get("id") || "");
  if (!id || (kind !== "retail" && kind !== "wholesale")) return;
  const row =
    kind === "retail"
      ? await prisma.retailRequest.findUnique({ where: { id }, select: { status: true, createdAt: true, stockReleasedAt: true, reference: true } })
      : await prisma.wholesaleRequest.findUnique({ where: { id }, select: { status: true, createdAt: true, stockReleasedAt: true, reference: true } });
  if (!row || row.status !== "cancelled" || row.stockReleasedAt || row.createdAt < STOCK_TRACKING_SINCE) return;
  if (kind === "retail") await giveBackRetail(id);
  else await giveBackWholesale(id);
  await writeAdminAudit({
    adminId: s.sub,
    action: "support.stock.give_back",
    targetType: kind,
    targetId: id,
    meta: { reference: row.reference },
  });
  revalidatePath(PAGE);
  revalidatePath("/admin/inventory");
}

/** Re-scans product media now instead of waiting for the 10-minute cache. */
export async function rescanMediaAction(): Promise<void> {
  await requireSupportSession();
  await mediaReport(true);
  revalidatePath(PAGE);
}
