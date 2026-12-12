"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { writeAdminAudit } from "@/lib/auth/admin-audit";
import { requireAdminSession } from "@/lib/auth/admin-session";
import { restoreDeletedRecord, restoreProductRevision } from "@/lib/ops/recycle";
import { revalidateHomepageAndCatalogTags } from "@/lib/cache/revalidate-storefront";
import { requireSupportSession } from "@/lib/staff/roles";

function revalidateStorefront() {
  revalidatePath("/catalog");
  revalidatePath("/");
  revalidateHomepageAndCatalogTags();
}

/** Support puts a deleted category, promo slide or product picture back. */
export async function restoreDeletedAction(formData: FormData): Promise<void> {
  const s = await requireSupportSession();
  const id = String(formData.get("id") || "");
  const res = id ? await restoreDeletedRecord(id, s.sub) : ({ ok: false, error: "NOT_FOUND" } as const);
  if (res.ok) {
    await writeAdminAudit({
      adminId: s.sub,
      action: `restore.${res.entity}`,
      targetType: res.entity === "product_image" ? "product" : res.entity,
      targetId: res.parentId ?? res.entityId,
      meta: { binId: id, entityId: res.entityId },
    });
    if (res.entity === "category") {
      revalidatePath("/admin/categories");
      revalidatePath("/admin/products");
      revalidateStorefront();
    }
    if (res.entity === "promo_band") {
      revalidatePath("/", "layout");
      revalidatePath("/admin/offers/carousel");
    }
    if (res.entity === "product_image" && res.parentId) {
      revalidatePath(`/admin/products/${res.parentId}`);
      revalidateStorefront();
    }
  }
  revalidatePath("/admin/support/diagnose");
  redirect(`/admin/support/diagnose?tab=restore&r=${res.ok ? "ok" : res.error}`);
}

/** Any admin puts a product's fields back to an earlier version (the current one is kept as a new revision). */
export async function restoreProductRevisionAction(formData: FormData): Promise<void> {
  const s = await requireAdminSession();
  const id = String(formData.get("revisionId") || "");
  const back = String(formData.get("back") || "");
  const res = id ? await restoreProductRevision(id) : ({ ok: false, error: "NOT_FOUND" } as const);
  if (res.ok) {
    await writeAdminAudit({
      adminId: s.sub,
      action: "restore.product_revision",
      targetType: "product",
      targetId: res.productId,
      meta: { revisionId: id },
    });
    revalidatePath(`/admin/products/${res.productId}`);
    revalidatePath("/admin/products");
    revalidateStorefront();
  }
  const target = back.startsWith("/admin/") ? back : "/admin/support/diagnose?tab=restore";
  const [pathPart, hash] = target.split("#");
  redirect(`${pathPart}${pathPart!.includes("?") ? "&" : "?"}r=${res.ok ? "ok" : res.error}${hash ? `#${hash}` : ""}`);
}
