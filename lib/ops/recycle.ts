/**
 * Undo for admin mistakes:
 *  - Product revisions: a copy of the editable fields before every change.
 *  - Restore bin: the full row of a deleted category, promo slide or product
 *    picture. Deleted pictures keep their file on disk, so they come back whole.
 * Everything here is best effort on the write side (an edit never fails
 * because its revision could not be saved) and strict on restore.
 */
import { Prisma } from "@prisma/client";
import { stat } from "node:fs/promises";
import path from "node:path";
import { prisma } from "@/lib/db/prisma";

export const BIN_ENTITIES = ["category", "promo_band", "product_image"] as const;
export type BinEntity = (typeof BIN_ENTITIES)[number];

/** Never restored from a revision: stock moves only through the ledger, ids and dates are the row's own. */
const PRODUCT_SKIP = new Set(["id", "createdAt", "updatedAt", "stockQuantity", "stockOffer", "stockHeld", "wholesaleFromOffer"]);
/** Shown in the revision list as "what changed". */
export const PRODUCT_DIFF_FIELDS = [
  "nameAr",
  "nameEn",
  "slug",
  "status",
  "availability",
  "retailPrice",
  "compareAtPrice",
  "currency",
  "categoryId",
  "descriptionAr",
  "descriptionEn",
  "modelNameAr",
  "modelNameEn",
  "modelNumber",
  "badgeNew",
  "badgeFeatured",
  "badgeSale",
  "wholesaleEligible",
  "lowStockThreshold",
  "returnsExcluded",
] as const;

function toJson(row: Record<string, unknown>): Prisma.InputJsonValue {
  return JSON.parse(
    JSON.stringify(row, (_k, v) => (v instanceof Prisma.Decimal ? v.toString() : typeof v === "bigint" ? v.toString() : v))
  ) as Prisma.InputJsonValue;
}

async function actorId(): Promise<string | null> {
  try {
    const { getAdminSessionChrome } = await import("@/lib/auth/admin-session");
    return (await getAdminSessionChrome())?.sub ?? null;
  } catch {
    return null;
  }
}

// ---------------- product revisions ----------------

/** Saves the product as it is now, before a change. Never throws. */
export async function snapshotProduct(productId: string, reason: "edit" | "status" | "restore"): Promise<void> {
  try {
    const row = await prisma.product.findUnique({ where: { id: productId } });
    if (!row) return;
    await prisma.productRevision.create({
      data: { productId, reason, snapshot: toJson(row as unknown as Record<string, unknown>), adminId: await actorId() },
    });
  } catch (e) {
    console.error("product_revision_failed", e);
  }
}

export type RevisionRow = {
  id: string;
  reason: string;
  adminId: string | null;
  createdAt: Date;
  /** Fields where this saved copy differs from the next version (or from now). */
  changed: { field: string; before: string; after: string }[];
};

function show(v: unknown): string {
  if (v === null || v === undefined) return "—";
  if (typeof v === "string") return v.length > 80 ? `${v.slice(0, 80)}…` : v || "—";
  return String(v);
}

/** Latest revisions of a product, each with what changed after it. */
export async function listProductRevisions(productId: string, take = 30): Promise<RevisionRow[]> {
  const [rows, current] = await Promise.all([
    prisma.productRevision.findMany({ where: { productId }, orderBy: { createdAt: "desc" }, take }),
    prisma.product.findUnique({ where: { id: productId } }),
  ]);
  const now = current ? (toJson(current as unknown as Record<string, unknown>) as Record<string, unknown>) : {};
  return rows.map((r, i) => {
    const snap = r.snapshot as Record<string, unknown>;
    const next = i === 0 ? now : (rows[i - 1]!.snapshot as Record<string, unknown>);
    const changed = PRODUCT_DIFF_FIELDS.filter((f) => show(snap[f]) !== show(next[f])).map((f) => ({
      field: f,
      before: show(snap[f]),
      after: show(next[f]),
    }));
    return { id: r.id, reason: r.reason, adminId: r.adminId, createdAt: r.createdAt, changed };
  });
}

export type RestoreError = "NOT_FOUND" | "ALREADY" | "SLUG_TAKEN" | "PARENT_MISSING" | "FILE_MISSING" | "CATEGORY_MISSING";

/** Puts a product's fields back as they were in a revision (the current state is saved first, so this can be undone too). */
export async function restoreProductRevision(revisionId: string): Promise<{ ok: true; productId: string } | { ok: false; error: RestoreError }> {
  const rev = await prisma.productRevision.findUnique({ where: { id: revisionId } });
  if (!rev) return { ok: false, error: "NOT_FOUND" };
  const product = await prisma.product.findUnique({ where: { id: rev.productId }, select: { id: true } });
  if (!product) return { ok: false, error: "PARENT_MISSING" };
  const snap = rev.snapshot as Record<string, unknown>;
  if (typeof snap.slug === "string") {
    const clash = await prisma.product.findFirst({ where: { slug: snap.slug, id: { not: rev.productId } }, select: { id: true } });
    if (clash) return { ok: false, error: "SLUG_TAKEN" };
  }
  if (typeof snap.categoryId === "string") {
    const cat = await prisma.category.findUnique({ where: { id: snap.categoryId }, select: { id: true } });
    if (!cat) return { ok: false, error: "CATEGORY_MISSING" };
  }
  const data: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(snap)) {
    if (PRODUCT_SKIP.has(k)) continue;
    data[k] = k === "oudSpecs" && v === null ? Prisma.JsonNull : v;
  }
  await snapshotProduct(rev.productId, "restore");
  await prisma.product.update({ where: { id: rev.productId }, data: data as Prisma.ProductUncheckedUpdateInput });
  return { ok: true, productId: rev.productId };
}

// ---------------- restore bin ----------------

/** Keeps a full copy of a row that is about to be deleted. Never throws. */
export async function binRecord(entity: BinEntity, entityId: string, label: string, row: object): Promise<void> {
  try {
    await prisma.deletedRecord.create({
      data: { entity, entityId, label: label.slice(0, 200), snapshot: toJson(row as Record<string, unknown>), deletedById: await actorId() },
    });
  } catch (e) {
    console.error("restore_bin_failed", e);
  }
}

/** Paths of pictures in the bin (kept on disk; not orphans). */
export async function binnedImagePaths(): Promise<Set<string>> {
  const rows = await prisma.deletedRecord.findMany({ where: { entity: "product_image", restoredAt: null }, select: { snapshot: true } });
  const out = new Set<string>();
  for (const r of rows) {
    const s = r.snapshot as Record<string, unknown>;
    for (const k of ["path", "stagePath", "blurPath"]) if (typeof s[k] === "string") out.add(s[k] as string);
  }
  return out;
}

async function fileExists(publicPath: string): Promise<boolean> {
  if (!publicPath.startsWith("/uploads/")) return true; // seed / static asset
  try {
    await stat(path.join(process.cwd(), "public", publicPath.replace(/^\//, "")));
    return true;
  } catch {
    return false;
  }
}

export async function restoreDeletedRecord(
  id: string,
  adminId: string
): Promise<{ ok: true; entity: BinEntity; entityId: string; parentId?: string } | { ok: false; error: RestoreError }> {
  const rec = await prisma.deletedRecord.findUnique({ where: { id } });
  if (!rec) return { ok: false, error: "NOT_FOUND" };
  if (rec.restoredAt) return { ok: false, error: "ALREADY" };
  const s = rec.snapshot as Record<string, unknown>;
  const { createdAt: _c, updatedAt: _u, ...rest } = s;
  void _c;
  void _u;

  if (rec.entity === "category") {
    if (await prisma.category.findFirst({ where: { OR: [{ id: rec.entityId }, { slug: String(s.slug) }] }, select: { id: true } })) {
      return { ok: false, error: "SLUG_TAKEN" };
    }
    await prisma.category.create({ data: rest as Prisma.CategoryUncheckedCreateInput });
  } else if (rec.entity === "promo_band") {
    if (await prisma.promoBand.findFirst({ where: { OR: [{ id: rec.entityId }, { slug: String(s.slug) }] }, select: { id: true } })) {
      return { ok: false, error: "SLUG_TAKEN" };
    }
    // A restored slide comes back as a draft: it is checked before it shows again.
    await prisma.promoBand.create({ data: { ...(rest as Prisma.PromoBandUncheckedCreateInput), status: "draft" } });
  } else if (rec.entity === "product_image") {
    const productId = String(s.productId);
    if (!(await prisma.product.findUnique({ where: { id: productId }, select: { id: true } }))) return { ok: false, error: "PARENT_MISSING" };
    if (!(await fileExists(String(s.path)))) return { ok: false, error: "FILE_MISSING" };
    if (await prisma.productImage.findUnique({ where: { id: rec.entityId }, select: { id: true } })) return { ok: false, error: "ALREADY" };
    await prisma.productImage.create({ data: rest as Prisma.ProductImageUncheckedCreateInput });
  } else {
    return { ok: false, error: "NOT_FOUND" };
  }
  await prisma.deletedRecord.update({ where: { id }, data: { restoredAt: new Date(), restoredById: adminId } });
  return {
    ok: true,
    entity: rec.entity as BinEntity,
    entityId: rec.entityId,
    parentId: rec.entity === "product_image" ? String(s.productId) : undefined,
  };
}
