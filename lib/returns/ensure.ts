import { prisma } from "@/lib/db/prisma";
import { DEFAULT_RETURN_COPY, DEFAULT_RETURN_TIERS } from "@/lib/returns/policy";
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

function copyFromConfig(config: Record<string, unknown>): ReturnPolicyCopy {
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

/** Safe empty bundle — PDP must hide panel, never crash. */
export function emptyReturnPolicyBundle(): {
  enabled: boolean;
  copy: ReturnPolicyCopy;
  tiers: ReturnTierView[];
} {
  return {
    enabled: false,
    copy: { ...DEFAULT_RETURN_COPY },
    tiers: DEFAULT_RETURN_TIERS.map((t, i) => ({
      ...t,
      id: `rpt_fallback_${i + 1}`,
    })),
  };
}

/**
 * Ensure singleton + default tiers exist; return config + tiers.
 * On any DB/schema error → disabled empty bundle (hide panel).
 */
export async function loadReturnPolicyBundle(): Promise<{
  enabled: boolean;
  copy: ReturnPolicyCopy;
  tiers: ReturnTierView[];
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

    return {
      enabled: config.enabled,
      copy: copyFromConfig(config as unknown as Record<string, unknown>),
      tiers: tiers.map(tierView),
    };
  } catch {
    return emptyReturnPolicyBundle();
  }
}
