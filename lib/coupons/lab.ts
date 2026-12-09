/**
 * The coupons lab is hidden: every page answers 404 unless the visitor is a
 * support admin (our company) or carries a signed preview cookie that support
 * issued. Nothing here is linked from the shop, the admin menu or the sitemap.
 */
import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { getAdminSession, type AdminSession } from "@/lib/auth/admin-session";
import { prisma } from "@/lib/db/prisma";
import { getAdminRole } from "@/lib/staff/roles";

export const LAB_COOKIE = "ro_lab";
/** Signed phone key of the visitor who opened a chest on this device. */
export const WALLET_COOKIE = "ro_lab_wallet";
const LAB_DAYS = 7;

function secret(): string {
  const s = process.env.AUTH_SECRET ?? "";
  if (s.length < 16) throw new Error("AUTH_SECRET missing");
  return `coupons-lab:${s}`;
}

function sign(body: string): string {
  return createHmac("sha256", secret()).update(body).digest("base64url");
}

/** A preview pass: who issued it and until when. */
export function signLabToken(adminId: string, days = LAB_DAYS): string {
  const body = Buffer.from(JSON.stringify({ a: adminId, e: Date.now() + days * 86_400_000 })).toString("base64url");
  return `${body}.${sign(body)}`;
}

export function verifyLabToken(token: string | undefined | null): { adminId: string; expiresAt: number } | null {
  if (!token) return null;
  const [body, mac] = token.split(".");
  if (!body || !mac) return null;
  const expected = sign(body);
  const a = Buffer.from(mac);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const p = JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as { a?: string; e?: number };
    if (!p.a || !p.e || p.e < Date.now()) return null;
    return { adminId: p.a, expiresAt: p.e };
  } catch {
    return null;
  }
}

/** A short signed value: the phone a visitor opened a chest with, or a wallet link. */
export function signValue(kind: string, value: string, days: number): string {
  const body = Buffer.from(JSON.stringify({ k: kind, v: value, e: Date.now() + days * 86_400_000 })).toString("base64url");
  return `${body}.${sign(body)}`;
}

export function verifyValue(kind: string, token: string | undefined | null): string | null {
  if (!token) return null;
  const [body, mac] = token.split(".");
  if (!body || !mac) return null;
  const a = Buffer.from(mac);
  const b = Buffer.from(sign(body));
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const p = JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as { k?: string; v?: string; e?: number };
    if (p.k !== kind || !p.v || !p.e || p.e < Date.now()) return null;
    return p.v;
  } catch {
    return null;
  }
}

async function supportSession(): Promise<AdminSession | null> {
  const session = await getAdminSession();
  if (!session) return null;
  return (await getAdminRole(session.sub)) === "support" ? session : null;
}

/** True for support admins and for preview-link holders whose issuer is still support. */
export async function hasLabAccess(): Promise<boolean> {
  if (await supportSession()) return true;
  const jar = await cookies();
  const pass = verifyLabToken(jar.get(LAB_COOKIE)?.value);
  if (!pass) return false;
  return (await getAdminRole(pass.adminId)) === "support";
}

/** Storefront lab pages: 404 for everyone else. */
export async function requireLabAccess(): Promise<void> {
  if (!(await hasLabAccess())) notFound();
}

/** Admin lab pages: support only, 404 for owner/admin so the pages stay invisible. */
export async function requireLabSupportPage(): Promise<AdminSession> {
  const s = await supportSession();
  if (!s) notFound();
  return s;
}

/** Admin lab actions: support only. */
export async function requireLabSupportAction(): Promise<AdminSession> {
  const s = await supportSession();
  if (!s) throw new Error("FORBIDDEN_LAB");
  return s;
}

export async function isCouponsLaunched(): Promise<boolean> {
  const row = await prisma.couponSettings.findUnique({ where: { id: "house" }, select: { launched: true } });
  return row?.launched === true;
}
