"use server";

import { revalidatePath } from "next/cache";
import type { ActionResult } from "@/app/actions";
import { requireAdminSession, handleAdminSessionError } from "@/lib/auth/admin-session";
import { prisma } from "@/lib/db/prisma";
import { checkAllocation } from "@/lib/inventory/allocation";
import { afterStockChange } from "@/lib/inventory/stock";

const COPY = {
  ar: {
    NOT_INTEGER: "أدخل أعداداً صحيحة فقط.",
    NEGATIVE: "لا يمكن أن تكون الكمية أقل من صفر.",
    TOO_LARGE: "الكمية أكبر من الحد المسموح.",
    UNTRACKED_SPLIT: "أوقف التتبّع فقط عندما تكون كل الكميات صفراً.",
    BAD_THRESHOLD: "حد التنبيه غير صالح.",
    MISSING: "المنتج غير موجود.",
  },
  en: {
    NOT_INTEGER: "Use whole numbers only.",
    NEGATIVE: "A quantity cannot be below zero.",
    TOO_LARGE: "That quantity is above the allowed limit.",
    UNTRACKED_SPLIT: "Turn tracking off only when every quantity is zero.",
    BAD_THRESHOLD: "The warning limit is not valid.",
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
  try {
    await requireAdminSession();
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
    select: { id: true, stockQuantity: true, availability: true },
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
      stockHeld: tracked ? held : 0,
      lowStockThreshold: threshold,
      ...(reopen ? { availability: "available" } : {}),
      ...(tracked && retail <= 0 ? { availability: "unavailable" } : {}),
    },
  });

  if (tracked) await afterStockChange(id);

  revalidatePath("/admin/inventory");
  revalidatePath(`/admin/products/${id}`);
  revalidatePath("/catalog");
  revalidatePath("/");
  return { ok: true };
}
