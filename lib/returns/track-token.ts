import { randomBytes } from "node:crypto";

import { prisma } from "@/lib/db/prisma";

/** ≥128-bit unguessable public track token (same class as shipping/order tokens). */
export function newReturnTrackToken(): string {
  return randomBytes(18).toString("base64url");
}

export function isPlausibleReturnTrackToken(token: string): boolean {
  return /^[A-Za-z0-9_-]{20,64}$/.test(token.trim());
}

/**
 * Ensure a ReturnRequest has a publicToken. Generates once; concurrent callers
 * may race — unique constraint wins; loser re-reads.
 */
export async function ensureTrackToken(
  returnRequestId: string
): Promise<{ ok: true; token: string } | { ok: false; error: "NOT_FOUND" }> {
  const existing = await prisma.returnRequest.findUnique({
    where: { id: returnRequestId },
    select: { id: true, publicToken: true },
  });
  if (!existing) return { ok: false, error: "NOT_FOUND" };
  if (existing.publicToken) {
    return { ok: true, token: existing.publicToken };
  }

  const token = newReturnTrackToken();
  try {
    await prisma.returnRequest.update({
      where: { id: returnRequestId },
      data: { publicToken: token },
    });
    return { ok: true, token };
  } catch {
    const again = await prisma.returnRequest.findUnique({
      where: { id: returnRequestId },
      select: { publicToken: true },
    });
    if (again?.publicToken) return { ok: true, token: again.publicToken };
    return { ok: false, error: "NOT_FOUND" };
  }
}
