/** Money that came in on a request that then ended: owed, then given back. Recorded, never moved, here. */
import { prisma } from "@/lib/db/prisma";
import type { InvoiceKind } from "@/lib/invoices/content";
import { notifyTrader } from "@/lib/trader/notifications";

/** Spread into the update that ends a request. */
export function refundOwed(r: { paymentConfirmedAt: Date | null; refundDueAt: Date | null }): { refundDueAt?: Date } {
  return r.paymentConfirmedAt && !r.refundDueAt ? { refundDueAt: new Date() } : {};
}

export async function recordRefund(input: { kind: InvoiceKind; id: string; note: string; adminId: string }): Promise<void> {
  const data = { refundedAt: new Date(), refundNote: input.note.trim().slice(0, 500) };
  const where = { id: input.id, refundDueAt: { not: null }, refundedAt: null };
  const msg = `سُجّلت إعادة المبلغ${data.refundNote ? `: ${data.refundNote}` : ""}`;
  let count = 0;
  let trader: { id: string; reference: string; href: string; domain: "deal" | "wholesale" | "brokerage" } | null = null;

  if (input.kind === "retail") {
    count = (await prisma.retailRequest.updateMany({ where, data })).count;
    if (count) {
      await prisma.retailHandoffEvent.create({
        data: { requestId: input.id, eventType: "refunded", actor: "admin", actorAdminId: input.adminId, note: msg },
      });
    }
  } else if (input.kind === "wholesale") {
    count = (await prisma.wholesaleRequest.updateMany({ where, data })).count;
    const r = await prisma.wholesaleRequest.findUnique({ where: { id: input.id } });
    if (count && r) {
      await prisma.wholesaleRequestEvent.create({
        data: { requestId: r.id, eventType: "refunded", fromStatus: r.status, toStatus: r.status, actorRole: "admin", actorAdminId: input.adminId, note: msg },
      });
      trader = { id: r.traderId, reference: r.reference, href: `/trader/wholesale/${r.id}`, domain: "wholesale" };
    }
  } else if (input.kind === "deal") {
    count = (await prisma.dealProposal.updateMany({ where, data })).count;
    const d = await prisma.dealProposal.findUnique({ where: { id: input.id } });
    if (count && d) {
      await prisma.negotiationEntry.create({
        data: { dealId: d.id, action: "continue", actorRole: "admin", actorAdminId: input.adminId, message: msg },
      });
      trader = { id: d.traderId, reference: d.reference, href: `/trader/deals/${d.id}`, domain: "deal" };
    }
  } else {
    count = (await prisma.brokerageRequest.updateMany({ where, data })).count;
    const b = await prisma.brokerageRequest.findUnique({ where: { id: input.id } });
    if (count && b) {
      await prisma.brokerageEvent.create({
        data: { requestId: b.id, actor: "admin", kind: "refunded", messageAr: msg, messageEn: "Refund recorded" },
      });
      trader = { id: b.traderId, reference: b.reference, href: `/trader/brokerage/${b.id}`, domain: "brokerage" };
    }
  }
  if (!count) throw new Error("NO_REFUND_DUE");
  if (trader) {
    await notifyTrader({
      traderId: trader.id,
      domain: trader.domain,
      titleAr: `أُعيد المبلغ · ${trader.reference}`,
      titleEn: `Refund recorded · ${trader.reference}`,
      bodyAr: data.refundNote,
      bodyEn: data.refundNote,
      href: trader.href,
    });
  }
}
