"use server";

import { revalidatePath } from "next/cache";
import type { ActionResult } from "@/app/actions";
import { writeAdminAudit } from "@/lib/auth/admin-audit";
import { handleAdminSessionError, requireAdminSession } from "@/lib/auth/admin-session";
import { isInvoiceKind } from "@/lib/invoices/content";
import { recordRefund } from "@/lib/refunds";

const PATH = { retail: "requests", wholesale: "wholesale", deal: "deals", brokerage: "brokerage" } as const;

export async function adminRecordRefundAction(formData: FormData): Promise<ActionResult> {
  let session;
  try {
    session = await requireAdminSession();
  } catch (e) {
    return handleAdminSessionError(e);
  }
  const kind = String(formData.get("kind") ?? "");
  const id = String(formData.get("id") ?? "");
  if (!isInvoiceKind(kind) || !id) return { ok: false, error: "INVALID" };
  try {
    await recordRefund({ kind, id, note: String(formData.get("note") ?? ""), adminId: session.sub });
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "ERROR" };
  }
  await writeAdminAudit({ adminId: session.sub, action: "refund.recorded", targetType: kind, targetId: id, meta: {} });
  revalidatePath(`/admin/${PATH[kind]}/${id}`);
  revalidatePath(`/trader/${PATH[kind]}/${id}`);
  return { ok: true };
}
