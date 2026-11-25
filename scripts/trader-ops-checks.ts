/** Chat routing, trader number approval, invoices (2%), cancellations and refunds. Local DB only. */
import "dotenv/config";
import { prisma } from "@/lib/db/prisma";
import { adminIssueBrokerageInvoice, adminTransitionBrokerage, confirmBrokeragePayment, createBrokerageRequest, traderTransitionBrokerage } from "@/lib/brokerage/service";
import { cancelAgreedDeal, confirmDealPayment, createDealProposal, addNegotiationEntry, adminIssueDealInvoice, traderReportDealPayment } from "@/lib/deals/service";
import { invoiceTotals, type InvoiceContent } from "@/lib/invoices/content";
import { editorInvoice, publicInvoice, saveInvoiceDraft } from "@/lib/invoices/service";
import { recordRefund } from "@/lib/refunds";
import { conversationReach, rerouteToPlatform, reviewTraderPhone, submitTraderPhone } from "@/lib/trader/contact";
import { toInternationalDigits } from "@/lib/trader/phone";
import { ensureTraderConversation, getTraderConversation, sendTraderPlatformMessage } from "@/lib/whatsapp/messaging/trader-channel";
import { defaultReplyChannel, resolveReplyRoute } from "@/lib/whatsapp/messaging/reply-route";

if (!/localhost|127\.0\.0\.1/.test(process.env.DATABASE_URL ?? "")) throw new Error("local database only");
let ok = 0;
let bad = 0;
function check(v: unknown, name: string) {
  if (v) ok += 1;
  else {
    bad += 1;
    console.error("  FAIL", name);
  }
}
async function throws(fn: () => Promise<unknown>, code: string, name: string) {
  try {
    await fn();
    check(false, name);
  } catch (e) {
    check(e instanceof Error && e.message.startsWith(code), `${name} (${e instanceof Error ? e.message : e})`);
  }
}

async function main() {
  const tag = `ops-${Date.now()}`;
  const n = String(Date.now()).slice(-8);
  const mk = (i: number) =>
    prisma.traderAccount.create({ data: { email: `${tag}-${i}@example.test`, passwordHash: "x", displayName: `تاجر ${i}` } });
  const [t1, t2] = [await mk(1), await mk(2)];
  const admin = await prisma.adminUser.findFirstOrThrow();
  const convIds: string[] = [];
  try {
    // routing
    check(defaultReplyChannel({ hasPlatformAccount: true, waReachable: false, preference: "auto", lastInboundChannel: null }) === "platform", "number never seen on WhatsApp -> platform");
    check(defaultReplyChannel({ hasPlatformAccount: true, waReachable: true, preference: "auto", lastInboundChannel: "platform" }) === "platform", "answers follow the last channel");
    check(defaultReplyChannel({ hasPlatformAccount: true, waReachable: true, preference: "auto", lastInboundChannel: "whatsapp" }) === "whatsapp", "answers follow WhatsApp");
    check(defaultReplyChannel({ hasPlatformAccount: true, waReachable: true, preference: "platform", lastInboundChannel: "whatsapp" }) === "platform", "platform-only preference wins");
    check(defaultReplyChannel({ hasPlatformAccount: false, waReachable: true, preference: null, lastInboundChannel: null }) === "whatsapp", "customer without account -> whatsapp");
    check(resolveReplyRoute({ whatsappLive: true, hasPlatformAccount: true, platformOnly: false, requested: "platform" }).channel === "platform", "explicit platform beats live WhatsApp");
    check(resolveReplyRoute({ whatsappLive: true, hasPlatformAccount: false, platformOnly: false, requested: "platform" }).channel === "whatsapp", "platform cannot be forced without an account");
    check(toInternationalDigits("0933 123 456") === "963933123456" && toInternationalDigits("00963933123456") === "963933123456", "phone forms");
    check(toInternationalDigits("abc") === null && toInternationalDigits("123") === null, "bad phones refused");

    // number: proposal, approval, one thread
    const conv = await ensureTraderConversation(t1.id);
    convIds.push(conv.id);
    await sendTraderPlatformMessage({ traderId: t1.id, text: "مرحبا" });
    const num = `9639${n}`;
    const wa = await prisma.whatsAppConversation.create({
      data: { waChatId: `${num}@s.whatsapp.net`, remoteJid: `${num}@s.whatsapp.net`, participantE164: num, displayName: "رقم" },
    });
    convIds.push(wa.id);
    await prisma.whatsAppMessage.create({ data: { conversationId: wa.id, direction: "inbound", channel: "whatsapp", body: "واتساب", status: "received", waTimestamp: new Date() } });
    check((await submitTraderPhone({ traderId: t1.id, phone: `+${num}`, preference: null })).ok, "number submitted");
    const still = await prisma.whatsAppConversation.findUniqueOrThrow({ where: { id: wa.id } });
    const acc = await prisma.traderAccount.findUniqueOrThrow({ where: { id: t1.id } });
    check(still.traderId === null && acc.phone === "" && acc.phoneSubmitted === `+${num}`, "nothing is claimed before approval");
    check((await reviewTraderPhone({ traderId: t1.id, approve: true })).ok, "number approved");
    const own = await prisma.whatsAppConversation.findMany({ where: { traderId: t1.id } });
    own.forEach((o) => convIds.push(o.id));
    check(own.length === 1, "platform and WhatsApp are one conversation");
    const view = await getTraderConversation(t1.id);
    check(view?.messages.some((m) => m.body === "مرحبا") && view.messages.some((m) => m.body === "واتساب"), "history of both channels kept");
    const reach = await conversationReach(own[0]!.id);
    check(reach.waReachable, "now reachable on WhatsApp");
    await submitTraderPhone({ traderId: t2.id, phone: `+${num}`, preference: null });
    const taken = await reviewTraderPhone({ traderId: t2.id, approve: true });
    check(!taken.ok && taken.error === "PHONE_TAKEN", "a number cannot belong to two traders");

    // stuck message
    const stuck = await prisma.whatsAppMessage.create({ data: { conversationId: own[0]!.id, direction: "outbound", channel: "whatsapp", body: "عالقة", status: "pending" } });
    check((await rerouteToPlatform({ messageId: stuck.id, adminId: admin.id })).ok, "stuck text moved");
    const again = await rerouteToPlatform({ messageId: stuck.id, adminId: admin.id });
    check(!again.ok && again.error === "TOO_LATE", "moved once only");
    const all = await prisma.whatsAppMessage.findMany({ where: { conversationId: own[0]!.id, body: "عالقة" } });
    check(all.filter((m) => !m.hiddenAt && m.channel === "platform").length === 1 && all.every((m) => m.status !== "pending"), "delivered on the platform, withdrawn from WhatsApp");

    // brokerage invoice + commission + refund
    const b = await createBrokerageRequest({ traderId: t1.id, descriptionAr: "عود قديم", statedPriceUsd: 333, quantity: 3 });
    await adminTransitionBrokerage({ id: b.id, toStatus: "ACCEPTED" });
    await adminTransitionBrokerage({ id: b.id, toStatus: "AWAITING_PAYMENT" });
    const ed = await editorInvoice("brokerage", b.id);
    check(ed?.content.commissionPercent === 2, "brokerage invoice carries 2%");
    const tot = invoiceTotals(ed!.content);
    check(tot.goods === 999 && tot.commission === 19.98 && tot.total === 1018.98, "2% computed to the cent");
    const edited: InvoiceContent = { ...ed!.content, discount: { label: "خصم", amount: 99 }, extras: [{ label: "تغليف", amount: 10.5 }] };
    await saveInvoiceDraft("brokerage", b.id, edited, admin.id);
    check(invoiceTotals((await publicInvoice("brokerage", b.id))!.content).total === 1018.98, "a draft is not public");
    await throws(() => saveInvoiceDraft("brokerage", b.id, { ...edited, lines: [] }, admin.id), "INVALID", "empty invoice refused");
    await throws(() => saveInvoiceDraft("brokerage", b.id, { ...edited, discount: { label: "", amount: -5 } }, admin.id), "INVALID", "negative amounts refused");
    await adminIssueBrokerageInvoice({ requestId: b.id, adminId: admin.id });
    check(invoiceTotals((await publicInvoice("brokerage", b.id))!.content).total === 928.5, "issued invoice = edited content");
    await prisma.brokerageRequest.update({ where: { id: b.id }, data: { statedPriceUsd: 1 } });
    check(invoiceTotals((await publicInvoice("brokerage", b.id))!.content).total === 928.5, "issued copy is frozen");
    await confirmBrokeragePayment({ id: b.id, adminId: admin.id });
    await throws(() => confirmBrokeragePayment({ id: b.id, adminId: admin.id }), "INVALID_TRANSITION", "payment confirmed once");
    await throws(() => saveInvoiceDraft("brokerage", b.id, edited, admin.id), "INVOICE_LOCKED", "paid invoice is final");
    await traderTransitionBrokerage({ id: b.id, traderId: t1.id, toStatus: "CANCELLED" });
    check((await prisma.brokerageRequest.findUniqueOrThrow({ where: { id: b.id } })).refundDueAt, "cancel after payment -> refund owed");
    await recordRefund({ kind: "brokerage", id: b.id, note: "حوالة", adminId: admin.id });
    await throws(() => recordRefund({ kind: "brokerage", id: b.id, note: "", adminId: admin.id }), "NO_REFUND_DUE", "refunded once");
    const legacy = await createBrokerageRequest({ traderId: t1.id, descriptionAr: "قديم", statedPriceUsd: 100, quantity: 1 });
    await prisma.brokerageRequest.update({ where: { id: legacy.id }, data: { status: "AWAITING_PAYMENT", invoiceIssuedAt: new Date(), invoiceToken: `legacy-${tag}-token-xxxx` } });
    check(invoiceTotals((await publicInvoice("brokerage", legacy.id))!.content).total === 100, "an invoice already sent keeps its amount");
    await traderTransitionBrokerage({ id: legacy.id, traderId: t1.id, toStatus: "CANCELLED" });
    check(!(await prisma.brokerageRequest.findUniqueOrThrow({ where: { id: legacy.id } })).refundDueAt, "no refund without payment");
    await throws(() => traderTransitionBrokerage({ id: legacy.id, traderId: t2.id, toStatus: "CANCELLED" }), "NOT_FOUND", "another trader cannot touch it");

    // deal: the trader reports, only the admin confirms; cancel and refund
    const d = await createDealProposal({ traderId: t1.id, dealKind: "non_catalog", title: "عود", proposedPrice: 500, currency: "USD", quantity: 1, destinationCountry: "سوريا" });
    await addNegotiationEntry({ dealId: d.id, action: "accept", actorRole: "admin", actorAdminId: admin.id });
    await adminIssueDealInvoice({ dealId: d.id, adminId: admin.id });
    await traderReportDealPayment({ dealId: d.id, traderId: t1.id });
    check((await prisma.dealProposal.findUniqueOrThrow({ where: { id: d.id } })).status === "awaiting_payment", "a report is not a confirmation");
    await throws(() => cancelAgreedDeal({ dealId: d.id, traderId: t2.id, reason: "" }), "FORBIDDEN", "only its trader cancels");
    await confirmDealPayment({ dealId: d.id, adminId: admin.id });
    await throws(() => cancelAgreedDeal({ dealId: d.id, traderId: t1.id, reason: "" }), "NOT_READY", "trader cannot cancel a paid deal");
    await cancelAgreedDeal({ dealId: d.id, adminId: admin.id, reason: "نفد" });
    check((await prisma.dealProposal.findUniqueOrThrow({ where: { id: d.id } })).refundDueAt, "deal refund owed");
  } finally {
    const ids = [t1.id, t2.id];
    const recs = [
      ...(await prisma.brokerageRequest.findMany({ where: { traderId: { in: ids } }, select: { id: true } })),
      ...(await prisma.dealProposal.findMany({ where: { traderId: { in: ids } }, select: { id: true } })),
    ].map((r) => r.id);
    await prisma.invoiceDocument.deleteMany({ where: { recordId: { in: recs } } });
    await prisma.brokerageRequest.deleteMany({ where: { traderId: { in: ids } } });
    await prisma.negotiationEntry.deleteMany({ where: { deal: { traderId: { in: ids } } } });
    await prisma.dealProposal.deleteMany({ where: { traderId: { in: ids } } });
    await prisma.whatsAppConversation.deleteMany({ where: { OR: [{ id: { in: convIds } }, { traderId: { in: ids } }] } });
    await prisma.traderNotification.deleteMany({ where: { traderId: { in: ids } } });
    await prisma.traderAccount.deleteMany({ where: { id: { in: ids } } });
    await prisma.$disconnect();
  }
  console.log(`Trader ops checks: ${ok} passed, ${bad} failed`);
  if (bad) process.exit(1);
}
void main();
