"use server";

import { revalidatePath } from "next/cache";
import type { ActionResult } from "@/app/actions";
import { adminSendBrokerageInvoiceAction } from "@/app/brokerage-actions";
import { adminSendDealInvoiceAction } from "@/app/deal-actions";
import { adminSendWholesaleInvoiceAction } from "@/app/wholesale-actions";
import { writeAdminAudit } from "@/lib/auth/admin-audit";
import { handleAdminSessionError, requireAdminSession } from "@/lib/auth/admin-session";
import { isInvoiceKind } from "@/lib/invoices/content";
import { discardInvoiceDraft, editorInvoice, freezeInvoice, saveInvoiceDraft } from "@/lib/invoices/service";
import { ensureOrderToken } from "@/lib/retail-request/order-page";

type Intent = "save" | "discard" | "issue";

/** Invoice editor: keep a draft, drop it, or issue it (and tell the trader). */
export async function adminInvoiceAction(
  kind: string,
  id: string,
  intent: Intent,
  content: unknown
): Promise<ActionResult & { data?: { notified?: string; url?: string } }> {
  let session;
  try {
    session = await requireAdminSession();
  } catch (e) {
    return handleAdminSessionError(e);
  }
  if (!isInvoiceKind(kind) || typeof id !== "string" || !id) return { ok: false, error: "INVALID" };
  try {
    if (intent === "discard") {
      await discardInvoiceDraft(kind, id, session.sub);
    } else {
      await saveInvoiceDraft(kind, id, content, session.sub);
    }
    let data: { notified?: string; url?: string } | undefined;
    if (intent === "issue") {
      const fd = new FormData();
      fd.set("id", id);
      fd.set("dealId", id);
      fd.set("requestId", id);
      if (kind === "retail") {
        await freezeInvoice(kind, id, session.sub);
        const token = await ensureOrderToken(id);
        data = token ? { url: `/invoice/${token}` } : undefined;
      } else {
        const res =
          kind === "brokerage"
            ? await adminSendBrokerageInvoiceAction(fd)
            : kind === "deal"
              ? await adminSendDealInvoiceAction(fd)
              : await adminSendWholesaleInvoiceAction(fd);
        if (!res.ok) return { ok: false, error: res.error };
        data = res.data;
      }
      await writeAdminAudit({
        adminId: session.sub,
        action: "invoice.issued",
        targetType: kind,
        targetId: id,
        meta: { revision: (await editorInvoice(kind, id))?.revision ?? 0 },
      });
    }
    revalidatePath(`/admin/invoices/${kind}/${id}`);
    const inv = await editorInvoice(kind, id);
    if (inv) revalidatePath(inv.adminPath);
    return { ok: true, data };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "ERROR" };
  }
}
