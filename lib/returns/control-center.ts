/**
 * Phase B Control Center — draft → publish → restore previous (pure helpers).
 * Live storefront reads published columns only; draft never leaks until publish.
 */
import { DEFAULT_RETURN_COPY, DEFAULT_RETURN_TIERS } from "@/lib/returns/policy";
import type { ReturnPolicyCopy, ReturnTierView } from "@/lib/returns/types";

export type ReturnPolicyTierPayload = {
  id?: string;
  minUsd: number;
  maxUsd: number | null;
  windowDays: number;
  sortOrder: number;
  active: boolean;
  labelAr: string;
  labelEn: string;
};

export type ReturnPolicyOpsSettings = {
  showOnPdp: boolean;
  photosEnabled: boolean;
  maxPhotos: number;
  inspectSlaDays: number;
  refundSlaDays: number;
  slaWarnPercent: number;
  alertBadgeEnabled: boolean;
  alertEmailEnabled: boolean;
};

export type ReturnPolicyPayload = ReturnPolicyOpsSettings & {
  enabled: boolean;
  copy: ReturnPolicyCopy;
  tiers: ReturnPolicyTierPayload[];
};

export const DEFAULT_OPS_SETTINGS: ReturnPolicyOpsSettings = {
  showOnPdp: true,
  photosEnabled: true,
  maxPhotos: 4,
  inspectSlaDays: 3,
  refundSlaDays: 14,
  slaWarnPercent: 80,
  alertBadgeEnabled: true,
  alertEmailEnabled: false,
};

export function defaultPolicyPayload(partial?: Partial<ReturnPolicyPayload>): ReturnPolicyPayload {
  const baseTiers = DEFAULT_RETURN_TIERS.map((t, i) => ({
    id: `rpt_seed_${i + 1}`,
    ...t,
  }));
  return {
    enabled: partial?.enabled ?? false,
    ...DEFAULT_OPS_SETTINGS,
    ...(partial ?? {}),
    copy: { ...DEFAULT_RETURN_COPY, ...(partial?.copy ?? {}) },
    tiers: partial?.tiers ?? baseTiers,
  };
}

function asRecord(v: unknown): Record<string, unknown> | null {
  return v && typeof v === "object" && !Array.isArray(v)
    ? (v as Record<string, unknown>)
    : null;
}

function asString(v: unknown, fallback = ""): string {
  return typeof v === "string" ? v : fallback;
}

function asBool(v: unknown, fallback: boolean): boolean {
  return typeof v === "boolean" ? v : fallback;
}

function asInt(v: unknown, fallback: number, min: number, max: number): number {
  const n = typeof v === "number" ? v : Number(v);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, Math.floor(n)));
}

function parseCopy(raw: unknown): ReturnPolicyCopy {
  const r = asRecord(raw) ?? {};
  const payer = asString(r.returnShippingPayer, "customer");
  return {
    ...DEFAULT_RETURN_COPY,
    introAr: asString(r.introAr, DEFAULT_RETURN_COPY.introAr),
    introEn: asString(r.introEn, DEFAULT_RETURN_COPY.introEn),
    defectCoverAr: asString(r.defectCoverAr, DEFAULT_RETURN_COPY.defectCoverAr),
    defectCoverEn: asString(r.defectCoverEn, DEFAULT_RETURN_COPY.defectCoverEn),
    changeOfMindAr: asString(r.changeOfMindAr, DEFAULT_RETURN_COPY.changeOfMindAr),
    changeOfMindEn: asString(r.changeOfMindEn, DEFAULT_RETURN_COPY.changeOfMindEn),
    remedyAr: asString(r.remedyAr, DEFAULT_RETURN_COPY.remedyAr),
    remedyEn: asString(r.remedyEn, DEFAULT_RETURN_COPY.remedyEn),
    misuseAr: asString(r.misuseAr, DEFAULT_RETURN_COPY.misuseAr),
    misuseEn: asString(r.misuseEn, DEFAULT_RETURN_COPY.misuseEn),
    expertAr: asString(r.expertAr, DEFAULT_RETURN_COPY.expertAr),
    expertEn: asString(r.expertEn, DEFAULT_RETURN_COPY.expertEn),
    forceMajeureAr: asString(r.forceMajeureAr, DEFAULT_RETURN_COPY.forceMajeureAr),
    forceMajeureEn: asString(r.forceMajeureEn, DEFAULT_RETURN_COPY.forceMajeureEn),
    conditionAr: asString(r.conditionAr, DEFAULT_RETURN_COPY.conditionAr),
    conditionEn: asString(r.conditionEn, DEFAULT_RETURN_COPY.conditionEn),
    packagingAr: asString(r.packagingAr, DEFAULT_RETURN_COPY.packagingAr),
    packagingEn: asString(r.packagingEn, DEFAULT_RETURN_COPY.packagingEn),
    accessoriesAr: asString(r.accessoriesAr, DEFAULT_RETURN_COPY.accessoriesAr),
    accessoriesEn: asString(r.accessoriesEn, DEFAULT_RETURN_COPY.accessoriesEn),
    returnShippingPayer:
      payer === "merchant" || payer === "shared" ? payer : "customer",
    returnShippingAr: asString(
      r.returnShippingAr,
      DEFAULT_RETURN_COPY.returnShippingAr
    ),
    returnShippingEn: asString(
      r.returnShippingEn,
      DEFAULT_RETURN_COPY.returnShippingEn
    ),
    responseSlaDays: asInt(r.responseSlaDays, DEFAULT_RETURN_COPY.responseSlaDays, 1, 30),
    responseSlaAr: asString(r.responseSlaAr, DEFAULT_RETURN_COPY.responseSlaAr),
    responseSlaEn: asString(r.responseSlaEn, DEFAULT_RETURN_COPY.responseSlaEn),
    noteAr: asString(r.noteAr, DEFAULT_RETURN_COPY.noteAr),
    noteEn: asString(r.noteEn, DEFAULT_RETURN_COPY.noteEn),
  };
}

function parseTiers(raw: unknown): ReturnPolicyTierPayload[] {
  if (!Array.isArray(raw) || raw.length === 0) {
    return DEFAULT_RETURN_TIERS.map((t, i) => ({
      id: `rpt_seed_${i + 1}`,
      ...t,
    }));
  }
  return raw.slice(0, 20).map((item, i) => {
    const r = asRecord(item) ?? {};
    const maxRaw = r.maxUsd;
    return {
      id: asString(r.id) || undefined,
      minUsd: asInt(r.minUsd, 0, 0, 1_000_000),
      maxUsd:
        maxRaw === null || maxRaw === undefined || maxRaw === ""
          ? null
          : asInt(maxRaw, 0, 0, 1_000_000),
      windowDays: asInt(r.windowDays, 0, 0, 365),
      sortOrder: asInt(r.sortOrder, (i + 1) * 10, 0, 10_000),
      active: asBool(r.active, true),
      labelAr: asString(r.labelAr),
      labelEn: asString(r.labelEn),
    };
  });
}

/** Parse unknown JSON into a safe payload (never throws). */
export function parsePolicyPayload(raw: unknown): ReturnPolicyPayload | null {
  const r = asRecord(raw);
  if (!r) return null;
  return {
    enabled: asBool(r.enabled, false),
    showOnPdp: asBool(r.showOnPdp, DEFAULT_OPS_SETTINGS.showOnPdp),
    photosEnabled: asBool(r.photosEnabled, DEFAULT_OPS_SETTINGS.photosEnabled),
    maxPhotos: asInt(r.maxPhotos, DEFAULT_OPS_SETTINGS.maxPhotos, 0, 12),
    inspectSlaDays: asInt(
      r.inspectSlaDays,
      DEFAULT_OPS_SETTINGS.inspectSlaDays,
      1,
      30
    ),
    refundSlaDays: asInt(
      r.refundSlaDays,
      DEFAULT_OPS_SETTINGS.refundSlaDays,
      1,
      60
    ),
    slaWarnPercent: asInt(
      r.slaWarnPercent,
      DEFAULT_OPS_SETTINGS.slaWarnPercent,
      1,
      99
    ),
    alertBadgeEnabled: asBool(
      r.alertBadgeEnabled,
      DEFAULT_OPS_SETTINGS.alertBadgeEnabled
    ),
    alertEmailEnabled: asBool(
      r.alertEmailEnabled,
      DEFAULT_OPS_SETTINGS.alertEmailEnabled
    ),
    copy: parseCopy(r.copy ?? r),
    tiers: parseTiers(r.tiers),
  };
}

export function payloadFromLive(input: {
  enabled: boolean;
  ops: Partial<ReturnPolicyOpsSettings>;
  copy: ReturnPolicyCopy;
  tiers: ReturnTierView[];
}): ReturnPolicyPayload {
  return {
    enabled: input.enabled,
    ...DEFAULT_OPS_SETTINGS,
    ...input.ops,
    copy: { ...input.copy },
    tiers: input.tiers.map((t) => ({
      id: t.id,
      minUsd: t.minUsd,
      maxUsd: t.maxUsd,
      windowDays: t.windowDays,
      sortOrder: t.sortOrder,
      active: t.active,
      labelAr: t.labelAr,
      labelEn: t.labelEn,
    })),
  };
}

export type PublishTransition = {
  nextLive: ReturnPolicyPayload;
  nextPrevious: ReturnPolicyPayload;
  nextDraft: ReturnPolicyPayload;
};

/**
 * Publish draft → live. Current live becomes previous.
 * Requires a draft; buyer-visible content only changes here.
 */
export function planPublish(input: {
  live: ReturnPolicyPayload;
  draft: ReturnPolicyPayload | null;
}): PublishTransition | { error: "NO_DRAFT" } {
  if (!input.draft) return { error: "NO_DRAFT" };
  return {
    nextLive: input.draft,
    nextPrevious: input.live,
    nextDraft: input.draft,
  };
}

/**
 * Restore previous published snapshot into live.
 * Current live is parked as draft so it is not lost.
 */
export function planRestorePrevious(input: {
  live: ReturnPolicyPayload;
  previous: ReturnPolicyPayload | null;
}): PublishTransition | { error: "NO_PREVIOUS" } {
  if (!input.previous) return { error: "NO_PREVIOUS" };
  return {
    nextLive: input.previous,
    nextPrevious: input.previous,
    nextDraft: input.live,
  };
}

/** Stable JSON for equality / dirty checks (sorted keys via stringify order of build). */
export function payloadFingerprint(p: ReturnPolicyPayload): string {
  return JSON.stringify({
    enabled: p.enabled,
    showOnPdp: p.showOnPdp,
    photosEnabled: p.photosEnabled,
    maxPhotos: p.maxPhotos,
    inspectSlaDays: p.inspectSlaDays,
    refundSlaDays: p.refundSlaDays,
    slaWarnPercent: p.slaWarnPercent,
    alertBadgeEnabled: p.alertBadgeEnabled,
    alertEmailEnabled: p.alertEmailEnabled,
    copy: p.copy,
    tiers: p.tiers.map((t) => ({
      minUsd: t.minUsd,
      maxUsd: t.maxUsd,
      windowDays: t.windowDays,
      sortOrder: t.sortOrder,
      active: t.active,
      labelAr: t.labelAr,
      labelEn: t.labelEn,
    })),
  });
}

export function draftDiffersFromLive(
  draft: ReturnPolicyPayload | null,
  live: ReturnPolicyPayload
): boolean {
  if (!draft) return false;
  return payloadFingerprint(draft) !== payloadFingerprint(live);
}
