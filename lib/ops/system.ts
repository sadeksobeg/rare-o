import { readdir, stat } from "node:fs/promises";
import path from "node:path";
import { prisma } from "@/lib/db/prisma";

export type StorageSnapshot = {
  dbBytes: number | null;
  tables: { name: string; bytes: number; rows: number }[];
  uploads: { bytes: number; files: number; folders: { name: string; bytes: number; files: number }[] } | null;
};

async function walk(dir: string, budget: { left: number }): Promise<{ bytes: number; files: number }> {
  let bytes = 0;
  let files = 0;
  let entries: import("node:fs").Dirent[];
  try {
    entries = await readdir(dir, { withFileTypes: true });
  } catch {
    return { bytes, files };
  }
  for (const e of entries) {
    if (budget.left-- <= 0) break;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) {
      const sub = await walk(p, budget);
      bytes += sub.bytes;
      files += sub.files;
    } else if (e.isFile()) {
      try {
        bytes += (await stat(p)).size;
        files++;
      } catch {
        // gone while counting
      }
    }
  }
  return { bytes, files };
}

let uploadsCache: { at: number; value: StorageSnapshot["uploads"] } | null = null;

/** Uploaded media by folder (counted at most every 10 minutes; capped so it never stalls the page). */
async function uploadsSize(): Promise<StorageSnapshot["uploads"]> {
  if (uploadsCache && Date.now() - uploadsCache.at < 10 * 60 * 1000) return uploadsCache.value;
  // public media (pictures, video) and private files (trader uploads)
  const roots: [string, string][] = [
    ["", path.join(process.cwd(), "public", "uploads")],
    ["private/", path.join(process.cwd(), "storage", "uploads")],
  ];
  try {
    const budget = { left: 60000 };
    const folders: { name: string; bytes: number; files: number }[] = [];
    for (const [prefix, root] of roots) {
      let top: import("node:fs").Dirent[] = [];
      try {
        top = await readdir(root, { withFileTypes: true });
      } catch {
        continue;
      }
      for (const d of top) {
        if (!d.isDirectory()) continue;
        folders.push({ name: `${prefix}${d.name}`, ...(await walk(path.join(root, d.name), budget)) });
      }
    }
    folders.sort((a, b) => b.bytes - a.bytes);
    const value = {
      bytes: folders.reduce((t, f) => t + f.bytes, 0),
      files: folders.reduce((t, f) => t + f.files, 0),
      folders,
    };
    uploadsCache = { at: Date.now(), value };
    return value;
  } catch {
    return null;
  }
}

export async function storageSnapshot(): Promise<StorageSnapshot> {
  let dbBytes: number | null = null;
  let tables: StorageSnapshot["tables"] = [];
  try {
    const size = await prisma.$queryRaw<{ size: bigint }[]>`SELECT pg_database_size(current_database()) AS size`;
    dbBytes = Number(size[0]?.size ?? 0);
    const rows = await prisma.$queryRaw<{ name: string; bytes: bigint; rows: bigint }[]>`
      SELECT c.relname AS name, pg_total_relation_size(c.oid) AS bytes, c.reltuples::bigint AS rows
      FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
      WHERE c.relkind = 'r' AND n.nspname = 'public'
      ORDER BY pg_total_relation_size(c.oid) DESC LIMIT 6`;
    tables = rows.map((r) => ({ name: r.name, bytes: Number(r.bytes), rows: Math.max(0, Number(r.rows)) }));
  } catch {
    // the database check reports the fault
  }
  return { dbBytes, tables, uploads: await uploadsSize() };
}

export type WhatsAppState = { state: string; heartbeatAgeSec: number | null; lastConnectedAt: Date | null };

export async function whatsappState(): Promise<WhatsAppState | null> {
  try {
    const row = await prisma.whatsAppConnectionHealth.findUnique({ where: { id: "default" } });
    if (!row) return null;
    return {
      state: row.state,
      heartbeatAgeSec: row.lastHeartbeatAt ? Math.round((Date.now() - row.lastHeartbeatAt.getTime()) / 1000) : null,
      lastConnectedAt: row.lastConnectedAt,
    };
  } catch {
    return null;
  }
}

export function bytes(n: number | null | undefined, ar: boolean) {
  if (n == null) return "—";
  const u = ar ? ["بايت", "ك.ب", "م.ب", "غ.ب"] : ["B", "KB", "MB", "GB"];
  let v = n;
  let i = 0;
  while (v >= 1024 && i < u.length - 1) {
    v /= 1024;
    i++;
  }
  return `${v >= 100 || i === 0 ? Math.round(v) : v.toFixed(1)} ${u[i]}`;
}
