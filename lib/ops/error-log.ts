import { createHash } from "crypto";
import { prisma } from "@/lib/db/prisma";

export type AppErrorInput = {
  source: "server" | "client";
  message: string;
  digest?: string;
  path?: string;
  detail?: string;
  userAgent?: string;
};

/** Never store what looks like a secret: tokens, keys, passwords, cookies, e-mails, long digits. */
export function scrub(text: string): string {
  return text
    .replace(/(authorization|cookie|password|passwd|secret|token|api[_-]?key|session)(["'\s:=]+)[^\s"',;]+/gi, "$1$2[hidden]")
    .replace(/eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{5,}/g, "[jwt]")
    .replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, "[email]")
    .replace(/\b\d{9,}\b/g, "[number]")
    .replace(/postgres(ql)?:\/\/[^\s]+/gi, "[database-url]");
}

/** Same problem on the same page shape → one row: ids, numbers and hashes are folded. */
function fingerprint(e: AppErrorInput) {
  const norm = (s: string) =>
    s
      .toLowerCase()
      .replace(/[a-z0-9]{20,}/g, "#")
      .replace(/\d+/g, "#")
      .slice(0, 300);
  const pathShape = (e.path ?? "").split("?")[0]!.replace(/\/c[a-z0-9]{20,}/g, "/:id").replace(/\/\d+/g, "/:n");
  return createHash("sha1").update(`${e.source}|${norm(e.message)}|${pathShape}`).digest("hex");
}

/** Records one occurrence (grouped). Never throws: logging must not break the page that failed. */
export async function recordAppError(e: AppErrorInput): Promise<void> {
  try {
    const message = scrub(e.message || "Unknown error").slice(0, 500);
    const data = {
      source: e.source,
      message,
      digest: (e.digest ?? "").slice(0, 80),
      path: scrub(e.path ?? "").slice(0, 300),
      detail: scrub(e.detail ?? "").slice(0, 4000),
      userAgent: (e.userAgent ?? "").slice(0, 300),
    };
    const fp = fingerprint({ ...e, message });
    const now = new Date();
    await prisma.appErrorLog.upsert({
      where: { fingerprint: fp },
      create: { fingerprint: fp, ...data, firstAt: now, lastAt: now },
      // seen again: count it, refresh the latest context, and reopen it if it was marked fixed
      update: { count: { increment: 1 }, lastAt: now, resolvedAt: null, digest: data.digest, detail: data.detail, userAgent: data.userAgent },
    });
  } catch {
    // swallow: the error log is best-effort
  }
}

export async function listAppErrors(opts: { open: boolean; take?: number; q?: string }) {
  const q = opts.q?.trim();
  return prisma.appErrorLog.findMany({
    where: {
      ...(opts.open ? { resolvedAt: null } : { resolvedAt: { not: null } }),
      ...(q
        ? {
            OR: [
              { message: { contains: q, mode: "insensitive" } },
              { path: { contains: q, mode: "insensitive" } },
              { detail: { contains: q, mode: "insensitive" } },
            ],
          }
        : {}),
    },
    orderBy: { lastAt: "desc" },
    take: opts.take ?? 50,
  });
}
