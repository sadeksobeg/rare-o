import { PrismaClient } from "@prisma/client";
import { noteQuery } from "../ops/slow-queries";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

function datasourceUrl() {
  const raw = process.env.DATABASE_URL ?? "";
  if (!raw || /connect_timeout=/i.test(raw)) return raw;
  const sep = raw.includes("?") ? "&" : "?";
  return `${raw}${sep}connect_timeout=5&pool_timeout=8`;
}

function createClient(): PrismaClient {
  const client = new PrismaClient({
    datasourceUrl: datasourceUrl() || undefined,
    log: [
      ...((process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"]) as ("error" | "warn")[]).map((level) => ({
        emit: "stdout" as const,
        level,
      })),
      // Timing only: slow SQL shapes go to the support Performance tab (values are never kept).
      { emit: "event" as const, level: "query" as const },
    ],
  });
  // Only on the server. If a browser bundle ever pulls this file in by mistake,
  // the client there is Prisma's stub: touching `$on` throws and takes the page down.
  if (typeof window === "undefined") {
    (client as unknown as { $on: (e: "query", cb: (ev: { duration: number; query: string; target: string }) => void) => void }).$on(
      "query",
      (ev) => noteQuery(ev.duration, ev.query, ev.target)
    );
  }
  return client;
}

export const prisma = globalForPrisma.prisma ?? createClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
