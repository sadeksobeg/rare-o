"use server";

import { auditAdmin } from "@/lib/auth/admin-audit";

import { revalidatePath } from "next/cache";
import type { ActionResult } from "@/app/actions";
import { requireAdminSession, handleAdminSessionError } from "@/lib/auth/admin-session";
import { prisma } from "@/lib/db/prisma";
import { checkAllocation } from "@/lib/inventory/allocation";
import { clampHoldHours, setHoldHours } from "@/lib/inventory/hold";
import { afterStockChange } from "@/lib/inventory/stock";
import { recordPileChanges } from "@/lib/inventory/ledger";

const COPY = {
  ar: {
    NOT_INTEGER: "أدخل أعداداً صحيحة فقط.",
    NEGATIVE: "لا يمكن أن تكون الكمية أقل من صفر.",
    TOO_LARGE: "الكمية أكبر من الحد المسموح.",
    UNTRACKED_SPLIT: "أوقف التتبّع فقط عندما تكون كل الكميات صفراً.",
    BAD_THRESHOLD: "حد التنبيه غير صالح.",
    BAD_HOLD: "مدة التعليق بين صفر و ٧٢٠ ساعة.",
    MISSING: "المنتج غير موجود.",
  },
  en: {
    NOT_INTEGER: "Use whole numbers only.",
    NEGATIVE: "A quantity cannot be below zero.",
    TOO_LARGE: "That quantity is above the allowed limit.",
    UNTRACKED_SPLIT: "Turn tracking off only when every quantity is zero.",
    BAD_THRESHOLD: "The warning limit is not valid.",
    BAD_HOLD: "The hold must be between 0 and 720 hours.",
    MISSING: "Product not found.",
  },
} as const;

function num(value: FormDataEntryValue | null): number {
  const n = Number(String(value ?? "").trim());
  return n;
}

export async function setProductAllocationAction(
  _prev: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  let session;
  try {
    session = await requireAdminSession();
  } catch (e) {
    return handleAdminSessionError(e);
  }

  const locale = formData.get("locale") === "en" ? "en" : "ar";
  const copy = COPY[locale];
  const id = String(formData.get("productId") || "");
  const tracked = formData.get("tracked") === "1";
  const retail = tracked ? num(formData.get("retail")) : 0;
  const offer = tracked ? num(formData.get("offer")) : 0;
  const held = tracked ? num(formData.get("held")) : 0;
  const threshold = num(formData.get("threshold"));

  const code = checkAllocation({ tracked, retail, offer, held, threshold });
  if (code) return { ok: false, error: copy[code] };

  const before = await prisma.product.findUnique({
    where: { id },
    select: { id: true, stockQuantity: true, stockOffer: true, stockHeld: true, availability: true },
  });
  if (!before) return { ok: false, error: copy.MISSING };

  const reopen =
    tracked &&
    retail > 0 &&
    before.stockQuantity === 0 &&
    before.availability === "unavailable";

  await prisma.product.update({
    where: { id },
    data: {
      stockQuantity: tracked ? retail : null,
      stockOffer: tracked ? offer : 0,
      // Saving a wholesale quantity moves trader orders onto that pile. Saving 0 keeps
      // (or returns) them on retail, the rule every piece had before the split.
      wholesaleFromOffer: tracked && offer > 0,
      stockHeld: tracked ? held : 0,
      lowStockThreshold: threshold,
      ...(reopen ? { availability: "available" } : {}),
      ...(tracked && retail <= 0 ? { availability: "unavailable" } : {}),
    },
  });

  await recordPileChanges(
    id,
    { retail: before.stockQuantity, offer: before.stockOffer, held: before.stockHeld },
    { retail: tracked ? retail : null, offer: tracked ? offer : 0, held: tracked ? held : 0 },
    "manual",
    session.sub
  );
  if (tracked) await afterStockChange(id);

  revalidatePath("/admin/inventory");
  revalidatePath(`/admin/products/${id}`);
  revalidatePath("/catalog");
  revalidatePath("/");
  await auditAdmin("inventory.allocation", formData);
  return { ok: true };
}

export async function setStockHoldAction(
  _prev: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  try {
    await requireAdminSession();
  } catch (e) {
    return handleAdminSessionError(e);
  }
  const locale = formData.get("locale") === "en" ? "en" : "ar";
  const hours = clampHoldHours(num(formData.get("holdHours")));
  if (hours == null) return { ok: false, error: COPY[locale].BAD_HOLD };
  await setHoldHours(hours);
  revalidatePath("/admin/inventory");
  await auditAdmin("inventory.hold_window", formData);
  return { ok: true };
}
