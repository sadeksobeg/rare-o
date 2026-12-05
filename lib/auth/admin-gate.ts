import { timingSafeEqual } from "node:crypto";

/** Runtime secret. Never fall back to /admin/login — that path stays a 404. */
export function adminLoginKey(): string | null {
  const key = process.env.ADMIN_LOGIN_KEY?.trim() ?? "";
  if (key.length < 32 || !/^[A-Za-z0-9_-]+$/.test(key)) return null;
  return key;
}

export function adminLoginKeyMatches(given: string): boolean {
  const key = adminLoginKey();
  if (!key) return false;
  const a = Buffer.from(given);
  const b = Buffer.from(key);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

/** Path only the operator should know. Query is optional (notice, returnTo). */
export function adminLoginPath(query?: Record<string, string | undefined>): string {
  const key = adminLoginKey();
  const base = key ? `/e/${key}` : "/e/unavailable";
  if (!query) return base;
  const params = new URLSearchParams();
  for (const [name, value] of Object.entries(query)) {
    if (value) params.set(name, value);
  }
  const qs = params.toString();
  return qs ? `${base}?${qs}` : base;
}
