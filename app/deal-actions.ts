"use server";

import { auditAdmin } from "@/lib/auth/admin-audit";

import { randomBytes } from "node:crypto";
import { redirect, unstable_rethrow } from "next/navigation";
import { revalidatePath } from "next/cache";
import { revalidateHomepageAndCatalogTags } from "@/lib/cache/revalidate-storefront";
import {
  changePasswordSchema,
  dealProposalCreateSchema,
  negotiationEntrySchema,
  publicOfferStatusSchema,
  publicOfferUpsertSchema,
  traderCreateSchema,
  traderLoginSchema,
  traderProfileUpdateSchema,
} from "@/lib/validation/schemas";
import { LAUNCH_CATEGORY_SLUGS } from "@/lib/catalog/constants";
import {
  clearTraderSessionCookie,
  createTraderSessionToken,
  handleTraderSessionError,
  hashPassword,
  requireTraderSession,
  requireTraderSessionAllowPasswordChange,
  setTraderSessionCookie,
  verifyPassword,
} from "@/lib/auth/trader-session";
import {
  handleAdminSessionError,
  requireAdminSession,
} from "@/lib/auth/admin-session";
import { checkNewPassword } from "@/lib/auth/password-policy";
import { safePortalReturnTo } from "@/lib/auth/return-to";
import { prisma } from "@/lib/db/prisma";
import { bothTexts } from "@/lib/messaging/compose";
import { notifyTraderChannels, traderPortalUrl } from "@/lib/trader/notify-channels";
import { siteBaseUrl } from "@/lib/retail-request/order-page";
import {
  addNegotiationEntry,
  adminCompleteDeal,
  adminIssueDealInvoice,
  adminUpdateDealShipping,
  traderClaimDealPayment,
  confirmDealPayment,
  createDealProposal,
  createTraderAccount,
  markDealHandoffOpened,
  resetTraderAccountPassword,
  setTraderAccountStatus,
} from "@/lib/deals/service";
import {
  createPublicCuratedOffer,
  setPublicOfferStatus,
  updatePublicCuratedOffer,
  deletePublicCuratedOffer,
} from "@/lib/offers/service";
import type { ActionResult } from "@/app/actions";

export async function traderLoginAction(
  _prev: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  const { clearLoginFailures, isLoginLocked, recordLoginFailure } =
    await import("@/lib/auth/rate-limit");

  const parsed = traderLoginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!parsed.success) {
    return { ok: false, error: "LOGIN_INVALID" };
  }

  const email = parsed.data.email.toLowerCase();
  const lock = isLoginLocked("trader", email);
  if (lock.locked) {
    return {
      ok: false,
      error: "LOGIN_LOCKED",
      data: { retryAfterSec: lock.retryAfterSec ?? 60 },
    };
  }

  const trader = await prisma.traderAccount.findUnique({
    where: { email },
  });
  if (!trader || trader.status !== "active") {
    recordLoginFailure("trader", email);
    return { ok: false, error: "LOGIN_INVALID" };
  }

  const valid = await verifyPassword(parsed.data.password, trader.passwordHash);
  if (!valid) {
    recordLoginFailure("trader", email);
    return { ok: false, error: "LOGIN_INVALID" };
  }

  clearLoginFailures("trader", email);
  const token = await createTraderSessionToken({
    sub: trader.id,
    email: trader.email,
    displayName: trader.displayName,
    mustChangePassword: trader.mustChangePassword,
    pwv: trader.passwordChangedAt?.getTime() ?? 0,
  });
  await setTraderSessionCookie(token);
  redirect(safePortalReturnTo(formData.get("returnTo"), "/trader"));
}

export async function traderLogoutAction(): Promise<void> {
  await clearTraderSessionCookie();
  redirect("/trader/login");
}

/** Used both by the forced /trader/force-password-change screen and the
 *  normal profile "change password" section — same policy either way. */
export async function traderChangePasswordAction(
  _prev: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  let session;
  try {
    session = await requireTraderSessionAllowPasswordChange();
  } catch (e) {
    return handleTraderSessionError(e);
  }

  const parsed = changePasswordSchema.safeParse({
    currentPassword: formData.get("currentPassword"),
    newPassword: formData.get("newPassword"),
    confirmPassword: formData.get("confirmPassword"),
  });
  if (!parsed.success) {
    return { ok: false, error: "LOGIN_INVALID" };
  }

  const { clearLoginFailures, isLoginLocked, recordLoginFailure } =
    await import("@/lib/auth/rate-limit");
  const lock = isLoginLocked("trader-pwchange", session.sub);
  if (lock.locked) {
    return {
      ok: false,
      error: "LOGIN_LOCKED",
      data: { retryAfterSec: lock.retryAfterSec ?? 60 },
    };
  }

  const trader = await prisma.traderAccount.findUnique({
    where: { id: session.sub },
    select: { id: true, email: true, passwordHash: true },
  });
  if (!trader) {
    return { ok: false, error: "Unauthorized" };
  }

  const currentOk = await verifyPassword(
    parsed.data.currentPassword,
    trader.passwordHash
  );
  if (!currentOk) {
    recordLoginFailure("trader-pwchange", session.sub);
    return { ok: false, error: "CURRENT_WRONG" };
  }
  clearLoginFailures("trader-pwchange", session.sub);

  const policyError = checkNewPassword(
    parsed.data.newPassword,
    parsed.data.confirmPassword,
    parsed.data.currentPassword,
    trader.email
  );
  if (policyError) {
    return { ok: false, error: policyError };
  }

  const passwordHash = await hashPassword(parsed.data.newPassword);
  const now = new Date();
  await prisma.traderAccount.update({
    where: { id: trader.id },
    data: { passwordHash, mustChangePassword: false, passwordChangedAt: now },
  });

  const token = await createTraderSessionToken({
    sub: trader.id,
    email: trader.email,
    displayName: session.displayName,
    mustChangePassword: false,
    pwv: now.getTime(),
  });
  await setTraderSessionCookie(token);
  return { ok: true };
}

/** AUTH-07 — bump passwordChangedAt so other trader JWTs fail pwv. */
export async function traderInvalidateOtherSessionsAction(): Promise<ActionResult> {
  let session;
  try {
    session = await requireTraderSession();
  } catch (e) {
    return handleTraderSessionError(e);
  }

  const trader = await prisma.traderAccount.findUnique({
    where: { id: session.sub },
    select: { id: true, email: true, mustChangePassword: true },
  });
  if (!trader) {
    return { ok: false, error: "Unauthorized" };
  }

  const now = new Date();
  await prisma.traderAccount.update({
    where: { id: trader.id },
    data: { passwordChangedAt: now },
  });

  const token = await createTraderSessionToken({
    sub: trader.id,
    email: trader.email,
    displayName: session.displayName,
    mustChangePassword: trader.mustChangePassword,
    pwv: now.getTime(),
  });
  await setTraderSessionCookie(token);
  return { ok: true };
}

function generateTempPassword(length = 14): string {
  const alphabet =
    "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";
  const bytes = randomBytes(length);
  let out = "";
  for (let i = 0; i < length; i++) {
    out += alphabet[bytes[i]! % alphabet.length]!;
  }
  return out;
}

export async function adminCreateTraderAction(
  _prev: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  let session;
  try {
    session = await requireAdminSession();
  } catch (e) {
    return handleAdminSessionError(e);
  }

  const tempPassword = generateTempPassword();
  // The sign-in address comes from the name: on @rareoud.com, never repeated.
  const { uniqueTraderEmail } = await import("@/lib/deals/trader-email");
  const displayName = String(formData.get("displayName") || "");
  const parsed = traderCreateSchema.safeParse({
    email: await uniqueTraderEmail(displayName),
    password: tempPassword,
    displayName: formData.get("displayName"),
    companyName: formData.get("companyName") || "",
    phone: formData.get("phone") || "",
    adminNotes: formData.get("adminNotes") || "",
  });
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid trader",
    };
  }

  try {
    let trader;
    // two admins creating the same name at once: take the next free address
    for (let attempt = 0; ; attempt++) {
      try {
        trader = await createTraderAccount(parsed.data);
        break;
      } catch (e) {
        if (attempt >= 3 || !(e instanceof Error) || e.message !== "TRADER_EMAIL_EXISTS") throw e;
        parsed.data.email = await uniqueTraderEmail(displayName);
      }
    }
    const { writeAdminAudit } = await import("@/lib/auth/admin-audit");
    await writeAdminAudit({
      adminId: session.sub,
      action: "trader.create",
      targetType: "trader",
      targetId: trader.id,
      meta: { email: parsed.data.email.trim().toLowerCase() },
    });
    revalidatePath("/admin/traders");
    return {
      ok: true,
      message: "Trader created",
      data: {
        tempPassword,
        email: parsed.data.email.trim().toLowerCase(),
      },
    };
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Create failed";
    if (msg === "TRADER_EMAIL_EXISTS") {
      return { ok: false, error: "Email already exists" };
    }
    return { ok: false, error: msg };
  }
}

export async function adminSetTraderStatusAction(
  formData: FormData
): Promise<ActionResult> {
  let session;
  try {
    session = await requireAdminSession();
  } catch (e) {
    return handleAdminSessionError(e);
  }

  const traderId = String(formData.get("traderId") || "");
  const status = String(formData.get("status") || "");
  if (!traderId || (status !== "active" && status !== "disabled")) {
    return { ok: false, error: "Invalid status change" };
  }

  try {
    await setTraderAccountStatus(traderId, status);
    const { writeAdminAudit } = await import("@/lib/auth/admin-audit");
    await writeAdminAudit({
      adminId: session.sub,
      action: "trader.status",
      targetType: "trader",
      targetId: traderId,
      meta: { status },
    });
    revalidatePath("/admin/traders");
    revalidatePath(`/admin/traders/${traderId}`);

    return { ok: true };
  } catch (e) {
    return {
      ok: false,
      error: e instanceof Error ? e.message : "Update failed",
    };
  }
}

export async function adminResetTraderPasswordAction(
  formData: FormData
): Promise<ActionResult> {
  let session;
  try {
    session = await requireAdminSession();
  } catch (e) {
    return handleAdminSessionError(e);
  }

  const traderId = String(formData.get("traderId") || "");
  if (!traderId) {
    return { ok: false, error: "Invalid trader" };
  }

  const trader = await prisma.traderAccount.findUnique({
    where: { id: traderId },
    select: { id: true, email: true },
  });
  if (!trader) {
    return { ok: false, error: "Trader not found" };
  }

  const tempPassword = generateTempPassword();
  try {
    await resetTraderAccountPassword(traderId, tempPassword);
    const { writeAdminAudit } = await import("@/lib/auth/admin-audit");
    await writeAdminAudit({
      adminId: session.sub,
      action: "trader.password_reset",
      targetType: "trader",
      targetId: traderId,
    });
    revalidatePath("/admin/traders");
    revalidatePath(`/admin/traders/${traderId}`);
    return {
      ok: true,
      message: "Password reset",
      data: { tempPassword, email: trader.email },
    };
  } catch (e) {
    return {
      ok: false,
      error: e instanceof Error ? e.message : "Reset failed",
    };
  }
}

export async function adminUpdateTraderProfileAction(
  _prev: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  let session;
  try {
    session = await requireAdminSession();
  } catch (e) {
    return handleAdminSessionError(e);
  }

  const parsed = traderProfileUpdateSchema.safeParse({
    traderId: formData.get("traderId"),
    displayName: formData.get("displayName"),
    companyName: formData.get("companyName") || "",
    phone: formData.get("phone") || "",
    adminNotes: formData.get("adminNotes") || "",
    interestNotes: formData.get("interestNotes") || "",
  });
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid trader",
    };
  }

  const slugs = formData
    .getAll("interestCategorySlugs")
    .map((v) => String(v).trim())
    .filter(Boolean)
    .filter((s) =>
      (LAUNCH_CATEGORY_SLUGS as readonly string[]).includes(s)
    );

  const existing = await prisma.traderAccount.findUnique({
    where: { id: parsed.data.traderId },
    select: { id: true },
  });
  if (!existing) {
    return { ok: false, error: "Trader not found" };
  }

  await prisma.traderAccount.update({
    where: { id: existing.id },
    data: {
      displayName: parsed.data.displayName,
      companyName: parsed.data.companyName ?? "",
      phone: parsed.data.phone ?? "",
      adminNotes: parsed.data.adminNotes ?? "",
      interestNotes: parsed.data.interestNotes ?? "",
      interestCategorySlugs: slugs.join(","),
    },
  });

  const { writeAdminAudit } = await import("@/lib/auth/admin-audit");
  await writeAdminAudit({
    adminId: session.sub,
    action: "trader.update",
    targetType: "trader",
    targetId: existing.id,
    meta: {
      interestCount: slugs.length,
    },
  });

  revalidatePath("/admin/traders");
  revalidatePath(`/admin/traders/${existing.id}`);
  return { ok: true, message: "Trader updated" };
}

export async function traderCreateDealAction(
  _prev: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  let session;
  try {
    session = await requireTraderSession();
  } catch (e) {
    return handleTraderSessionError(e);
  }

  const parsed = dealProposalCreateSchema.safeParse({
    dealKind: formData.get("dealKind"),
    title: formData.get("title"),
    productId: formData.get("productId") || null,
    modelNumber: formData.get("modelNumber"),
    proposedPrice: formData.get("proposedPrice"),
    currency: formData.get("currency"),
    quantity: formData.get("quantity"),
    conditionsNotes: formData.get("conditionsNotes") || "",
    destinationCountry: formData.get("destinationCountry") || "",
    message: formData.get("message") || "",
  });
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid proposal",
    };
  }

  try {
    // traderId from session only — ignore any client-supplied traderId
    const deal = await createDealProposal({
      traderId: session.sub,
      dealKind: parsed.data.dealKind,
      title: parsed.data.title,
      productId: parsed.data.productId,
      modelNumber: parsed.data.modelNumber,
      proposedPrice: parsed.data.proposedPrice,
      currency: parsed.data.currency,
      quantity: parsed.data.quantity,
      conditionsNotes: parsed.data.conditionsNotes,
      destinationCountry: parsed.data.destinationCountry,
      message: parsed.data.message,
    });
    // Do not redirect here — waiting for the detail RSC (cold compile) made
    // submit feel stuck for tens of seconds. Client navigates after ok.
    revalidatePath("/trader/deals");
    revalidatePath("/trader");
    revalidatePath("/admin");
    revalidatePath("/admin/deals");
    return { ok: true, data: { id: deal.id, reference: deal.reference } };
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Create failed";
    return { ok: false, error: msg };
  }
}

export async function traderNegotiateAction(
  _prev: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  let session;
  try {
    session = await requireTraderSession();
  } catch (e) {
    return handleTraderSessionError(e);
  }

  const parsed = negotiationEntrySchema.safeParse({
    dealId: formData.get("dealId"),
    action: formData.get("action"),
    message: formData.get("message") || "",
    proposedPrice: formData.get("proposedPrice"),
    currency: formData.get("currency"),
    quantity: formData.get("quantity"),
    conditionsNotes: formData.get("conditionsNotes"),
  });
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid entry",
    };
  }

  try {
    const { deal } = await addNegotiationEntry({
      dealId: parsed.data.dealId,
      action: parsed.data.action,
      actorRole: "trader",
      actorTraderId: session.sub,
      message: parsed.data.message,
      proposedPrice: parsed.data.proposedPrice,
      currency: parsed.data.currency,
      quantity: parsed.data.quantity,
      conditionsNotes: parsed.data.conditionsNotes,
    });
    revalidatePath(`/trader/deals/${deal.id}`);
    revalidatePath("/trader/deals");
    revalidatePath("/trader");
    revalidatePath("/admin");
    revalidatePath(`/admin/deals/${deal.id}`);
    revalidatePath("/admin/deals");
    return { ok: true, data: { status: deal.status } };
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Negotiation failed";
    if (msg === "FORBIDDEN" || msg === "DEAL_NOT_FOUND") {
      return { ok: false, error: "Not allowed" };
    }
    return { ok: false, error: msg };
  }
}

export async function adminNegotiateAction(
  _prev: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  let session;
  try {
    session = await requireAdminSession();
  } catch (e) {
    return handleAdminSessionError(e);
  }

  const parsed = negotiationEntrySchema.safeParse({
    dealId: formData.get("dealId"),
    action: formData.get("action"),
    message: formData.get("message") || "",
    proposedPrice: formData.get("proposedPrice"),
    currency: formData.get("currency"),
    quantity: formData.get("quantity"),
    conditionsNotes: formData.get("conditionsNotes"),
  });
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid entry",
    };
  }

  try {
    const { deal, conflictWarnings } = await addNegotiationEntry({
      dealId: parsed.data.dealId,
      action: parsed.data.action,
      actorRole: "admin",
      actorAdminId: session.sub,
      message: parsed.data.message,
      proposedPrice: parsed.data.proposedPrice,
      currency: parsed.data.currency,
      quantity: parsed.data.quantity,
      conditionsNotes: parsed.data.conditionsNotes,
    });
    revalidatePath(`/admin/deals/${deal.id}`);
    revalidatePath("/admin/deals");
    revalidatePath("/trader");
    revalidatePath("/trader/notifications");
    await auditAdmin("deal.negotiate", formData);
    return {
      ok: true,
      data: {
        status: deal.status,
        conflictWarnings: conflictWarnings.map((w) => ({
          reference: w.reference,
          traderDisplayName: w.traderDisplayName,
          status: w.status,
        })),
      },
    };
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Negotiation failed";
    return { ok: false, error: msg };
  }
}

/** Error codes the offer form turns into words (lib/offers/admin-copy.ts). */
const OFFER_ERROR_CODES = new Set([
  "OFFER_NOT_FOUND",
  "OFFER_WINDOW_ORDER",
  "OFFER_WINDOW_INVALID",
  "OFFER_INVALID",
  "OFFER_IMAGE_TYPE",
  "OFFER_IMAGE_SIZE",
  "OFFER_IMAGE_GENERIC",
  "OFFER_IMAGE_HEIC",
  "OFFER_IMAGE_CORRUPT",
  "OFFER_IMAGE_DIM",
  "OFFER_PRICE_INVALID",
  "OFFER_SLUG_TAKEN",
  "OFFER_SAVE_FAILED",
  "OFFER_STATUS_FAILED",
  "DEAL_NOT_FOUND",
  "PRODUCT_NOT_FOUND",
  "PUBLISH_NEEDS_TITLE_AR",
  "PUBLISH_NEEDS_SUMMARY_AR",
  "PUBLISH_NEEDS_PRODUCT_OR_PLATE",
  "PUBLISH_NEEDS_ACCEPTED_DEAL",
  "PUBLISH_ENDED",
]);

function offerErrorCode(e: unknown, fallback: string): string {
  const msg = e instanceof Error ? e.message : "";
  if (OFFER_ERROR_CODES.has(msg)) return msg;
  if (msg.includes("Unique constraint")) return "OFFER_SLUG_TAKEN";
  return fallback;
}

function revalidateOfferSurfaces(id?: string, slug?: string) {
  revalidatePath("/admin/offers");
  if (id) revalidatePath(`/admin/offers/${id}`);
  revalidatePath("/offers");
  revalidatePath("/trader/offers");
  if (slug) {
    revalidatePath(`/offers/${slug}`);
    revalidatePath(`/trader/offers/${slug}`);
  }
  revalidatePath("/");
  revalidateHomepageAndCatalogTags();
}

export async function adminUpsertPublicOfferAction(
  _prev: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  let session;
  try {
    session = await requireAdminSession();
  } catch (e) {
    return handleAdminSessionError(e);
  }

  const id = String(formData.get("id") || "");
  const { parseOfferMoment } = await import("@/lib/offers/window");

  // Check the words first, so a refused save leaves no picture behind on disk.
  const parsed = publicOfferUpsertSchema.safeParse({
    id: id || undefined,
    titleAr: formData.get("titleAr") || "",
    titleEn: formData.get("titleEn") || "",
    summaryAr: formData.get("summaryAr") || "",
    summaryEn: formData.get("summaryEn") || "",
    audience: formData.get("audience") || "both",
    imagePath: String(formData.get("imagePath") || "").trim() || null,
    dealProposalId: formData.get("dealProposalId") || null,
    productId: formData.get("productId") || null,
    sortOrder: formData.get("sortOrder") || 0,
    template: formData.get("template") || "edition",
    startsAt: formData.get("startsAt") || "",
    endsAt: formData.get("endsAt") || "",
    badgeAr: formData.get("badgeAr") || "",
    badgeEn: formData.get("badgeEn") || "",
    highlightsAr: formData.get("highlightsAr") || "",
    highlightsEn: formData.get("highlightsEn") || "",
    imageAltAr: formData.get("imageAltAr") || "",
    imageAltEn: formData.get("imageAltEn") || "",
    countdown: formData.get("countdown") === "1",
  });
  if (!parsed.success) return { ok: false, error: "OFFER_INVALID" };

  // Wholesale price for traders: empty clears it. Arabic digits and thousands commas are fine.
  const { parseOfferTraderPrice } = await import("@/lib/offers/trader-price");
  const traderPrice = parseOfferTraderPrice(
    formData.get("traderPrice"),
    formData.get("traderCurrency")
  );
  if (!traderPrice.ok) return { ok: false, error: "OFFER_PRICE_INVALID" };

  const startsAt = parseOfferMoment(parsed.data.startsAt);
  const endsAt = parseOfferMoment(parsed.data.endsAt);
  if ((parsed.data.startsAt && !startsAt) || (parsed.data.endsAt && !endsAt)) {
    return { ok: false, error: "OFFER_WINDOW_INVALID" };
  }
  if (startsAt && endsAt && endsAt.getTime() <= startsAt.getTime()) {
    return { ok: false, error: "OFFER_WINDOW_ORDER" };
  }

  const existing = id
    ? await prisma.publicCuratedOffer.findUnique({
        where: { id },
        select: { gallery: true, imagePlate: true, imagePath: true },
      })
    : null;
  if (id && !existing) return { ok: false, error: "OFFER_NOT_FOUND" };

  const { storeOfferImage } = await import("@/lib/offers/media");
  const { parseOfferGallery } = await import("@/lib/offers/gallery");
  const imageError = (code: string) => `OFFER_IMAGE_${code}`;

  let imagePath: string | null = parsed.data.imagePath ?? null;
  let imagePlate = existing?.imagePlate ?? false;
  // The hidden field may only keep the stored cover, never point at another file.
  if (imagePath && imagePath !== existing?.imagePath) imagePath = null;
  const file = formData.get("imageFile");
  if (formData.get("clearImage") === "1") {
    imagePath = null;
    imagePlate = false;
  } else if (file instanceof File && file.size > 0) {
    const stored = await storeOfferImage(file);
    if (!stored.ok) return { ok: false, error: imageError(stored.error) };
    imagePath = stored.path;
    imagePlate = stored.plate;
  }

  const removed = new Set(formData.getAll("removeGallery").map((value) => String(value)));
  const gallery = parseOfferGallery(existing?.gallery).filter(
    (frame) => !removed.has(frame.path)
  );
  const extras = formData
    .getAll("galleryFiles")
    .filter((item): item is File => item instanceof File && item.size > 0)
    .slice(0, 6);
  for (const extra of extras) {
    if (gallery.length >= 6) break;
    const stored = await storeOfferImage(extra);
    if (!stored.ok) return { ok: false, error: imageError(stored.error) };
    gallery.push({ path: stored.path, plate: stored.plate });
  }

  const input = {
    titleAr: parsed.data.titleAr,
    titleEn: parsed.data.titleEn,
    summaryAr: parsed.data.summaryAr,
    summaryEn: parsed.data.summaryEn,
    audience: parsed.data.audience,
    imagePath,
    imagePlate,
    gallery,
    dealProposalId: parsed.data.dealProposalId ?? null,
    productId: parsed.data.productId ?? null,
    sortOrder: parsed.data.sortOrder,
    template: parsed.data.template,
    startsAt,
    endsAt,
    badgeAr: parsed.data.badgeAr,
    badgeEn: parsed.data.badgeEn,
    highlightsAr: parsed.data.highlightsAr,
    highlightsEn: parsed.data.highlightsEn,
    imageAltAr: parsed.data.imageAltAr,
    imageAltEn: parsed.data.imageAltEn,
    countdown: parsed.data.countdown,
    // Sold-out ending needs a linked piece to count; without one it is simply off.
    ...(formData.has("endsWhenSoldOut")
      ? { endsWhenSoldOut: formData.get("endsWhenSoldOut") === "1" && Boolean(parsed.data.productId) }
      : {}),
    // Only a form that shows the field may change it (older open tabs keep the stored price).
    ...(formData.has("traderPrice")
      ? { traderPrice: traderPrice.price, traderCurrency: traderPrice.currency }
      : {}),
  };

  const { writeAdminAudit } = await import("@/lib/auth/admin-audit");
  let createdId: string;
  try {
    if (id) {
      const offer = await updatePublicCuratedOffer(id, input);
      await writeAdminAudit({
        adminId: session.sub,
        action: "offer.update",
        targetType: "offer",
        targetId: id,
        meta: { template: offer.template, startsAt, endsAt, status: offer.status },
      });
      revalidateOfferSurfaces(id, offer.slug);
      return { ok: true };
    }
    const offer = await createPublicCuratedOffer(input);
    await writeAdminAudit({
      adminId: session.sub,
      action: "offer.create",
      targetType: "offer",
      targetId: offer.id,
      meta: { template: offer.template, slug: offer.slug },
    });
    revalidateOfferSurfaces();
    createdId = offer.id;
  } catch (e) {
    return { ok: false, error: offerErrorCode(e, "OFFER_SAVE_FAILED") };
  }
  redirect(`/admin/offers/${createdId}`);
}

export async function adminSetPublicOfferStatusAction(
  formData: FormData
): Promise<ActionResult> {
  let session;
  try {
    session = await requireAdminSession();
  } catch (e) {
    return handleAdminSessionError(e);
  }

  const parsed = publicOfferStatusSchema.safeParse({
    id: formData.get("id"),
    status: formData.get("status"),
  });
  if (!parsed.success) {
    return { ok: false, error: "OFFER_INVALID" };
  }

  const plateAck =
    formData.get("plateAck") === "on" || formData.get("plateAck") === "true";

  try {
    const offer = await setPublicOfferStatus(parsed.data.id, parsed.data.status, {
      plateAck,
    });
    const { writeAdminAudit } = await import("@/lib/auth/admin-audit");
    await writeAdminAudit({
      adminId: session.sub,
      action: "offer.status",
      targetType: "offer",
      targetId: parsed.data.id,
      meta: { status: parsed.data.status },
    });
    revalidateOfferSurfaces(parsed.data.id, offer.slug);
    return { ok: true };
  } catch (e) {
    return { ok: false, error: offerErrorCode(e, "OFFER_STATUS_FAILED") };
  }
}

/** Delete an offer (the editor asks for confirmation first). */
export async function adminDeletePublicOfferAction(formData: FormData): Promise<void> {
  const session = await requireAdminSession();
  const id = String(formData.get("id") || "").trim();
  if (!id) redirect("/admin/offers");
  let slug: string | undefined;
  try {
    const offer = await deletePublicCuratedOffer(id);
    slug = offer.slug;
    const { writeAdminAudit } = await import("@/lib/auth/admin-audit");
    await writeAdminAudit({
      adminId: session.sub,
      action: "offer.delete",
      targetType: "offer",
      targetId: id,
      meta: { slug: offer.slug, titleAr: offer.titleAr, titleEn: offer.titleEn, status: offer.status },
    });
  } catch (e) {
    unstable_rethrow(e);
    // Already gone (another tab): the list is the right place either way.
  }
  revalidateOfferSurfaces(id, slug);
  redirect("/admin/offers?deleted=1");
}

export async function adminCreateOfferDraftFromDealAction(
  formData: FormData
): Promise<void> {
  await requireAdminSession();

  const dealId = String(formData.get("dealId") || "");
  if (!dealId) throw new Error("Missing deal");

  const deal = await prisma.dealProposal.findUnique({ where: { id: dealId } });
  if (!deal) throw new Error("Deal not found");

  const slugBase = deal.reference.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  const offer = await createPublicCuratedOffer({
    slug: `${slugBase}-offer`,
    titleEn: deal.title,
    titleAr: deal.title,
    summaryEn: deal.conditionsNotes || "",
    summaryAr: deal.conditionsNotes || "",
    dealProposalId: deal.id,
    productId: deal.productId,
  });
  revalidatePath("/admin/offers");
  revalidatePath(`/admin/deals/${dealId}`);
  await auditAdmin("offer.draft_from_deal", formData);
  redirect(`/admin/offers/${offer.id}`);
}

export async function adminConfirmDealPaymentAction(
  _prev: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  let session;
  try {
    session = await requireAdminSession();
  } catch (e) {
    return handleAdminSessionError(e);
  }
  const dealId = String(formData.get("dealId") ?? "");
  if (!dealId) return { ok: false, error: "Missing deal" };
  try {
    await confirmDealPayment({ dealId, adminId: session.sub });
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "ERROR" };
  }
  revalidatePath(`/admin/deals/${dealId}`);
  revalidatePath(`/trader/deals/${dealId}`);
  revalidatePath("/admin/deals");
  revalidatePath("/trader/deals");
  await auditAdmin("deal.payment", formData);
  return { ok: true };
}

export async function traderOpenDealHandoffAction(
  formData: FormData
): Promise<ActionResult> {
  let session;
  try {
    session = await requireTraderSession();
  } catch (e) {
    return handleTraderSessionError(e);
  }
  const dealId = String(formData.get("dealId") ?? "");
  if (!dealId) return { ok: false, error: "Missing deal" };
  try {
    await markDealHandoffOpened({ dealId, traderId: session.sub });
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "ERROR" };
  }
  revalidatePath(`/trader/deals/${dealId}`);
  return { ok: true };
}


function dealMsg(e: unknown, fallback: string): string {
  return e instanceof Error ? e.message : fallback;
}

async function tellTrader(
  deal: { id: string; reference: string; traderId: string },
  adminId: string,
  headline: string,
  note?: string,
  details?: (string | null)[],
  link = traderPortalUrl(`/trader/deals/${deal.id}`),
  linkLabel = "تفاصيل الصفقة:"
): Promise<string> {
  const tr = await prisma.traderAccount.findUnique({ where: { id: deal.traderId }, select: { displayName: true } });
  const res = await notifyTraderChannels({
    traderId: deal.traderId,
    adminId,
    ...bothTexts({
      ar: true,
      trader: true,
      name: tr?.displayName,
      headline,
      context: `الصفقة رقم ${deal.reference}`,
      details,
      note,
      linkLabel,
      link,
    }),
  });
  return `${res.platform ? "platform" : "noplatform"}:${res.whatsapp}`;
}

/** Admin: issue the invoice and put its link into the trader's chat (platform + WhatsApp) in one click. */
export async function adminSendDealInvoiceAction(
  formData: FormData
): Promise<ActionResult & { data?: { notified: string; url: string } }> {
  let session;
  try {
    session = await requireAdminSession();
  } catch (e) {
    return handleAdminSessionError(e);
  }
  const dealId = String(formData.get("dealId") ?? "");
  try {
    const inv = await adminIssueDealInvoice({ dealId, adminId: session.sub });
    const url = `${siteBaseUrl()}/deal-invoice/${inv.invoiceToken}`;
    const notified = await tellTrader(
      inv,
      session.sub,
      "فاتورة صفقتك جاهزة",
      "افتح صفحة الصفقة وناقش آلية الدفع مع الإدارة عبر المنصة أو واتساب — لا يُعتبر النقر إتماماً للدفع.",
      [],
      url,
      "عرض الفاتورة:"
    );
    revalidatePath(`/admin/deals/${dealId}`);
    revalidatePath(`/trader/deals/${dealId}`);
    await auditAdmin("deal.invoice", formData);
    return { ok: true, data: { notified, url } };
  } catch (e) {
    return { ok: false, error: dealMsg(e, "Failed") };
  }
}

/** Trader: open a payment discussion via the platform or WhatsApp. */
export async function traderClaimDealPaymentAction(formData: FormData): Promise<ActionResult> {
  let session;
  try {
    session = await requireTraderSession();
  } catch (e) {
    return handleTraderSessionError(e);
  }
  const dealId = String(formData.get("dealId") ?? "");
  const via = String(formData.get("via") ?? "") === "whatsapp" ? "whatsapp" : "platform";
  try {
    const before = await prisma.dealProposal.findFirst({
      where: { id: dealId, traderId: session.sub },
      select: { reference: true, paymentClaimedAt: true },
    });
    await traderClaimDealPayment({ dealId, traderId: session.sub, via });
    if (via === "platform" && before && !before.paymentClaimedAt) {
      const { openPlatformDiscussion } = await import("@/lib/trader/contact");
      await openPlatformDiscussion({
        traderId: session.sub,
        text: `أودّ مناقشة آلية الدفع للصفقة ${before.reference}.`,
        path: `/trader/deals/${dealId}`,
      });
    }
    revalidatePath(`/admin/deals/${dealId}`);
    revalidatePath(`/trader/deals/${dealId}`);
    return { ok: true };
  } catch (e) {
    return { ok: false, error: dealMsg(e, "Failed") };
  }
}

/** Trader says the transfer was sent; the admin confirms that it arrived. */
export async function traderConfirmDealPaymentAction(formData: FormData): Promise<ActionResult> {
  let session;
  try {
    session = await requireTraderSession();
  } catch (e) {
    return handleTraderSessionError(e);
  }
  const dealId = String(formData.get("dealId") ?? "");
  if (!dealId) return { ok: false, error: "Missing deal" };
  try {
    const { traderReportDealPayment } = await import("@/lib/deals/service");
    await traderReportDealPayment({ dealId, traderId: session.sub });
    revalidatePath(`/admin/deals/${dealId}`);
    revalidatePath(`/trader/deals/${dealId}`);
    revalidatePath("/admin/deals");
    revalidatePath("/trader/deals");
    return { ok: true };
  } catch (e) {
    return { ok: false, error: dealMsg(e, "Failed") };
  }
}

/** Admin: record the shipment (tracking optional) and tell the trader. */
export async function adminUpdateDealShippingAction(
  formData: FormData
): Promise<ActionResult & { data?: { notified: string } }> {
  let session;
  try {
    session = await requireAdminSession();
  } catch (e) {
    return handleAdminSessionError(e);
  }
  const dealId = String(formData.get("dealId") ?? "");
  try {
    const d = await adminUpdateDealShipping({
      dealId,
      carrier: String(formData.get("carrier") ?? ""),
      trackingReference: String(formData.get("trackingReference") ?? ""),
      adminId: session.sub,
    });
    const notified = await tellTrader(d, session.sub, "تحديث شحن صفقتك", undefined, [
      d.carrier ? `شركة الشحن: ${d.carrier}` : null,
      d.trackingReference ? `رقم التتبع: ${d.trackingReference}` : null,
    ]);
    revalidatePath(`/admin/deals/${dealId}`);
    revalidatePath(`/trader/deals/${dealId}`);
    await auditAdmin("deal.shipping", formData);
    return { ok: true, data: { notified } };
  } catch (e) {
    return { ok: false, error: dealMsg(e, "Failed") };
  }
}

/** Admin: complete the deal (after shipping). */
export async function adminCompleteDealAction(
  formData: FormData
): Promise<ActionResult & { data?: { notified: string } }> {
  let session;
  try {
    session = await requireAdminSession();
  } catch (e) {
    return handleAdminSessionError(e);
  }
  const dealId = String(formData.get("dealId") ?? "");
  try {
    const d = await adminCompleteDeal({ dealId, adminId: session.sub });
    const notified = await tellTrader(d, session.sub, "أُغلقت صفقتك", "شكراً لتعاملك مع RARE OUD.");
    revalidatePath(`/admin/deals/${dealId}`);
    revalidatePath(`/trader/deals/${dealId}`);
    revalidatePath("/admin/deals");
    revalidatePath("/trader/deals");
    await auditAdmin("deal.complete", formData);
    return { ok: true, data: { notified } };
  } catch (e) {
    return { ok: false, error: dealMsg(e, "Failed") };
  }
}

/** Trader may also close the deal once shipping is recorded. */
export async function traderCompleteDealAction(formData: FormData): Promise<ActionResult> {
  let session;
  try {
    session = await requireTraderSession();
  } catch (e) {
    return handleTraderSessionError(e);
  }
  const dealId = String(formData.get("dealId") ?? "");
  try {
    await adminCompleteDeal({ dealId, traderId: session.sub });
    revalidatePath(`/admin/deals/${dealId}`);
    revalidatePath(`/trader/deals/${dealId}`);
    revalidatePath("/admin/deals");
    revalidatePath("/trader/deals");
    return { ok: true };
  } catch (e) {
    return { ok: false, error: dealMsg(e, "Failed") };
  }
}

/** Admin or trader: end a deal after agreement (before shipping). */
export async function adminCancelDealAction(formData: FormData): Promise<ActionResult & { data?: { notified: string } }> {
  let session;
  try {
    session = await requireAdminSession();
  } catch (e) {
    return handleAdminSessionError(e);
  }
  const dealId = String(formData.get("dealId") ?? "");
  const reason = String(formData.get("reason") ?? "");
  try {
    const { cancelAgreedDeal } = await import("@/lib/deals/service");
    const d = await cancelAgreedDeal({ dealId, adminId: session.sub, reason });
    const notified = await tellTrader(
      d,
      session.sub,
      "أُلغيت صفقتك",
      [reason.trim(), d.refund ? "المبلغ الذي دفعته سيُعاد إليك." : ""].filter(Boolean).join("\n") || undefined
    );
    revalidatePath(`/admin/deals/${dealId}`);
    revalidatePath(`/trader/deals/${dealId}`);
    revalidatePath("/admin/deals");
    revalidatePath("/trader/deals");
    await auditAdmin("deal.cancel", formData);
    return { ok: true, data: { notified } };
  } catch (e) {
    return { ok: false, error: dealMsg(e, "Failed") };
  }
}

export async function traderCancelDealAction(formData: FormData): Promise<ActionResult> {
  let session;
  try {
    session = await requireTraderSession();
  } catch (e) {
    return handleTraderSessionError(e);
  }
  const dealId = String(formData.get("dealId") ?? "");
  try {
    const { cancelAgreedDeal } = await import("@/lib/deals/service");
    await cancelAgreedDeal({ dealId, traderId: session.sub, reason: String(formData.get("reason") ?? "") });
    revalidatePath(`/admin/deals/${dealId}`);
    revalidatePath(`/trader/deals/${dealId}`);
    revalidatePath("/admin/deals");
    revalidatePath("/trader/deals");
    return { ok: true };
  } catch (e) {
    return { ok: false, error: dealMsg(e, "Failed") };
  }
}

/** The address a new trader will get, shown while the admin types the name. */
export async function previewTraderEmailAction(name: string): Promise<string | null> {
  try {
    await requireAdminSession();
  } catch {
    return null;
  }
  if (!name.trim()) return null;
  const { uniqueTraderEmail } = await import("@/lib/deals/trader-email");
  return uniqueTraderEmail(name.slice(0, 120));
}
