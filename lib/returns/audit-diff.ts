/**
 * Phase D — before/after audit helpers for returns admin actions.
 * Never put customer name / phone / email / photos into audit meta.
 */

export type AuditDiffValue = string | number | boolean | null;

export type AuditFieldChange = {
  field: string;
  from: AuditDiffValue;
  to: AuditDiffValue;
};

const PII_KEYS = new Set([
  "customerName",
  "customerPhone",
  "customerEmail",
  "phone",
  "email",
  "name",
  "photoPaths",
  "photos",
]);

/** Drop known PII keys and truncate deep trees for audit meta. */
export function sanitizeAuditValue(value: unknown, depth = 0): unknown {
  if (depth > 4) return "[truncated]";
  if (value == null) return value;
  if (
    typeof value === "string" ||
    typeof value === "number" ||
    typeof value === "boolean"
  ) {
    return value;
  }
  if (Array.isArray(value)) {
    return value.slice(0, 40).map((v) => sanitizeAuditValue(v, depth + 1));
  }
  if (typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (PII_KEYS.has(k)) continue;
      out[k] = sanitizeAuditValue(v, depth + 1);
    }
    return out;
  }
  return String(value);
}

export function auditDiff(
  before: Record<string, unknown> | null | undefined,
  after: Record<string, unknown> | null | undefined
): AuditFieldChange[] {
  const a = (sanitizeAuditValue(before ?? {}) || {}) as Record<string, unknown>;
  const b = (sanitizeAuditValue(after ?? {}) || {}) as Record<string, unknown>;
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
  const changes: AuditFieldChange[] = [];
  for (const field of [...keys].sort()) {
    const fromRaw = a[field] ?? null;
    const toRaw = b[field] ?? null;
    if (JSON.stringify(fromRaw) === JSON.stringify(toRaw)) continue;
    changes.push({
      field,
      from: toAuditScalar(fromRaw),
      to: toAuditScalar(toRaw),
    });
  }
  return changes;
}

function toAuditScalar(v: unknown): AuditDiffValue {
  if (v == null) return null;
  if (typeof v === "string" || typeof v === "number" || typeof v === "boolean") {
    return v;
  }
  return JSON.stringify(v);
}

/** Compact meta blob for AdminAuditLog.metaJson. */
export function auditBeforeAfterMeta(input: {
  before?: Record<string, unknown> | null;
  after?: Record<string, unknown> | null;
  extra?: Record<string, unknown>;
}): Record<string, unknown> {
  const before = input.before
    ? (sanitizeAuditValue(input.before) as Record<string, unknown>)
    : null;
  const after = input.after
    ? (sanitizeAuditValue(input.after) as Record<string, unknown>)
    : null;
  const changes = auditDiff(before, after);
  return {
    before,
    after,
    changes,
    ...(input.extra ? (sanitizeAuditValue(input.extra) as Record<string, unknown>) : {}),
  };
}

/** Policy snapshot safe for audit (fingerprints + key ops flags, not full bilingual essays). */
export function policyAuditSnapshot(input: {
  enabled: boolean;
  showOnPdp?: boolean;
  photosEnabled?: boolean;
  maxPhotos?: number;
  responseSlaDays?: number;
  inspectSlaDays?: number;
  refundSlaDays?: number;
  slaWarnPercent?: number;
  alertBadgeEnabled?: boolean;
  alertEmailEnabled?: boolean;
  returnShippingPayer?: string;
  tierCount?: number;
  fingerprint?: string;
}): Record<string, unknown> {
  return {
    enabled: Boolean(input.enabled),
    showOnPdp: input.showOnPdp ?? null,
    photosEnabled: input.photosEnabled ?? null,
    maxPhotos: input.maxPhotos ?? null,
    responseSlaDays: input.responseSlaDays ?? null,
    inspectSlaDays: input.inspectSlaDays ?? null,
    refundSlaDays: input.refundSlaDays ?? null,
    slaWarnPercent: input.slaWarnPercent ?? null,
    alertBadgeEnabled: input.alertBadgeEnabled ?? null,
    alertEmailEnabled: input.alertEmailEnabled ?? null,
    returnShippingPayer: input.returnShippingPayer ?? null,
    tierCount: input.tierCount ?? null,
    fingerprint: input.fingerprint ?? null,
  };
}
