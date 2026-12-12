"use server";

import { auditAdmin } from "@/lib/auth/admin-audit";

import { revalidatePath } from "next/cache";
import type { ActionResult } from "@/app/actions";
import {
  handleAdminSessionError,
  requireAdminSession,
} from "@/lib/auth/admin-session";
import {
  handleTraderSessionError,
  requireTraderSession,
} from "@/lib/auth/trader-session";
import {
  wholesaleAdminTransitionSchema,
  wholesaleQuoteSchema,
  wholesaleRequestCreateSchema,
  wholesaleRequestIdSchema,
  wholesaleTraderRespondSchema,
} from "@/lib/validation/schemas";
import {
  adminConfirmWholesalePayment,
  adminIssueWholesaleInvoice,
  traderClaimWholesalePayment,
  traderConfirmWholesale,
  adminProvideWholesaleQuote,
  adminTransitionWholesaleStatus,
  adminUpdateWholesaleShipping,
  createWholesaleRequest,
  markWholesaleHandoffOpened,
  traderCancelWholesaleRequest,
  traderRespondToWholesaleQuote,
} from "@/lib/wholesale/service";
import { isWholesaleStatus } from "@/lib/wholesale/constants";
import { prisma } from "@/lib/db/prisma";
import { composeMessage } from "@/lib/messaging/compose";
import { notifyTraderChannels } from "@/lib/trader/notify-channels";
import { siteBaseUrl } from "@/lib/retail-request/order-page";
import {
} from "@/lib/whatsapp/messaging/trader-channel";
import {
  buildWholesaleTraderMessage,
  traderRequestUrl,
  type WholesaleWaEvent,
} from "@/lib/wholesale/trader-wa";

/** Optional WhatsApp nudge to the trader (explicit admin choice). Returns "sent" | error code | "skipped". */
async function maybeNotifyTrader(
  formData: FormData,
  requestId: string,
  adminId: string,
  event: WholesaleWaEvent,
  shipping?: { carrier: string; tracking: string } | null
): Promise<string> {
  if (String(formData.get("notifyTrader") || "") !== "1") return "skipped";
  const r = await prisma.wholesaleRequest.findUnique({
    where: { id: requestId },
    select: { reference: true, traderId: true, trader: { select: { displayName: true } } },
  });
  if (!r) return "skipped";
  const message = {
    event,
    name: r.trader.displayName,
    reference: r.reference,
    link: traderRequestUrl(requestId),
    shipping,
  };
  const out = await notifyTraderChannels({
    traderId: r.traderId,
    adminId,
    text: buildWholesaleTraderMessage(message),
    platformText: buildWholesaleTraderMessage({ ...message, includePortalLink: true }),
  });
  return `${out.platform ? "platform" : "noplatform"}:${out.whatsapp}`;
}

/** Same channels as maybeNotifyTrader, for the phase events that have their own wording. */
async function maybeNotifyTraderText(
  formData: FormData,
  requestId: string,
  adminId: string,
  kind: "payment"
): Promise<string> {
  if (String(formData.get("notifyTrader") || "") !== "1") return "skipped";
  const r = await prisma.wholesaleRequest.findUnique({
    where: { id: requestId },
    select: { reference: true, traderId: true, trader: { select: { displayName: true } } },
  });
  if (!r) return "skipped";
  const text =
    kind === "payment"
      ? composeMessage({
          ar: true,
          trader: true,
          name: r.trader.displayName,
          headline: "استلمنا دفعتك",
          context: `طلب الجملة رقم ${r.reference}`,
          note: "نجهّز الآن الشحن وسنوافيك بالتفاصيل.",
          linkLabel: "تفاصيل الطلب:",
          link: traderRequestUrl(requestId),
        })
      : "";
  const res = await notifyTraderChannels({ traderId: r.traderId, adminId, text });
  return `${res.platform ? "platform" : "noplatform"}:${res.whatsapp}`;
}

const STATUS_EVENT: Record<string, WholesaleWaEvent> = {
  under_review: "review",
  confirmed: "confirmed",
  completed: "completed",
  cancelled: "cancelled",
};

/** Keep admin dashboard queue/KPIs in sync when wholesale records change. */
function revalidateWholesaleSurfaces(requestId?: string) {
  revalidatePath("/trader/wholesale");
  revalidatePath("/trader/wholesale/requests");
  revalidatePath("/admin");
  revalidatePath("/admin/wholesale");
  if (requestId) {
    revalidatePath(`/trader/wholesale/${requestId}`);
    revalidatePath(`/admin/wholesale/${requestId}`);
  }
}

export async function traderCreateWholesaleRequestAction(
  _prev: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  let session;
  try {
    session = await requireTraderSession();
  } catch (e) {
    return handleTraderSessionError(e);
  }

  let linesRaw: unknown = [];
  try {
    linesRaw = JSON.parse(String(formData.get("linesJson") || "[]"));
  } catch {
    return { ok: false, error: "Invalid lines payload" };
  }

  const parsed = wholesaleRequestCreateSchema.safeParse({
    requestMode: formData.get("requestMode"),
    traderNotes: formData.get("traderNotes") || "",
    destinationCountry: formData.get("destinationCountry") || null,
    destinationCode: formData.get("destinationCode") || null,
    destinationArea: formData.get("destinationArea") || "",
    shippingMethodCode: formData.get("shippingMethodCode") || null,
    shippingMethodLabel: formData.get("shippingMethodLabel") || null,
    lines: linesRaw,
  });
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid wholesale request",
    };
  }

  try {
    // traderId from session only
    const request = await createWholesaleRequest({
      traderId: session.sub,
      requestMode: parsed.data.requestMode,
      traderNotes: parsed.data.traderNotes,
      destinationCountry: parsed.data.destinationCountry,
      destinationCode: parsed.data.destinationCode,
      destinationArea: parsed.data.destinationArea,
      shippingMethodCode: parsed.data.shippingMethodCode,
      shippingMethodLabel: parsed.data.shippingMethodLabel,
      lines: parsed.data.lines.map((l) => ({
        productId: l.productId,
        quantity: l.quantity,
        proposedUnitPrice: l.proposedUnitPrice,
        currency: l.currency,
      })),
    });
    revalidateWholesaleSurfaces(request.id);
    // Client navigates — avoids blocking submit on detail-page RSC compile.
    return { ok: true, data: { id: request.id, reference: request.reference } };
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Create failed";
    if (msg === "PRODUCT_NOT_WHOLESALE_ELIGIBLE") {
      return {
        ok: false,
        error: "One or more products are not wholesale-eligible",
      };
    }
    if (msg === "INVALID_QUANTITY") {
      return { ok: false, error: "Invalid quantity" };
    }
    return { ok: false, error: msg };
  }
}

export async function traderRespondWholesaleQuoteAction(
  _prev: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  let session;
  try {
    session = await requireTraderSession();
  } catch (e) {
    return handleTraderSessionError(e);
  }

  const parsed = wholesaleTraderRespondSchema.safeParse({
    requestId: formData.get("requestId"),
    accept: formData.get("accept"),
    note: formData.get("note") || "",
  });
  if (!parsed.success) {
    return { ok: false, error: "Invalid response" };
  }

  try {
    const { getRequestLocale } = await import("@/lib/i18n/server");
    const locale = await getRequestLocale();
    const updated = await traderRespondToWholesaleQuote({
      requestId: parsed.data.requestId,
      traderId: session.sub,
      accept: parsed.data.accept === "yes",
      note: parsed.data.note,
      locale,
    });
    revalidateWholesaleSurfaces(updated.id);
    return { ok: true, data: { status: updated.status } };
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Response failed";
    if (msg === "REQUEST_NOT_FOUND") {
      return { ok: false, error: "Not allowed" };
    }
    return { ok: false, error: msg };
  }
}

export async function traderCancelWholesaleRequestAction(
  formData: FormData
): Promise<ActionResult> {
  let session;
  try {
    session = await requireTraderSession();
  } catch (e) {
    return handleTraderSessionError(e);
  }

  const parsed = wholesaleRequestIdSchema.safeParse({
    requestId: formData.get("requestId"),
  });
  if (!parsed.success) return { ok: false, error: "Invalid request" };

  try {
    const updated = await traderCancelWholesaleRequest({
      requestId: parsed.data.requestId,
      traderId: session.sub,
      note: String(formData.get("note") || formData.get("reason") || "") || undefined,
    });
    revalidateWholesaleSurfaces(updated.id);
    return { ok: true };
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Cancel failed";
    if (msg === "REQUEST_NOT_FOUND") {
      return { ok: false, error: "Not allowed" };
    }
    return { ok: false, error: msg };
  }
}

export async function adminTransitionWholesaleAction(
  formData: FormData
): Promise<ActionResult> {
  let session;
  try {
    session = await requireAdminSession();
  } catch (e) {
    return handleAdminSessionError(e);
  }

  const parsed = wholesaleAdminTransitionSchema.safeParse({
    requestId: formData.get("requestId"),
    toStatus: formData.get("toStatus"),
    note: formData.get("note") || "",
  });
  if (!parsed.success) return { ok: false, error: "Invalid transition" };
  if (!isWholesaleStatus(parsed.data.toStatus)) {
    return { ok: false, error: "Invalid status" };
  }

  try {
    const updated = await adminTransitionWholesaleStatus({
      requestId: parsed.data.requestId,
      toStatus: parsed.data.toStatus,
      actorAdminId: session.sub,
      note: parsed.data.note || undefined,
    });
    revalidateWholesaleSurfaces(updated.id);
    const ev = STATUS_EVENT[parsed.data.toStatus];
    const notified = ev ? await maybeNotifyTrader(formData, updated.id, session.sub, ev) : "skipped";
    await auditAdmin("wholesale.status", formData);
    return { ok: true, data: { notified } };
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Transition failed";
    return { ok: false, error: msg };
  }
}

export async function adminProvideWholesaleQuoteAction(
  _prev: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  let session;
  try {
    session = await requireAdminSession();
  } catch (e) {
    return handleAdminSessionError(e);
  }

  const parsed = wholesaleQuoteSchema.safeParse({
    requestId: formData.get("requestId"),
    quoteMessage: formData.get("quoteMessage") || "",
    quoteCurrency: formData.get("quoteCurrency"),
    lineQuotesJson: formData.get("lineQuotesJson"),
  });
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid quotation",
    };
  }

  let lineQuotes: Array<{ lineId: string; quotedUnitPrice: number }>;
  try {
    const raw = JSON.parse(parsed.data.lineQuotesJson) as unknown;
    if (!Array.isArray(raw)) throw new Error("bad");
    lineQuotes = raw.map((item) => {
      const row = item as { lineId?: string; quotedUnitPrice?: unknown };
      return {
        lineId: String(row.lineId || ""),
        quotedUnitPrice: Number(row.quotedUnitPrice),
      };
    });
  } catch {
    return { ok: false, error: "Invalid line quotes" };
  }

  try {
    const updated = await adminProvideWholesaleQuote({
      requestId: parsed.data.requestId,
      actorAdminId: session.sub,
      quoteMessage: parsed.data.quoteMessage,
      quoteCurrency: parsed.data.quoteCurrency,
      lineQuotes,
    });
    revalidateWholesaleSurfaces(updated.id);
    const notified = await maybeNotifyTrader(formData, updated.id, session.sub, "quote");
    await auditAdmin("wholesale.quote", formData);
    return { ok: true, data: { status: updated.status, notified } };
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Quote failed";
    return { ok: false, error: msg };
  }
}

export async function adminUpdateWholesaleShippingAction(
  formData: FormData
): Promise<ActionResult> {
  let session;
  try {
    session = await requireAdminSession();
  } catch (e) {
    return handleAdminSessionError(e);
  }

  const requestId = String(formData.get("requestId") || "").trim();
  const carrier = String(formData.get("carrier") || "").trim();
  const trackingReference = String(
    formData.get("trackingReference") || ""
  ).trim();
  if (!requestId) return { ok: false, error: "Invalid request" };

  try {
    const updated = await adminUpdateWholesaleShipping({
      requestId,
      actorAdminId: session.sub,
      carrier,
      trackingReference,
      shippedAt: new Date(),
    });
    revalidateWholesaleSurfaces(updated.id);
    const notified = await maybeNotifyTrader(formData, updated.id, session.sub, "shipped", {
      carrier,
      tracking: trackingReference,
    });
    await auditAdmin("wholesale.shipping", formData);
    return { ok: true, data: { notified } };
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Shipping update failed";
    return { ok: false, error: msg };
  }
}

export async function traderOpenWholesaleHandoffAction(
  formData: FormData
): Promise<ActionResult> {
  let session;
  try {
    session = await requireTraderSession();
  } catch (e) {
    return handleTraderSessionError(e);
  }
  const requestId = String(formData.get("requestId") ?? "");
  if (!requestId) return { ok: false, error: "Missing request" };
  try {
    await markWholesaleHandoffOpened({ requestId, traderId: session.sub });
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "ERROR" };
  }
  revalidatePath(`/trader/wholesale/${requestId}`);
  return { ok: true };
}


function failMessage(e: unknown, fallback: string): string {
  return e instanceof Error ? e.message : fallback;
}

/** Trader: final confirmation of the confirmed order, via the platform or WhatsApp. */
export async function traderConfirmWholesaleAction(formData: FormData): Promise<ActionResult> {
  let session;
  try {
    session = await requireTraderSession();
  } catch (e) {
    return handleTraderSessionError(e);
  }
  const requestId = String(formData.get("requestId") ?? "");
  const via = String(formData.get("via") ?? "") === "whatsapp" ? "whatsapp" : "platform";
  try {
    await traderConfirmWholesale({ requestId, traderId: session.sub, via });
    revalidateWholesaleSurfaces(requestId);
    return { ok: true };
  } catch (e) {
    return { ok: false, error: failMessage(e, "Failed") };
  }
}

/** Trader: "I have paid" — tells the admin; the admin still confirms receipt. */
export async function traderClaimWholesalePaymentAction(formData: FormData): Promise<ActionResult> {
  let session;
  try {
    session = await requireTraderSession();
  } catch (e) {
    return handleTraderSessionError(e);
  }
  const requestId = String(formData.get("requestId") ?? "");
  try {
    await traderClaimWholesalePayment({ requestId, traderId: session.sub });
    revalidateWholesaleSurfaces(requestId);
    return { ok: true };
  } catch (e) {
    return { ok: false, error: failMessage(e, "Failed") };
  }
}

/** Admin: issue the invoice and drop its link into the trader's chat (platform + WhatsApp) in one click. */
export async function adminSendWholesaleInvoiceAction(
  formData: FormData
): Promise<ActionResult & { data?: { notified: string; url: string } }> {
  let session;
  try {
    session = await requireAdminSession();
  } catch (e) {
    return handleAdminSessionError(e);
  }
  const requestId = String(formData.get("requestId") ?? "");
  try {
    const inv = await adminIssueWholesaleInvoice({ requestId, actorAdminId: session.sub });
    const url = `${siteBaseUrl()}/wholesale-invoice/${inv.invoiceToken}`;
    const tr = await prisma.traderAccount.findUnique({ where: { id: inv.traderId }, select: { displayName: true } });
    const first = (tr?.displayName ?? "").trim().split(/\s+/)[0];
    const res = await notifyTraderChannels({
      traderId: inv.traderId,
      adminId: session.sub,
text: composeMessage({
        ar: true,
        name: tr?.displayName,
        headline: "فاتورة طلبك جاهزة",
        context: `طلب الجملة رقم ${inv.reference}`,
        note: "بعد إتمام الدفع حسب المتفق عليه، اضغط «أرسلتُ الدفعة» في صفحة طلبك أو أخبرنا هنا.",
        linkLabel: "عرض الفاتورة:",
        link: url,
      }),
    });
    revalidateWholesaleSurfaces(requestId);
    await auditAdmin("wholesale.invoice", formData);
    return {
      ok: true,
      data: { notified: `${res.platform ? "platform" : "noplatform"}:${res.whatsapp}`, url },
    };
  } catch (e) {
    return { ok: false, error: failMessage(e, "Failed") };
  }
}

/** Admin: the payment arrived. */
export async function adminConfirmWholesalePaymentAction(
  formData: FormData
): Promise<ActionResult & { data?: { notified: string } }> {
  let session;
  try {
    session = await requireAdminSession();
  } catch (e) {
    return handleAdminSessionError(e);
  }
  const requestId = String(formData.get("requestId") ?? "");
  try {
    const u = await adminConfirmWholesalePayment({ requestId, actorAdminId: session.sub });
    const notified = await maybeNotifyTraderText(formData, u.id, session.sub, "payment");
    revalidateWholesaleSurfaces(requestId);
    await auditAdmin("wholesale.payment", formData);
    return { ok: true, data: { notified } };
  } catch (e) {
    return { ok: false, error: failMessage(e, "Failed") };
  }
}

/** Trader: the goods arrived. */
export async function traderConfirmWholesaleReceiptAction(formData: FormData): Promise<ActionResult> {
  let session;
  try {
    session = await requireTraderSession();
  } catch (e) {
    return handleTraderSessionError(e);
  }
  const requestId = String(formData.get("requestId") ?? "");
  try {
    const { traderConfirmWholesaleReceipt } = await import("@/lib/wholesale/service");
    await traderConfirmWholesaleReceipt({ requestId, traderId: session.sub });
    revalidateWholesaleSurfaces(requestId);
    return { ok: true };
  } catch (e) {
    return { ok: false, error: failMessage(e, "Failed") };
  }
}
