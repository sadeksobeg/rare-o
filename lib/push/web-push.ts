import { createPrivateKey, sign } from "node:crypto";
import { prisma } from "@/lib/db/prisma";

/**
 * Web Push for the team channel, without a third-party library.
 *
 * The push is sent with an EMPTY body: it only wakes the device's service
 * worker, which then asks our own server (with the signed-in cookie) what is
 * new. So no message text ever passes through Google, Apple, Mozilla or
 * Microsoft, and there is no payload encryption to get wrong. Only the VAPID
 * signature (RFC 8292, ES256) is needed, which node:crypto does natively.
 *
 * Keys come from the environment (`npm run push:keys` prints a fresh pair):
 *   WEB_PUSH_PUBLIC_KEY   — base64url, 65-byte uncompressed P-256 point
 *   WEB_PUSH_PRIVATE_KEY  — base64url, 32-byte private scalar
 *   WEB_PUSH_SUBJECT      — mailto: or https: contact for the push services
 * With any of them missing the feature is simply off.
 */

/** Push services of the four browser vendors. Anything else is refused (no SSRF). */
const PUSH_HOSTS = [
  /^fcm\.googleapis\.com$/,
  /^android\.googleapis\.com$/,
  /^updates\.push\.services\.mozilla\.com$/,
  /^[a-z0-9-]+\.push\.services\.mozilla\.com$/,
  /^[a-z0-9-]+\.notify\.windows\.com$/,
  /^web\.push\.apple\.com$/,
  /^[a-z0-9-]+\.push\.apple\.com$/,
];

export function isAllowedPushEndpoint(raw: string): boolean {
  if (raw.length > 1000) return false;
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return false;
  }
  if (url.protocol !== "https:" || url.username || url.password || (url.port && url.port !== "443")) return false;
  return PUSH_HOSTS.some((re) => re.test(url.hostname.toLowerCase()));
}

type Vapid = { publicKey: string; privateKey: string; subject: string };

function b64urlToBuf(s: string): Buffer {
  return Buffer.from(s.replace(/-/g, "+").replace(/_/g, "/"), "base64");
}
function bufToB64url(b: Buffer): string {
  return b.toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function vapidConfig(): Vapid | null {
  const publicKey = process.env.WEB_PUSH_PUBLIC_KEY?.trim();
  const privateKey = process.env.WEB_PUSH_PRIVATE_KEY?.trim();
  const subject = process.env.WEB_PUSH_SUBJECT?.trim();
  if (!publicKey || !privateKey || !subject) return null;
  if (!/^(mailto:|https:\/\/)/.test(subject)) return null;
  const pub = b64urlToBuf(publicKey);
  if (pub.length !== 65 || pub[0] !== 4 || b64urlToBuf(privateKey).length !== 32) return null;
  return { publicKey, privateKey, subject };
}

/** The key the browser needs to subscribe, or null when push is not configured. */
export function pushPublicKey(): string | null {
  return vapidConfig()?.publicKey ?? null;
}

/** `Authorization: vapid t=…, k=…` for one push service origin (RFC 8292). */
export function vapidAuthorization(endpoint: string, v: Vapid, nowSec = Math.floor(Date.now() / 1000)): string {
  const pub = b64urlToBuf(v.publicKey);
  const key = createPrivateKey({
    key: {
      kty: "EC",
      crv: "P-256",
      d: v.privateKey,
      x: bufToB64url(pub.subarray(1, 33)),
      y: bufToB64url(pub.subarray(33, 65)),
    },
    format: "jwk",
  });
  const header = bufToB64url(Buffer.from(JSON.stringify({ typ: "JWT", alg: "ES256" })));
  const claims = bufToB64url(
    Buffer.from(JSON.stringify({ aud: new URL(endpoint).origin, exp: nowSec + 12 * 3600, sub: v.subject }))
  );
  const input = `${header}.${claims}`;
  const sig = sign("sha256", Buffer.from(input), { key, dsaEncoding: "ieee-p1363" });
  return `vapid t=${input}.${bufToB64url(sig)}, k=${v.publicKey}`;
}

export type PushResult = { status: number } | { error: string };

/** One empty push. `topic` lets the service keep only the newest per device. */
export async function postEmptyPush(
  endpoint: string,
  v: Vapid,
  opts: { urgency: "normal" | "high"; topic: string; ttlSec?: number }
): Promise<PushResult> {
  try {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: {
        Authorization: vapidAuthorization(endpoint, v),
        TTL: String(opts.ttlSec ?? 6 * 3600),
        Urgency: opts.urgency,
        Topic: opts.topic,
        "Content-Length": "0",
      },
      redirect: "error",
      signal: AbortSignal.timeout(8000),
    });
    return { status: res.status };
  } catch (e) {
    return { error: e instanceof Error ? e.name : "ERROR" };
  }
}

/**
 * Wake every device of these admins. Never throws and never blocks the
 * caller for long: a dead subscription (404/410) is removed, others count
 * failures and are dropped after 10 in a row.
 */
export async function pushToAdmins(adminIds: string[], urgency: "normal" | "high"): Promise<number> {
  const v = vapidConfig();
  if (!v || adminIds.length === 0) return 0;
  const subs = await prisma.adminPushSubscription.findMany({
    where: { adminId: { in: adminIds } },
    select: { id: true, endpoint: true },
  });
  let sent = 0;
  await Promise.all(
    subs.map(async (s) => {
      if (!isAllowedPushEndpoint(s.endpoint)) {
        await prisma.adminPushSubscription.delete({ where: { id: s.id } }).catch(() => undefined);
        return;
      }
      const r = await postEmptyPush(s.endpoint, v, { urgency, topic: "team-channel" });
      if ("status" in r && r.status >= 200 && r.status < 300) {
        sent++;
        await prisma.adminPushSubscription
          .update({ where: { id: s.id }, data: { lastOkAt: new Date(), failCount: 0 } })
          .catch(() => undefined);
      } else if ("status" in r && (r.status === 404 || r.status === 410)) {
        await prisma.adminPushSubscription.delete({ where: { id: s.id } }).catch(() => undefined);
      } else {
        const row = await prisma.adminPushSubscription
          .update({ where: { id: s.id }, data: { failCount: { increment: 1 } }, select: { failCount: true } })
          .catch(() => null);
        if (row && row.failCount >= 10) {
          await prisma.adminPushSubscription.delete({ where: { id: s.id } }).catch(() => undefined);
        }
      }
    })
  );
  return sent;
}
