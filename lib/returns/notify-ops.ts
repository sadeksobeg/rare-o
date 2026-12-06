/**
 * Optional ops notify for returns events.
 * Disabled unless:
 *   - env transport is configured (RETURNS_OPS_EMAIL_TO + RESEND_API_KEY and/or RETURNS_OPS_WEBHOOK_URL), AND
 *   - policy alertEmailEnabled is true OR RETURNS_OPS_EMAIL_FORCE=1
 * Payload never includes customer name, phone, email, or photos.
 */

import { prisma } from "@/lib/db/prisma";

export type OpsNotifyEvent =
  | "return_request.created"
  | "return_request.refund_recorded"
  | "return_request.customer_reply"
  | "return_request.sla_overdue";

export type OpsNotifyMeta = {
  event?: OpsNotifyEvent;
  reference: string;
  claimKind?: string;
  status?: string;
  /** Amount in USD — no customer identifiers. */
  amountUsd?: number;
};

function siteBase(): string {
  return (
    process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") ||
    process.env.SITE_URL?.replace(/\/$/, "") ||
    "https://rareoud.com"
  );
}

/** Env transport present (still may be gated by policy flag). */
export function returnsOpsTransportConfigured(): boolean {
  const webhook = Boolean(process.env.RETURNS_OPS_WEBHOOK_URL?.trim());
  const email =
    Boolean(process.env.RETURNS_OPS_EMAIL_TO?.trim()) &&
    Boolean(process.env.RESEND_API_KEY?.trim());
  return webhook || email;
}

export function returnsOpsForceEnabled(
  envValue = process.env.RETURNS_OPS_EMAIL_FORCE
): boolean {
  const v = (envValue || "").trim().toLowerCase();
  return v === "1" || v === "true" || v === "yes";
}

/** Soft large-refund threshold for owner email (USD). */
export function largeRefundThresholdUsd(
  envValue = process.env.RETURNS_LARGE_REFUND_USD
): number {
  const raw = (envValue ?? "").trim();
  if (!raw) return 1000;
  const n = Number(raw);
  if (Number.isFinite(n) && n >= 0) return n;
  return 1000;
}

export async function isReturnsOpsEmailAllowed(): Promise<boolean> {
  if (!returnsOpsTransportConfigured()) return false;
  if (returnsOpsForceEnabled()) return true;
  try {
    const config = await prisma.returnPolicyConfig.findUnique({
      where: { id: "default" },
      select: { alertEmailEnabled: true },
    });
    return Boolean(config?.alertEmailEnabled);
  } catch {
    return false;
  }
}

/** Pure: strip any accidental PII keys from a payload object. */
export function scrubOpsPayload(
  meta: OpsNotifyMeta
): Record<string, string | number | undefined> {
  return {
    event: meta.event || "return_request.created",
    reference: String(meta.reference || "").slice(0, 64),
    claimKind: meta.claimKind ? String(meta.claimKind).slice(0, 40) : undefined,
    status: meta.status ? String(meta.status).slice(0, 40) : undefined,
    amountUsd:
      meta.amountUsd != null && Number.isFinite(meta.amountUsd)
        ? Math.round(meta.amountUsd * 100) / 100
        : undefined,
  };
}

async function postWebhook(meta: OpsNotifyMeta): Promise<void> {
  const url = process.env.RETURNS_OPS_WEBHOOK_URL?.trim();
  if (!url) return;
  const scrubbed = scrubOpsPayload(meta);
  await fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      ...scrubbed,
      adminPath: "/admin/returns",
      at: new Date().toISOString(),
    }),
  });
}

/** Resend HTTP API — used only when RETURNS_OPS_EMAIL_TO + RESEND_API_KEY are set. */
async function sendResendEmail(meta: OpsNotifyMeta): Promise<void> {
  const to = process.env.RETURNS_OPS_EMAIL_TO?.trim();
  const key = process.env.RESEND_API_KEY?.trim();
  if (!to || !key) return;
  const from =
    process.env.RETURNS_OPS_EMAIL_FROM?.trim() ||
    process.env.SECURITY_EMAIL?.trim() ||
    "returns@rareoud.com";
  const scrubbed = scrubOpsPayload(meta);
  const event = scrubbed.event || "return_request.created";
  const subject = `[RARE OUD] ${event} ${scrubbed.reference}`;
  const text = [
    `Returns ops notification (${event}).`,
    `Reference: ${scrubbed.reference}`,
    scrubbed.claimKind ? `Kind: ${scrubbed.claimKind}` : null,
    scrubbed.status ? `Status: ${scrubbed.status}` : null,
    scrubbed.amountUsd != null ? `Amount USD: ${scrubbed.amountUsd}` : null,
    `Open: ${siteBase()}/admin/returns`,
    ``,
    `This message intentionally omits customer contact details.`,
  ]
    .filter(Boolean)
    .join("\n");

  await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      authorization: `Bearer ${key}`,
      "content-type": "application/json",
    },
    body: JSON.stringify({
      from,
      to: to.split(",").map((s) => s.trim()).filter(Boolean),
      subject,
      text,
    }),
  });
}

async function dispatchOpsNotify(meta: OpsNotifyMeta): Promise<void> {
  const allowed = await isReturnsOpsEmailAllowed();
  if (!allowed) return;
  await Promise.allSettled([postWebhook(meta), sendResendEmail(meta)]);
}

/** Fire-and-forget; never throws into the customer path. */
export function notifyOpsNewReturnRequest(meta: OpsNotifyMeta): void {
  void (async () => {
    try {
      await dispatchOpsNotify({
        ...meta,
        event: meta.event || "return_request.created",
      });
    } catch {
      /* ignore */
    }
  })();
}

export function notifyOpsReturnEvent(meta: OpsNotifyMeta): void {
  notifyOpsNewReturnRequest(meta);
}
