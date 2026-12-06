import { prisma } from "@/lib/db/prisma";
import {
  DEFAULT_OPS_SETTINGS,
  parsePolicyPayload,
  payloadFromLive,
  type ReturnPolicyOpsSettings,
  type ReturnPolicyPayload,
} from "@/lib/returns/control-center";
import { DEFAULT_RETURN_COPY, DEFAULT_RETURN_TIERS } from "@/lib/returns/policy";
import { RETURN_REPLY_TEMPLATES } from "@/lib/returns/templates";
import type { ReturnPolicyCopy, ReturnTierView } from "@/lib/returns/types";

function tierView(row: {
  id: string;
  minUsd: { toString(): string } | number;
  maxUsd: { toString(): string } | number | null;
  windowDays: number;
  sortOrder: number;
  active: boolean;
  labelAr: string;
  labelEn: string;
}): ReturnTierView {
  return {
    id: row.id,
    minUsd: Number(row.minUsd),
    maxUsd: row.maxUsd == null ? null : Number(row.maxUsd),
    windowDays: row.windowDays,
    sortOrder: row.sortOrder,
    active: row.active,
    labelAr: row.labelAr,
    labelEn: row.labelEn,
  };
}

export function copyFromConfig(config: Record<string, unknown>): ReturnPolicyCopy {
  const payer = String(config.returnShippingPayer || "customer");
  return {
    ...DEFAULT_RETURN_COPY,
    introAr: String(config.introAr ?? DEFAULT_RETURN_COPY.introAr),
    introEn: String(config.introEn ?? DEFAULT_RETURN_COPY.introEn),
    defectCoverAr: String(config.defectCoverAr ?? DEFAULT_RETURN_COPY.defectCoverAr),
    defectCoverEn: String(config.defectCoverEn ?? DEFAULT_RETURN_COPY.defectCoverEn),
    changeOfMindAr: String(config.changeOfMindAr ?? DEFAULT_RETURN_COPY.changeOfMindAr),
    changeOfMindEn: String(config.changeOfMindEn ?? DEFAULT_RETURN_COPY.changeOfMindEn),
    remedyAr: String(config.remedyAr ?? DEFAULT_RETURN_COPY.remedyAr),
    remedyEn: String(config.remedyEn ?? DEFAULT_RETURN_COPY.remedyEn),
    misuseAr: String(config.misuseAr ?? DEFAULT_RETURN_COPY.misuseAr),
    misuseEn: String(config.misuseEn ?? DEFAULT_RETURN_COPY.misuseEn),
    expertAr: String(config.expertAr ?? DEFAULT_RETURN_COPY.expertAr),
    expertEn: String(config.expertEn ?? DEFAULT_RETURN_COPY.expertEn),
    forceMajeureAr: String(config.forceMajeureAr ?? DEFAULT_RETURN_COPY.forceMajeureAr),
    forceMajeureEn: String(config.forceMajeureEn ?? DEFAULT_RETURN_COPY.forceMajeureEn),
    conditionAr: String(config.conditionAr ?? DEFAULT_RETURN_COPY.conditionAr),
    conditionEn: String(config.conditionEn ?? DEFAULT_RETURN_COPY.conditionEn),
    packagingAr: String(config.packagingAr ?? DEFAULT_RETURN_COPY.packagingAr),
    packagingEn: String(config.packagingEn ?? DEFAULT_RETURN_COPY.packagingEn),
    accessoriesAr: String(config.accessoriesAr ?? DEFAULT_RETURN_COPY.accessoriesAr),
    accessoriesEn: String(config.accessoriesEn ?? DEFAULT_RETURN_COPY.accessoriesEn),
    returnShippingPayer:
      payer === "merchant" || payer === "shared" ? payer : "customer",
    returnShippingAr: String(
      config.returnShippingAr ?? DEFAULT_RETURN_COPY.returnShippingAr
    ),
    returnShippingEn: String(
      config.returnShippingEn ?? DEFAULT_RETURN_COPY.returnShippingEn
    ),
    responseSlaDays: Number(config.responseSlaDays) || DEFAULT_RETURN_COPY.responseSlaDays,
    responseSlaAr: String(config.responseSlaAr ?? DEFAULT_RETURN_COPY.responseSlaAr),
    responseSlaEn: String(config.responseSlaEn ?? DEFAULT_RETURN_COPY.responseSlaEn),
    noteAr: String(config.noteAr ?? DEFAULT_RETURN_COPY.noteAr),
    noteEn: String(config.noteEn ?? DEFAULT_RETURN_COPY.noteEn),
  };
}

function opsFromConfig(config: Record<string, unknown>): ReturnPolicyOpsSettings {
  return {
    showOnPdp:
      typeof config.showOnPdp === "boolean"
        ? config.showOnPdp
        : DEFAULT_OPS_SETTINGS.showOnPdp,
    photosEnabled:
      typeof config.photosEnabled === "boolean"
        ? config.photosEnabled
        : DEFAULT_OPS_SETTINGS.photosEnabled,
    maxPhotos: Number(config.maxPhotos) || DEFAULT_OPS_SETTINGS.maxPhotos,
    inspectSlaDays:
      Number(config.inspectSlaDays) || DEFAULT_OPS_SETTINGS.inspectSlaDays,
    refundSlaDays:
      Number(config.refundSlaDays) || DEFAULT_OPS_SETTINGS.refundSlaDays,
    slaWarnPercent:
      Number(config.slaWarnPercent) || DEFAULT_OPS_SETTINGS.slaWarnPercent,
    alertBadgeEnabled:
      typeof config.alertBadgeEnabled === "boolean"
        ? config.alertBadgeEnabled
        : DEFAULT_OPS_SETTINGS.alertBadgeEnabled,
    alertEmailEnabled:
      typeof config.alertEmailEnabled === "boolean"
        ? config.alertEmailEnabled
        : DEFAULT_OPS_SETTINGS.alertEmailEnabled,
  };
}

/** Safe empty bundle — PDP must hide panel, never crash. */
export function emptyReturnPolicyBundle(): {
  enabled: boolean;
  copy: ReturnPolicyCopy;
  tiers: ReturnTierView[];
  ops: ReturnPolicyOpsSettings;
} {
  return {
    enabled: false,
    copy: { ...DEFAULT_RETURN_COPY },
    tiers: DEFAULT_RETURN_TIERS.map((t, i) => ({
      ...t,
      id: `rpt_fallback_${i + 1}`,
    })),
    ops: { ...DEFAULT_OPS_SETTINGS },
  };
}

export type ReturnPolicyAdminBundle = {
  /** Published (buyer-visible) */
  live: ReturnPolicyPayload;
  draft: ReturnPolicyPayload | null;
  previous: ReturnPolicyPayload | null;
  draftUpdatedAt: string | null;
  publishedAt: string | null;
  hasUnpublishedDraft: boolean;
};

/**
 * Ensure singleton + default tiers exist; return published config + tiers.
 * On any DB/schema error → disabled empty bundle (hide panel).
 */
export async function loadReturnPolicyBundle(): Promise<{
  enabled: boolean;
  copy: ReturnPolicyCopy;
  tiers: ReturnTierView[];
  ops: ReturnPolicyOpsSettings;
}> {
  try {
    let config = await prisma.returnPolicyConfig.findUnique({
      where: { id: "default" },
    });
    if (!config) {
      config = await prisma.returnPolicyConfig.create({
        data: {
          id: "default",
          enabled: false,
          ...DEFAULT_RETURN_COPY,
        },
      });
    }

    let tiers = await prisma.returnPolicyTier.findMany({
      orderBy: { sortOrder: "asc" },
    });
    if (tiers.length === 0) {
      await prisma.returnPolicyTier.createMany({
        data: DEFAULT_RETURN_TIERS.map((t, i) => ({
          id: `rpt_seed_${i + 1}`,
          minUsd: t.minUsd,
          maxUsd: t.maxUsd,
          windowDays: t.windowDays,
          sortOrder: t.sortOrder,
          active: t.active,
          labelAr: t.labelAr,
          labelEn: t.labelEn,
        })),
      });
      tiers = await prisma.returnPolicyTier.findMany({
        orderBy: { sortOrder: "asc" },
      });
    }

    const cfg = config as unknown as Record<string, unknown>;
    return {
      enabled: config.enabled,
      copy: copyFromConfig(cfg),
      tiers: tiers.map(tierView),
      ops: opsFromConfig(cfg),
    };
  } catch {
    return emptyReturnPolicyBundle();
  }
}

/** Admin Control Center: live + draft + previous (never used by storefront). */
export async function loadReturnPolicyAdminBundle(): Promise<ReturnPolicyAdminBundle> {
  const published = await loadReturnPolicyBundle();
  const live = payloadFromLive({
    enabled: published.enabled,
    ops: published.ops,
    copy: published.copy,
    tiers: published.tiers,
  });

  try {
    const config = await prisma.returnPolicyConfig.findUnique({
      where: { id: "default" },
    });
    const draft = parsePolicyPayload(config?.draftPayload ?? null);
    const previous = parsePolicyPayload(config?.previousPayload ?? null);
    const { draftDiffersFromLive } = await import("@/lib/returns/control-center");
    return {
      live,
      draft,
      previous,
      draftUpdatedAt: config?.draftUpdatedAt?.toISOString() ?? null,
      publishedAt: config?.publishedAt?.toISOString() ?? null,
      hasUnpublishedDraft: draftDiffersFromLive(draft, live),
    };
  } catch {
    return {
      live,
      draft: null,
      previous: null,
      draftUpdatedAt: null,
      publishedAt: null,
      hasUnpublishedDraft: false,
    };
  }
}

/** Idempotent seed of built-in reply templates into DB. */
export async function ensureReturnReplyTemplates(): Promise<void> {
  try {
    for (const [i, t] of RETURN_REPLY_TEMPLATES.entries()) {
      const key = t.key || t.id;
      await prisma.returnReplyTemplate.upsert({
        where: { key },
        create: {
          id: key,
          key,
          labelAr: t.labelAr,
          labelEn: t.labelEn,
          bodyAr: t.bodyAr,
          bodyEn: t.bodyEn,
          sortOrder: t.sortOrder ?? (i + 1) * 10,
          active: t.active !== false,
          system: true,
        },
        update: {
          // Keep owner edits — only ensure row exists.
        },
      });
    }
  } catch {
    // Schema may not be migrated yet — callers fall back to code defaults.
  }
}

export async function listReturnReplyTemplates(opts?: {
  activeOnly?: boolean;
}): Promise<
  {
    id: string;
    key: string;
    labelAr: string;
    labelEn: string;
    bodyAr: string;
    bodyEn: string;
    sortOrder: number;
    active: boolean;
    system: boolean;
  }[]
> {
  try {
    await ensureReturnReplyTemplates();
    const rows = await prisma.returnReplyTemplate.findMany({
      where: opts?.activeOnly ? { active: true } : undefined,
      orderBy: { sortOrder: "asc" },
    });
    if (rows.length) return rows;
  } catch {
    /* fall through */
  }
  return RETURN_REPLY_TEMPLATES.map((t, i) => ({
    id: t.id,
    key: t.key || t.id,
    labelAr: t.labelAr,
    labelEn: t.labelEn,
    bodyAr: t.bodyAr,
    bodyEn: t.bodyEn,
    sortOrder: t.sortOrder ?? (i + 1) * 10,
    active: t.active !== false,
    system: true,
  }));
}
