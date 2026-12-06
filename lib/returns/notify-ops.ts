/**
 * Optional ops notify on new return requests.
 * Disabled unless RETURNS_OPS_EMAIL_TO (and a mail transport) or RETURNS_OPS_WEBHOOK_URL is set.
 * Payload never includes customer name, phone, email, or photos.
 */

type OpsNotifyMeta = {
  reference: string;
  claimKind: string;
  status: string;
};

function siteBase(): string {
  return (
    process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") ||
    process.env.SITE_URL?.replace(/\/$/, "") ||
    "https://rareoud.com"
  );
}

async function postWebhook(meta: OpsNotifyMeta): Promise<void> {
  const url = process.env.RETURNS_OPS_WEBHOOK_URL?.trim();
  if (!url) return;
  await fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      event: "return_request.created",
      reference: meta.reference,
      claimKind: meta.claimKind,
      status: meta.status,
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
  const subject = `[RARE OUD] New return ${meta.reference}`;
  const text = [
    `A new aftercare request is waiting.`,
    `Reference: ${meta.reference}`,
    `Kind: ${meta.claimKind}`,
    `Status: ${meta.status}`,
    `Open: ${siteBase()}/admin/returns`,
    ``,
    `This message intentionally omits customer contact details.`,
  ].join("\n");

  await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      authorization: `Bearer ${key}`,
      "content-type": "application/json",
    },
    body: JSON.stringify({ from, to: to.split(",").map((s) => s.trim()).filter(Boolean), subject, text }),
  });
}

/** Fire-and-forget; never throws into the customer path. */
export function notifyOpsNewReturnRequest(meta: OpsNotifyMeta): void {
  void (async () => {
    try {
      await Promise.allSettled([postWebhook(meta), sendResendEmail(meta)]);
    } catch {
      /* ignore */
    }
  })();
}
