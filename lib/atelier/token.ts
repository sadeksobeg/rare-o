import { randomBytes } from "node:crypto";

export function newAtelierToken(): string {
  return randomBytes(18).toString("base64url");
}

const TOKEN_RE = /^[A-Za-z0-9_-]{16,64}$/;

export function isPlausibleAtelierToken(t: string): boolean {
  return TOKEN_RE.test(t);
}

export function atelierPageUrl(token: string): string {
  const base = (
    process.env.NEXT_PUBLIC_SITE_URL ||
    process.env.SITE_URL ||
    "https://rareoud.com"
  ).replace(/\/+$/, "");
  return `${base}/atelier/${token}`;
}
