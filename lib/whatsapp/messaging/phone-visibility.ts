import { getAdminSession } from "@/lib/auth/admin-session";
import { getAdminRole } from "@/lib/staff/roles";

/**
 * Who sees a contact's full WhatsApp number in the inbox: the store's own
 * people (owner, admin). Support — the developer company — keeps the masked
 * form and reveals one number at a time (audited).
 */
export async function viewerSeesFullPhones(): Promise<boolean> {
  try {
    const s = await getAdminSession();
    if (!s) return false;
    return (await getAdminRole(s.sub)) !== "support";
  } catch {
    return false;
  }
}

/** "+963 912 345 678" style: country part, then groups of three. */
export function formatFullPhone(digits: string): string {
  const d = digits.replace(/\D/g, "");
  if (d.length < 8) return `+${d}`;
  const cc = d.length > 11 ? d.slice(0, 3) : d.slice(0, d.length - 9);
  const rest = d.slice(cc.length);
  return `+${cc} ${rest.replace(/(\d{3})(?=\d)/g, "$1 ")}`.trim();
}

type WithPhone = { participantE164: string | null; phoneFull?: string | null; displayLabel: string; name: string | null };

/** Puts the full number where the masked one was (for those who may see it); otherwise drops it. */
export function applyPhoneVisibility<T extends WithPhone>(row: T, full: boolean): T {
  if (!full || !row.phoneFull) return { ...row, phoneFull: null };
  const pretty = formatFullPhone(row.phoneFull);
  return {
    ...row,
    participantE164: pretty,
    displayLabel: row.name ? `${row.name} · ${pretty}` : pretty,
  };
}

/**
 * The pairing code and QR link a phone to the store's WhatsApp: anyone who
 * sees them while the owner is pairing could link their own device instead.
 * Support (masked view) never receives them, nor the number being paired.
 */
export function stripPairingSecrets<
  T extends { pairingCode: string | null; qrDataUrl: string | null; pairingPhone: string | null },
>(health: T, full: boolean): T {
  return full ? health : { ...health, pairingCode: null, qrDataUrl: null, pairingPhone: null };
}
