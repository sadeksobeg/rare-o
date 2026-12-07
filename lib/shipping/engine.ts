/**
 * Server-authoritative shipping quote — DB layer over engine-core.ts.
 * Rates come only from the catalog tables (legacy options were imported as
 * verified rows; see lib/shipping/importer.ts and the parity gate in
 * scripts/shipping-engine-checks.ts). Nothing here trusts a client total.
 */
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import {
  DEFAULT_ENGINE_CONFIG,
  quoteFromRates,
  type EngineConfig,
  type EngineRate,
  type QuoteAudience,
  type QuoteCoreResult,
  type RateBasis,
  type RateTier,
} from "@/lib/shipping/engine-core";
import { normalizeShippingClass } from "@/lib/catalog/constants";
import { accessoryShippingUsd } from "@/lib/shipping/accessory-fee";
import { calculateOudShipmentWeightKg, SYRIA_GOVERNORATES } from "@/lib/shipping/rates";

export type { QuoteAudience, QuoteMethodResult, InquiryReason } from "@/lib/shipping/engine-core";
export { accessoryShippingUsd } from "@/lib/shipping/accessory-fee";

export type QuoteItemInput = {
  productId?: string;
  qty: number;
  /** Explicit per-unit weight (admin simulator / tests). */
  weightKg?: number | null;
};

export type QuoteResult = QuoteCoreResult & {
  destinationCode: string;
  destination: { nameAr: string; nameEn: string; note: string } | null;
  weightKg: number | null;
  /** How the weight was obtained — shown in the admin simulator. */
  weightSource: "explicit" | "products" | "heuristic" | "mixed" | "unknown";
  inquiryNote: { ar: string; en: string };
};

const GOVERNORATE_CODES = new Set(SYRIA_GOVERNORATES.map((g) => g.code));

/** Governorate codes are stored lowercase, ISO country codes uppercase. */
export function normalizeDestinationCode(raw: string): string {
  const code = raw.trim();
  return GOVERNORATE_CODES.has(code.toLowerCase()) ? code.toLowerCase() : code.toUpperCase();
}

const num = (v: Prisma.Decimal | number | null | undefined): number | null =>
  v == null ? null : Number(v);

type RateRow = Prisma.ShippingRateGetPayload<{ include: { method: true } }>;

export function toEngineRate(row: RateRow): EngineRate {
  return {
    id: row.id,
    countryCode: row.countryCode,
    basis: row.basis as RateBasis,
    amount: Number(row.amount),
    currency: row.currency,
    tiers: Array.isArray(row.tiers) ? (row.tiers as unknown as RateTier[]) : null,
    firstKgAmount: num(row.firstKgAmount),
    additionalKgAmount: num(row.additionalKgAmount),
    minCharge: num(row.minCharge),
    maxWeightKg: num(row.maxWeightKg),
    minChargeableWeightKg: num(row.minChargeableWeightKg),
    handlingFee: num(row.handlingFee),
    freeShippingOver: num(row.freeShippingOver),
    audience: row.audience as EngineRate["audience"],
    validFrom: row.validFrom,
    validTo: row.validTo,
    active: row.active,
    verified: row.verified,
    source: row.source,
    method: {
      code: row.method.code,
      labelAr: row.method.labelAr,
      labelEn: row.method.labelEn,
      mode: row.method.mode,
      speed: row.method.speed,
      security: row.method.security,
      consolidation: row.method.consolidation,
      consolidationNote: row.method.consolidationNote,
      carrierLabel: row.method.carrierLabel,
      description: row.method.description,
      allowedClasses: row.method.allowedClasses,
      etaMinDays: row.method.etaMinDays,
      etaMaxDays: row.method.etaMaxDays,
      active: row.method.active,
      sortOrder: row.method.sortOrder,
    },
  };
}

export async function loadEngineConfig(): Promise<{
  config: EngineConfig;
  inquiryNote: { ar: string; en: string };
}> {
  const row = await prisma.shippingConfig.findUnique({ where: { id: "default" } });
  if (!row) {
    return { config: DEFAULT_ENGINE_CONFIG, inquiryNote: { ar: "", en: "" } };
  }
  return {
    config: {
      roundingRule: row.roundingRule as EngineConfig["roundingRule"],
      packagingKg: Number(row.packagingKg),
      volumetricDivisor: num(row.volumetricDivisor),
      globalFreeShippingOver: num(row.globalFreeShippingOver),
      insuranceEnabled: row.insuranceEnabled,
      insurancePercent: num(row.insurancePercent),
    },
    inquiryNote: { ar: row.inquiryNoteAr, en: row.inquiryNoteEn },
  };
}

export type ResolvedCartWeight = {
  weightKg: number | null;
  source: QuoteResult["weightSource"];
  classes: string[];
  accessoryQty: number;
  /** Non-accessory units (instruments and other classes). */
  otherQty: number;
};

/**
 * Product weight if set, else the legacy oud-box heuristic for the units
 * without one. Returns the shipping classes seen, for method restrictions.
 */
export async function resolveWeight(
  items: QuoteItemInput[],
  explicitWeightKg?: number | null
): Promise<ResolvedCartWeight> {
  if (explicitWeightKg != null && explicitWeightKg > 0) {
    return {
      weightKg: explicitWeightKg,
      source: "explicit",
      classes: [],
      accessoryQty: 0,
      otherQty: 0,
    };
  }
  if (items.length === 0) {
    return { weightKg: null, source: "unknown", classes: [], accessoryQty: 0, otherQty: 0 };
  }

  const ids = [...new Set(items.map((i) => i.productId).filter((v): v is string => !!v))];
  const products = ids.length
    ? await prisma.product.findMany({
        where: { id: { in: ids } },
        select: { id: true, weightKg: true, shippingClass: true },
      })
    : [];
  const byId = new Map(products.map((p) => [p.id, p]));

  let known = 0;
  let unweighedUnits = 0;
  let accessoryQty = 0;
  let otherQty = 0;
  const classes = new Set<string>();
  for (const item of items) {
    const qty = Math.max(0, Math.floor(item.qty));
    if (qty === 0) continue;
    const product = item.productId ? byId.get(item.productId) : undefined;
    const cls = normalizeShippingClass(product?.shippingClass);
    if (product) classes.add(cls);
    if (cls === "accessory") {
      accessoryQty += qty;
      continue;
    }
    otherQty += qty;
    const unit = item.weightKg ?? num(product?.weightKg);
    if (unit != null && unit > 0) known += unit * qty;
    else unweighedUnits += qty;
  }

  const heuristic = calculateOudShipmentWeightKg(unweighedUnits);
  const weightKg = known + heuristic;
  const source =
    unweighedUnits === 0 ? (known > 0 ? "products" : accessoryQty > 0 ? "products" : "unknown") : known === 0 ? "heuristic" : "mixed";
  return {
    weightKg: weightKg > 0 ? weightKg : null,
    source,
    classes: [...classes],
    accessoryQty,
    otherQty,
  };
}

export async function quote(input: {
  destinationCode: string;
  items?: QuoteItemInput[];
  weightKg?: number | null;
  declaredValue?: number | null;
  audience: QuoteAudience;
  /** Admin simulator only — never set from a public route. */
  includeUnverified?: boolean;
}): Promise<QuoteResult> {
  const destinationCode = normalizeDestinationCode(input.destinationCode);
  const isDomestic = GOVERNORATE_CODES.has(destinationCode.toLowerCase());
  const [{ weightKg, source, classes, accessoryQty, otherQty }, { config, inquiryNote }, country] =
    await Promise.all([
      resolveWeight(input.items ?? [], input.weightKg),
      loadEngineConfig(),
      prisma.shippingCountry.findUnique({
        where: { code: destinationCode },
        include: { rates: { include: { method: true } } },
      }),
    ]);

  // Accessories cannot ship outside Syria.
  if (!isDomestic && accessoryQty > 0 && otherQty === 0) {
    return {
      methods: [],
      inquiry: false,
      inquiryReason: "RESTRICTED_CLASS",
      restricted: [
        {
          methodCode: "accessory",
          labelAr: "إكسسوار",
          reason: "لا يُشحن الإكسسوار خارج سوريا.",
        },
      ],
      destinationCode,
      destination: country
        ? { nameAr: country.nameAr, nameEn: country.nameEn, note: country.note }
        : null,
      weightKg,
      weightSource: source,
      inquiryNote: {
        ar: "الإكسسوارات لا تُشحن خارج سوريا. اختر محافظة سورية أو أزل الإكسسوارات من الطلب.",
        en: "Accessories cannot ship outside Syria. Pick a Syrian governorate or remove accessories from the order.",
      },
    };
  }

  const usable = country && country.active ? country.rates.map(toEngineRate) : [];
  // Accessories do not count as instrument parcels.
  const pieceCount = otherQty > 0 ? otherQty : accessoryQty > 0 && isDomestic ? 0 : otherQty;
  const quoteClasses =
    !isDomestic && accessoryQty > 0
      ? classes.filter((c) => c !== "accessory")
      : classes;

  const accessoryOnlyDomestic = isDomestic && accessoryQty > 0 && otherQty === 0;
  const accessoryFee = isDomestic ? accessoryShippingUsd(accessoryQty) : 0;

  const core = accessoryOnlyDomestic
    ? {
        methods: [
          {
            methodCode: "accessory:domestic",
            labelAr: "شحن إكسسوار داخل سوريا",
            labelEn: "Accessory shipping inside Syria",
            carrierLabel: "",
            mode: "LAND",
            speed: null,
            security: null,
            consolidation: false,
            note: "كل خمس قطع = 1 دولار",
            etaMinDays: null,
            etaMaxDays: null,
            price: {
              base: accessoryFee,
              weightCharge: 0,
              handling: 0,
              insurance: 0,
              discount: 0,
              total: accessoryFee,
              currency: "USD",
              alt: null,
            },
            rateId: "accessory-domestic",
            unverified: false,
            warnings: [] as string[],
          },
        ],
        inquiry: false,
        inquiryReason: null as QuoteCoreResult["inquiryReason"],
        restricted: [] as QuoteCoreResult["restricted"],
      }
    : quoteFromRates(
        usable,
        {
          weightKg,
          parcels: Math.max(1, pieceCount || 1),
          declaredValue: input.declaredValue ?? null,
          classes: quoteClasses,
          audience: input.audience,
          includeUnverified: input.includeUnverified === true,
        },
        config
      );

  // Zone packages (intl:<zone>:land|air) are shared by several countries; their
  // stored label names the zone's lead country («باقة ألمانيا»), which looks like
  // a bug when the customer picked Belgium. Label them by the DESTINATION instead.
  let methods = core.methods.map((m) => {
    if (!m.methodCode.startsWith("intl:") || !country) return m;
    const air = (m.mode || "").toUpperCase() === "AIR" || m.methodCode.endsWith(":air");
    return {
      ...m,
      labelAr: `${air ? "شحن جوي" : "شحن بري"} إلى ${country.nameAr}`,
      labelEn: `${air ? "Air" : "Land"} shipping to ${country.nameEn || country.nameAr}`,
    };
  });

  if (accessoryFee > 0 && !accessoryOnlyDomestic) {
    methods = methods.map((m) => ({
      ...m,
      note: [m.note, "إكسسوار: كل خمس قطع = 1$"].filter(Boolean).join(" · "),
      price: {
        ...m.price,
        handling: m.price.handling + accessoryFee,
        total: Math.round((m.price.total + accessoryFee) * 100) / 100,
      },
    }));
  }

  const restricted = [
    ...core.restricted,
    ...(!isDomestic && accessoryQty > 0
      ? [
          {
            methodCode: "accessory",
            labelAr: "إكسسوار",
            reason: "الإكسسوار لا يُشحن خارج سوريا؛ يُسعَّر باقي الطلب فقط.",
          },
        ]
      : []),
  ];

  return {
    ...core,
    methods,
    restricted,
    // An unknown or inquiry-disabled destination still never shows a price.
    inquiry: core.inquiry && (country ? country.inquiryEnabled : true),
    destinationCode,
    destination: country
      ? { nameAr: country.nameAr, nameEn: country.nameEn, note: country.note }
      : null,
    weightKg,
    weightSource: source,
    inquiryNote,
  };
}

/** Immutable snapshot stored on a request at submit time. */
export function buildQuoteSnapshot(result: QuoteResult, methodCode: string | null) {
  const chosen = methodCode ? result.methods.find((m) => m.methodCode === methodCode) ?? null : null;
  return {
    v: 1,
    at: new Date().toISOString(),
    destinationCode: result.destinationCode,
    weightKg: result.weightKg,
    weightSource: result.weightSource,
    method: chosen
      ? {
          code: chosen.methodCode,
          labelAr: chosen.labelAr,
          labelEn: chosen.labelEn,
          rateId: chosen.rateId,
          price: chosen.price,
        }
      : null,
    inquiry: result.inquiry,
    inquiryReason: result.inquiryReason,
  };
}
