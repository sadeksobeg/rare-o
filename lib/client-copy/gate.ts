import { timingSafeEqual } from "node:crypto";

/**
 * Unlisted client copy-review link secret.
 * Set CLIENT_COPY_REVIEW_TOKEN (≥32 url-safe chars). Empty/invalid → route 404.
 */
export function clientCopyReviewToken(): string | null {
  const key = process.env.CLIENT_COPY_REVIEW_TOKEN?.trim() ?? "";
  if (key.length < 32 || !/^[A-Za-z0-9_-]+$/.test(key)) return null;
  return key;
}

export function clientCopyReviewTokenMatches(given: string): boolean {
  const key = clientCopyReviewToken();
  if (!key) return false;
  const a = Buffer.from(given);
  const b = Buffer.from(key);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

export function clientCopyReviewPath(): string | null {
  const key = clientCopyReviewToken();
  return key ? `/r/copy/${key}` : null;
}
