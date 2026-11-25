"use server";

import { revalidatePath } from "next/cache";
import type { ActionResult } from "@/app/actions";
import { handleAdminSessionError, requireAdminSession } from "@/lib/auth/admin-session";
import { handleTraderSessionError, requireTraderSession } from "@/lib/auth/trader-session";
import { writeAdminAudit } from "@/lib/auth/admin-audit";
import { prisma } from "@/lib/db/prisma";
import {
  isContactPreference,
  requestTraderPhone,
  rerouteToPlatform,
  reviewTraderPhone,
  submitTraderPhone,
} from "@/lib/trader/contact";
import { checkTraderSendRateLimit } from "@/lib/whatsapp/messaging/trader-send-rate-limit";

function refreshTrader(id: string) {
  revalidatePath("/admin/inbox", "layout");
  revalidatePath(`/admin/traders/${id}`);
  revalidatePath("/trader/messages");
  revalidatePath("/trader/profile");
}

/** Trader: give (or change) the WhatsApp number and the channel they prefer. */
export async function traderSubmitPhoneAction(formData: FormData): Promise<ActionResult> {
  let session;
  try {
    session = await requireTraderSession();
  } catch (e) {
    return handleTraderSessionError(e);
  }
  if (!checkTraderSendRateLimit(session.sub).ok) return { ok: false, error: "RATE_LIMITED" };
  const pref = String(formData.get("preference") ?? "");
  const res = await submitTraderPhone({
    traderId: session.sub,
    phone: String(formData.get("phone") ?? ""),
    preference: isContactPreference(pref) ? pref : null,
  });
  if (!res.ok) return { ok: false, error: res.error };
  refreshTrader(session.sub);
  return { ok: true };
}

export async function adminRequestTraderPhoneAction(formData: FormData): Promise<ActionResult> {
  let session;
  try {
    session = await requireAdminSession();
  } catch (e) {
    return handleAdminSessionError(e);
  }
  const traderId = String(formData.get("traderId") ?? "");
  const t = await prisma.traderAccount.findUnique({ where: { id: traderId }, select: { phoneRequestedAt: true } });
  if (!t) return { ok: false, error: "NOT_FOUND" };
  if (t.phoneRequestedAt && Date.now() - t.phoneRequestedAt.getTime() < 6 * 3_600_000) {
    return { ok: false, error: "ALREADY_REQUESTED" };
  }
  await requestTraderPhone({ traderId, adminId: session.sub });
  refreshTrader(traderId);
  return { ok: true };
}

export async function adminReviewTraderPhoneAction(formData: FormData): Promise<ActionResult & { data?: { linked: boolean } }> {
  let session;
  try {
    session = await requireAdminSession();
  } catch (e) {
    return handleAdminSessionError(e);
  }
  const traderId = String(formData.get("traderId") ?? "");
  const approve = String(formData.get("approve") ?? "") === "1";
  const res = await reviewTraderPhone({ traderId, approve });
  if (!res.ok) return { ok: false, error: res.error };
  await writeAdminAudit({
    adminId: session.sub,
    action: approve ? "trader.phone_approved" : "trader.phone_declined",
    targetType: "trader",
    targetId: traderId,
    meta: { linked: res.linked },
  });
  refreshTrader(traderId);
  return { ok: true, data: { linked: res.linked } };
}

export async function adminSetContactPreferenceAction(formData: FormData): Promise<ActionResult> {
  try {
    await requireAdminSession();
  } catch (e) {
    return handleAdminSessionError(e);
  }
  const traderId = String(formData.get("traderId") ?? "");
  const pref = String(formData.get("preference") ?? "");
  if (!traderId || !isContactPreference(pref)) return { ok: false, error: "VALIDATION" };
  const r = await prisma.traderAccount.updateMany({ where: { id: traderId }, data: { contactPreference: pref } });
  if (r.count !== 1) return { ok: false, error: "NOT_FOUND" };
  refreshTrader(traderId);
  return { ok: true };
}

/** Admin: a message stuck on WhatsApp goes out on the platform instead. */
export async function adminRerouteToPlatformAction(formData: FormData): Promise<ActionResult> {
  let session;
  try {
    session = await requireAdminSession();
  } catch (e) {
    return handleAdminSessionError(e);
  }
  const res = await rerouteToPlatform({ messageId: String(formData.get("messageId") ?? ""), adminId: session.sub });
  if (!res.ok) return { ok: false, error: res.error };
  revalidatePath(`/admin/inbox/${res.conversationId}`);
  revalidatePath("/admin/inbox");
  return { ok: true };
}
