import { readdirSync, statSync, statfsSync } from "node:fs";
import path from "node:path";
import { prisma } from "@/lib/db/prisma";

export type HealthSnapshot = {
  dbOk: boolean;
  dbLatencyMs: number | null;
  migration: { name: string; at: Date | null } | null;
  uptimeSec: number;
  node: string;
  rssMb: number;
  disk: { freeGb: number; totalGb: number; usedPct: number } | null;
  latestBackup: { name: string; at: Date } | null;
  whatsapp: { connectOnStart: boolean; outbound: boolean };
  /** Names only — values are never read out or rendered. */
  env: { name: string; set: boolean; optional: boolean }[];
};

const ENV_NAMES: { name: string; optional: boolean }[] = [
  { name: "DATABASE_URL", optional: false },
  { name: "AUTH_SECRET", optional: false },
  { name: "ADMIN_LOGIN_KEY", optional: false },
  { name: "NEXT_PUBLIC_SITE_URL", optional: false },
  { name: "WHATSAPP_BUSINESS_E164", optional: false },
  { name: "GOOGLE_SITE_VERIFICATION", optional: true },
  { name: "BING_SITE_VERIFICATION", optional: true },
  { name: "BACKUP_OFFSITE_REMOTE", optional: true },
];

function latestBackup(): HealthSnapshot["latestBackup"] {
  try {
    const dir = path.join(process.cwd(), "backups");
    let best: { name: string; at: Date } | null = null;
    for (const name of readdirSync(dir)) {
      if (!name.startsWith("daily-")) continue;
      const at = statSync(path.join(dir, name)).mtime;
      if (!best || at > best.at) best = { name, at };
    }
    return best;
  } catch {
    return null;
  }
}

function disk(): HealthSnapshot["disk"] {
  try {
    const s = statfsSync(process.cwd());
    const total = s.blocks * s.bsize;
    const free = s.bavail * s.bsize;
    const gb = (n: number) => Math.round((n / 1024 ** 3) * 10) / 10;
    return { freeGb: gb(free), totalGb: gb(total), usedPct: Math.round(((total - free) / total) * 100) };
  } catch {
    return null;
  }
}

export async function healthSnapshot(): Promise<HealthSnapshot> {
  let dbOk = false;
  let dbLatencyMs: number | null = null;
  let migration: HealthSnapshot["migration"] = null;
  try {
    const t0 = performance.now();
    await prisma.$queryRaw`SELECT 1`;
    dbLatencyMs = Math.round(performance.now() - t0);
    dbOk = true;
    const rows = await prisma.$queryRaw<{ migration_name: string; finished_at: Date | null }[]>`
      SELECT migration_name, finished_at FROM "_prisma_migrations"
      ORDER BY finished_at DESC NULLS LAST LIMIT 1`;
    if (rows[0]) migration = { name: rows[0].migration_name, at: rows[0].finished_at };
  } catch {
    dbOk = false;
  }
  return {
    dbOk,
    dbLatencyMs,
    migration,
    uptimeSec: Math.round(process.uptime()),
    node: process.version,
    rssMb: Math.round(process.memoryUsage().rss / 1024 ** 2),
    disk: disk(),
    latestBackup: latestBackup(),
    whatsapp: {
      connectOnStart: process.env.WHATSAPP_CONNECT_ON_START === "true",
      outbound: process.env.WHATSAPP_OUTBOUND_ENABLED === "true",
    },
    env: ENV_NAMES.map((e) => ({ ...e, set: Boolean(process.env[e.name]?.trim()) })),
  };
}
