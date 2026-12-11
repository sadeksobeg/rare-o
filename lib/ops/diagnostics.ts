/**
 * Read-only checks behind /admin/support/diagnose. Nothing here changes data;
 * the fixes live in app/support-diagnose-actions.ts, one record at a time.
 */
import { readdir, stat, readFile } from "node:fs/promises";
import path from "node:path";
import { prisma } from "@/lib/db/prisma";
import { uiVisibleRetailRequestWhere } from "@/lib/admin/ui-hidden";

const DAY = 86_400_000;
/** Stock reservations began with this migration; older orders never reserved anything. */
export const STOCK_TRACKING_SINCE = new Date("2026-11-15T12:00:00.000Z");

const RETAIL_OPEN_EXCLUDED = ["draft", "completed", "cancelled"];
const WHOLESALE_OPEN = ["submitted", "under_review", "quote_provided", "confirmed"];
const DEAL_OPEN = ["proposed", "negotiating", "accepted", "awaiting_payment"];

export type StuckRow = { kind: "retail" | "wholesale" | "deal"; id: string; reference: string; status: string; updatedAt: Date; href: string; who: string };

/** Open orders nobody has touched for a while, oldest first. */
export async function stuckOrders(now = new Date()): Promise<StuckRow[]> {
  const [retail, wholesale, deals] = await Promise.all([
    prisma.retailRequest.findMany({
      where: {
        AND: [uiVisibleRetailRequestWhere(), { status: { notIn: RETAIL_OPEN_EXCLUDED } }, { updatedAt: { lt: new Date(now.getTime() - 3 * DAY) } }],
      },
      select: { id: true, reference: true, status: true, updatedAt: true, customerName: true },
      orderBy: { updatedAt: "asc" },
      take: 40,
    }),
    prisma.wholesaleRequest.findMany({
      where: { status: { in: WHOLESALE_OPEN }, updatedAt: { lt: new Date(now.getTime() - 3 * DAY) } },
      select: { id: true, reference: true, status: true, updatedAt: true, trader: { select: { displayName: true } } },
      orderBy: { updatedAt: "asc" },
      take: 40,
    }),
    prisma.dealProposal.findMany({
      where: { status: { in: DEAL_OPEN }, updatedAt: { lt: new Date(now.getTime() - 7 * DAY) } },
      select: { id: true, reference: true, status: true, updatedAt: true, title: true },
      orderBy: { updatedAt: "asc" },
      take: 40,
    }),
  ]);
  return [
    ...retail.map((r) => ({ kind: "retail" as const, id: r.id, reference: r.reference, status: r.status, updatedAt: r.updatedAt, href: `/admin/requests/${r.id}`, who: r.customerName })),
    ...wholesale.map((r) => ({ kind: "wholesale" as const, id: r.id, reference: r.reference, status: r.status, updatedAt: r.updatedAt, href: `/admin/wholesale/${r.id}`, who: r.trader?.displayName ?? "" })),
    ...deals.map((r) => ({ kind: "deal" as const, id: r.id, reference: r.reference, status: r.status, updatedAt: r.updatedAt, href: `/admin/deals/${r.id}`, who: r.title })),
  ].sort((a, b) => a.updatedAt.getTime() - b.updatedAt.getTime());
}

/** Orders past their hold hour whose pieces have not gone back yet (the sweep has not run). */
export async function expiredHolds(now = new Date()) {
  const [retail, wholesale] = await Promise.all([
    prisma.retailRequest.count({
      where: { stockHoldUntil: { lt: now }, stockReleasedAt: null, paymentConfirmedAt: null, status: { notIn: ["completed", "cancelled"] } },
    }),
    prisma.wholesaleRequest.count({
      where: { stockHoldUntil: { lt: now }, stockReleasedAt: null, paymentConfirmedAt: null, status: { in: ["submitted", "under_review", "quote_provided"] } },
    }),
  ]);
  return { retail, wholesale };
}

export type LeakRow = { kind: "retail" | "wholesale"; id: string; reference: string; createdAt: Date; units: { productId: string; name: string; quantity: number }[] };

/**
 * Cancelled orders (made after stock tracking began) whose reserved pieces
 * were never given back. Each one needs a person to confirm before fixing.
 */
export async function unreleasedCancelled(): Promise<LeakRow[]> {
  const [retail, wholesale] = await Promise.all([
    prisma.retailRequest.findMany({
      where: { status: "cancelled", stockReleasedAt: null, createdAt: { gte: STOCK_TRACKING_SINCE }, lines: { some: { productId: { not: null } } } },
      select: { id: true, reference: true, createdAt: true, lines: { select: { productId: true, quantity: true, product: { select: { nameAr: true, stockQuantity: true } } } } },
      orderBy: { createdAt: "desc" },
      take: 40,
    }),
    prisma.wholesaleRequest.findMany({
      where: { status: "cancelled", stockReleasedAt: null, createdAt: { gte: STOCK_TRACKING_SINCE }, lines: { some: { productId: { not: null }, stockPool: { not: "none" } } } },
      select: { id: true, reference: true, createdAt: true, lines: { select: { productId: true, quantity: true, product: { select: { nameAr: true, stockQuantity: true } } } } },
      orderBy: { createdAt: "desc" },
      take: 40,
    }),
  ]);
  const units = (lines: { productId: string | null; quantity: number; product: { nameAr: string; stockQuantity: number | null } | null }[]) =>
    lines
      .filter((l) => l.productId && l.product && l.product.stockQuantity != null)
      .map((l) => ({ productId: l.productId!, name: l.product!.nameAr, quantity: l.quantity }));
  return [
    ...retail.map((r) => ({ kind: "retail" as const, id: r.id, reference: r.reference, createdAt: r.createdAt, units: units(r.lines) })),
    ...wholesale.map((r) => ({ kind: "wholesale" as const, id: r.id, reference: r.reference, createdAt: r.createdAt, units: units(r.lines) })),
  ].filter((r) => r.units.length > 0);
}

export type ProductStockView = {
  id: string;
  nameAr: string;
  slug: string;
  retail: number | null;
  offer: number;
  held: number;
  reservedRetail: number;
  reservedOffer: number;
  openOrders: { kind: "retail" | "wholesale"; id: string; reference: string; status: string; quantity: number }[];
  movements: { id: string; pool: string; delta: number; reason: string; refType: string; refId: string; adminId: string | null; after: number | null; createdAt: Date }[];
};

/** One product's piles, what open orders hold of it, and its last movements. */
export async function productStock(query: string): Promise<ProductStockView | null> {
  const q = query.trim();
  if (!q) return null;
  const product = await prisma.product.findFirst({
    where: { OR: [{ id: q }, { slug: q }, { modelNumber: q }, { nameAr: { contains: q } }, { nameEn: { contains: q, mode: "insensitive" } }] },
    select: { id: true, nameAr: true, slug: true, stockQuantity: true, stockOffer: true, stockHeld: true },
  });
  if (!product) return null;
  const [rLines, wLines, movements] = await Promise.all([
    prisma.retailRequestLine.findMany({
      where: { productId: product.id, request: { status: { notIn: RETAIL_OPEN_EXCLUDED }, stockReleasedAt: null, createdAt: { gte: STOCK_TRACKING_SINCE } } },
      select: { quantity: true, request: { select: { id: true, reference: true, status: true } } },
      take: 100,
    }),
    prisma.wholesaleRequestLine.findMany({
      where: { productId: product.id, stockPool: { not: "none" }, request: { status: { in: WHOLESALE_OPEN }, stockReleasedAt: null } },
      select: { quantity: true, stockPool: true, request: { select: { id: true, reference: true, status: true } } },
      take: 100,
    }),
    prisma.stockMovement.findMany({ where: { productId: product.id }, orderBy: { createdAt: "desc" }, take: 60 }),
  ]);
  return {
    id: product.id,
    nameAr: product.nameAr,
    slug: product.slug,
    retail: product.stockQuantity,
    offer: product.stockOffer,
    held: product.stockHeld,
    reservedRetail: rLines.reduce((t, l) => t + l.quantity, 0) + wLines.filter((l) => l.stockPool === "retail").reduce((t, l) => t + l.quantity, 0),
    reservedOffer: wLines.filter((l) => l.stockPool === "offer").reduce((t, l) => t + l.quantity, 0),
    openOrders: [
      ...rLines.map((l) => ({ kind: "retail" as const, id: l.request.id, reference: l.request.reference, status: l.request.status, quantity: l.quantity })),
      ...wLines.map((l) => ({ kind: "wholesale" as const, id: l.request.id, reference: l.request.reference, status: l.request.status, quantity: l.quantity })),
    ],
    movements,
  };
}

/** Values that should never happen. */
export async function stockAnomalies() {
  return prisma.product.findMany({
    where: { OR: [{ stockQuantity: { lt: 0 } }, { stockOffer: { lt: 0 } }, { stockHeld: { lt: 0 } }] },
    select: { id: true, nameAr: true, stockQuantity: true, stockOffer: true, stockHeld: true },
    take: 40,
  });
}

// ---------- media ----------

export type MediaReport = {
  checked: number;
  missing: { imageId: string; productId: string; productName: string; field: string; path: string }[];
  heavy: { path: string; bytes: number }[];
  orphans: { path: string; bytes: number }[];
  orphanBytes: number;
};

let mediaCache: { at: number; value: MediaReport } | null = null;

async function exists(file: string): Promise<boolean> {
  try {
    await stat(file);
    return true;
  } catch {
    return false;
  }
}

/** Product media rows whose file is gone, files above 2 MB, and files no row uses (cached 10 min). */
export async function mediaReport(force = false): Promise<MediaReport> {
  if (!force && mediaCache && Date.now() - mediaCache.at < 10 * 60_000) return mediaCache.value;
  const publicDir = path.join(process.cwd(), "public");
  const rows = await prisma.productImage.findMany({
    select: { id: true, productId: true, path: true, stagePath: true, blurPath: true, product: { select: { nameAr: true } } },
  });
  // Pictures in the restore bin keep their files: they are not orphans.
  const { binnedImagePaths } = await import("@/lib/ops/recycle");
  const referenced = new Set<string>(await binnedImagePaths().catch(() => new Set<string>()));
  const missing: MediaReport["missing"] = [];
  for (const r of rows) {
    for (const [field, p] of [["path", r.path], ["stagePath", r.stagePath], ["blurPath", r.blurPath]] as const) {
      if (!p || !p.startsWith("/") || p.startsWith("//")) continue;
      const clean = p.split("?")[0]!;
      referenced.add(clean);
      if (!(await exists(path.join(publicDir, clean)))) {
        missing.push({ imageId: r.id, productId: r.productId, productName: r.product.nameAr, field, path: clean });
      }
    }
  }
  const heavy: MediaReport["heavy"] = [];
  const orphans: MediaReport["orphans"] = [];
  let orphanBytes = 0;
  const root = path.join(publicDir, "uploads");
  let budget = 20_000;
  async function walk(dir: string) {
    let entries: import("node:fs").Dirent[] = [];
    try {
      entries = await readdir(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const e of entries) {
      if (budget-- <= 0) return;
      const full = path.join(dir, e.name);
      if (e.isDirectory()) await walk(full);
      else if (e.isFile()) {
        const rel = "/" + path.relative(publicDir, full).split(path.sep).join("/");
        const size = (await stat(full).catch(() => null))?.size ?? 0;
        // Only product folders are matched against image rows; other uploads belong to other features.
        const productFolder = /^\/uploads\/c[a-z0-9]{20,}\//.test(rel);
        if (productFolder && !referenced.has(rel)) {
          orphans.push({ path: rel, bytes: size });
          orphanBytes += size;
        }
        if (size > 2 * 1024 * 1024 && referenced.has(rel)) heavy.push({ path: rel, bytes: size });
      }
    }
  }
  await walk(root);
  heavy.sort((a, b) => b.bytes - a.bytes);
  orphans.sort((a, b) => b.bytes - a.bytes);
  const value = { checked: rows.length, missing, heavy: heavy.slice(0, 30), orphans: orphans.slice(0, 50), orphanBytes };
  mediaCache = { at: Date.now(), value };
  return value;
}

// ---------- backups ----------

export type BackupEntry = { name: string; at: Date; dbBytes: number | null; hasUploads: boolean };
export type BackupStatus = {
  visible: boolean;
  entries: BackupEntry[];
  /** Written by deploy/backup-loop.sh after each run. */
  lastRun: { at: string; ok: boolean; dbBytes?: number; message?: string } | null;
  offsiteConfigured: boolean;
};

export async function backupStatus(): Promise<BackupStatus> {
  const dir = path.join(process.cwd(), "backups");
  let names: string[] = [];
  try {
    names = (await readdir(dir)).filter((n) => n.startsWith("daily-"));
  } catch {
    return { visible: false, entries: [], lastRun: null, offsiteConfigured: Boolean(process.env.BACKUP_OFFSITE_REMOTE?.trim()) };
  }
  const entries: BackupEntry[] = [];
  for (const name of names) {
    const full = path.join(dir, name);
    const s = await stat(full).catch(() => null);
    if (!s) continue;
    const db = await stat(path.join(full, "db.dump")).catch(() => null);
    entries.push({ name, at: s.mtime, dbBytes: db?.size ?? null, hasUploads: await exists(path.join(full, "uploads")) });
  }
  entries.sort((a, b) => b.at.getTime() - a.at.getTime());
  let lastRun: BackupStatus["lastRun"] = null;
  try {
    lastRun = JSON.parse(await readFile(path.join(dir, "status.json"), "utf8"));
  } catch {
    lastRun = null;
  }
  return { visible: true, entries: entries.slice(0, 30), lastRun, offsiteConfigured: Boolean(process.env.BACKUP_OFFSITE_REMOTE?.trim()) };
}
