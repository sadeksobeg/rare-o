/**
 * The simple shipping board: per destination, one currency and, per shipping
 * method, whether it is offered and how it is priced. It writes through the
 * same rate service as the advanced pages (validation, history, approval).
 * Weight-table rates (imported sheets) are shown, kept and never rewritten here.
 */
import { prisma as defaultPrisma } from "@/lib/db/prisma";
import { saveRate, setRatesActive, saveCountry } from "@/lib/shipping/admin-service";
import type { RateInput } from "@/lib/shipping/admin-validate";
import type { RateTier } from "@/lib/shipping/engine-core";

type Db = typeof defaultPrisma;

export const BOARD_CURRENCIES = ["USD", "AED", "SAR", "KWD", "QAR", "OMR", "BHD", "JOD", "EUR", "TRY", "SYP"] as const;

export type BoardMethod = {
  id: string;
  code: string;
  labelAr: string;
  labelEn: string;
  mode: string;
  etaMinDays: number | null;
  etaMaxDays: number | null;
  active: boolean;
};

export type BoardRate = {
  methodId: string;
  rateId: string;
  basis: string;
  amount: number;
  firstKgAmount: number | null;
  additionalKgAmount: number | null;
  currency: string;
  active: boolean;
  verified: boolean;
  /** imported weight table: shown, not edited here */
  tiered: boolean;
  tierCount: number;
  audience: string;
};

export type BoardCountry = {
  code: string;
  nameAr: string;
  nameEn: string;
  region: string;
  active: boolean;
  /** the currency its rates are charged in ("" = none yet; "MIX" = more than one) */
  currency: string;
  rates: BoardRate[];
};

const n = (v: unknown) => (v == null ? null : Number(v));

/** Prefer the rate the store actually uses: active + verified, set by the admin, then anything. */
function rank(r: { active: boolean; verified: boolean; source: string; audience: string }) {
  return (r.active ? 4 : 0) + (r.verified ? 2 : 0) + (r.source === "ADMIN" ? 1 : 0) + (r.audience === "BOTH" ? 0.5 : 0);
}

export async function loadDestinationBoard(db: Db = defaultPrisma): Promise<{ countries: BoardCountry[]; methods: BoardMethod[] }> {
  const [countries, methods, rates] = await Promise.all([
    db.shippingCountry.findMany({ orderBy: [{ active: "desc" }, { sortOrder: "asc" }, { nameAr: "asc" }] }),
    db.shippingMethod.findMany({ orderBy: [{ active: "desc" }, { sortOrder: "asc" }] }),
    db.shippingRate.findMany({
      select: {
        id: true,
        countryCode: true,
        methodId: true,
        basis: true,
        amount: true,
        firstKgAmount: true,
        additionalKgAmount: true,
        currency: true,
        active: true,
        verified: true,
        source: true,
        audience: true,
        tiers: true,
      },
    }),
  ]);
  const byCountry = new Map<string, typeof rates>();
  for (const r of rates) {
    const list = byCountry.get(r.countryCode) ?? [];
    list.push(r);
    byCountry.set(r.countryCode, list);
  }
  return {
    methods: methods.map((m) => ({
      id: m.id,
      code: m.code,
      labelAr: m.labelAr,
      labelEn: m.labelEn,
      mode: m.mode,
      etaMinDays: m.etaMinDays,
      etaMaxDays: m.etaMaxDays,
      active: m.active,
    })),
    countries: countries.map((c) => {
      const all = byCountry.get(c.code) ?? [];
      // one row per method: the one the store would use
      const best = new Map<string, (typeof all)[number]>();
      for (const r of all) {
        const cur = best.get(r.methodId);
        if (!cur || rank(r) > rank(cur)) best.set(r.methodId, r);
      }
      const picked = [...best.values()];
      const live = picked.filter((r) => r.active && !r.basis.startsWith("TIERED"));
      const currencies = [...new Set((live.length ? live : picked).map((r) => r.currency))];
      return {
        code: c.code,
        nameAr: c.nameAr,
        nameEn: c.nameEn,
        region: c.region,
        active: c.active,
        currency: currencies.length === 0 ? "" : currencies.length === 1 ? currencies[0]! : "MIX",
        rates: picked.map((r) => ({
          methodId: r.methodId,
          rateId: r.id,
          basis: r.basis,
          amount: Number(r.amount),
          firstKgAmount: n(r.firstKgAmount),
          additionalKgAmount: n(r.additionalKgAmount),
          currency: r.currency,
          active: r.active,
          verified: r.verified,
          tiered: r.basis.startsWith("TIERED"),
          tierCount: Array.isArray(r.tiers) ? (r.tiers as unknown as RateTier[]).length : 0,
          audience: r.audience,
        })),
      };
    }),
  };
}

export type DestinationPlan = {
  countryCode: string;
  active: boolean;
  currency: string;
  methods: {
    methodId: string;
    on: boolean;
    basis: "PER_PARCEL" | "PER_KG";
    amount: number;
    firstKgAmount: number | null;
    additionalKgAmount: number | null;
    /** approve an existing unapproved rate as it is */
    approve?: boolean;
  }[];
};

export type PlanOutcome = { ok: true; changed: number } | { ok: false; error: string; methodId?: string };

/** Applies a destination's plan: currency on all its simple rates, methods on/off, prices. */
export async function saveDestinationPlan(plan: DestinationPlan, actor: string, db: Db = defaultPrisma): Promise<PlanOutcome> {
  if (!/^[A-Z]{3}$/.test(plan.currency)) return { ok: false, error: "CURRENCY" };
  const country = await db.shippingCountry.findUnique({ where: { code: plan.countryCode } });
  if (!country) return { ok: false, error: "COUNTRY_NOT_FOUND" };
  let changed = 0;

  if (country.active !== plan.active) {
    const res = await saveCountry(
      {
        code: country.code,
        nameAr: country.nameAr,
        nameEn: country.nameEn,
        region: country.region,
        active: plan.active,
        inquiryEnabled: country.inquiryEnabled,
        note: country.note,
      },
      db
    );
    if (!res.ok) return { ok: false, error: "COUNTRY" };
    changed++;
  }

  const rates = await db.shippingRate.findMany({ where: { countryCode: plan.countryCode } });
  const toInput = (r: (typeof rates)[number]): RateInput & { id: string } => ({
    id: r.id,
    countryCode: r.countryCode,
    methodId: r.methodId,
    basis: r.basis as RateInput["basis"],
    amount: Number(r.amount),
    currency: r.currency,
    tiers: Array.isArray(r.tiers) ? (r.tiers as unknown as RateTier[]) : null,
    firstKgAmount: n(r.firstKgAmount),
    additionalKgAmount: n(r.additionalKgAmount),
    minCharge: n(r.minCharge),
    maxWeightKg: n(r.maxWeightKg),
    minChargeableWeightKg: n(r.minChargeableWeightKg),
    handlingFee: n(r.handlingFee),
    freeShippingOver: n(r.freeShippingOver),
    audience: r.audience as RateInput["audience"],
    validFrom: r.validFrom ? r.validFrom.toISOString() : null,
    validTo: r.validTo ? r.validTo.toISOString() : null,
    active: r.active,
    verified: r.verified,
    packageLabel: r.packageLabel,
    note: r.note,
  });

  for (const m of plan.methods) {
    const mine = rates.filter((r) => r.methodId === m.methodId);
    const best = [...mine].sort((a, b) => rank(b) - rank(a))[0];
    if (!m.on) {
      const ids = mine.filter((r) => r.active).map((r) => r.id);
      if (ids.length) {
        await setRatesActive(ids, false, actor, db);
        changed += ids.length;
      }
      continue;
    }
    if (best && best.basis.startsWith("TIERED")) {
      // an imported weight table: switch it on, leave its prices alone
      if (!best.active) {
        await setRatesActive([best.id], true, actor, db);
        changed++;
      }
      continue;
    }
    const priced = {
      basis: m.basis,
      amount: m.basis === "PER_PARCEL" ? m.amount : m.firstKgAmount != null && m.additionalKgAmount != null ? m.additionalKgAmount : m.amount,
      firstKgAmount: m.basis === "PER_KG" ? m.firstKgAmount : null,
      additionalKgAmount: m.basis === "PER_KG" ? m.additionalKgAmount : null,
    };
    if (best) {
      const before = toInput(best);
      const priceChanged =
        before.basis !== priced.basis ||
        before.amount !== priced.amount ||
        before.firstKgAmount !== priced.firstKgAmount ||
        before.additionalKgAmount !== priced.additionalKgAmount;
      // a typed price is the admin's approval; an untouched unapproved rate stays hidden unless ticked
      const verified = before.verified || priceChanged || Boolean(m.approve);
      const same = !priceChanged && before.currency === plan.currency && before.active && before.verified === verified;
      if (same) continue;
      const res = await saveRate({ ...before, ...priced, currency: plan.currency, active: true, verified }, actor, db);
      if (!res.ok) return { ok: false, error: res.error, methodId: m.methodId };
      changed++;
    } else {
      const res = await saveRate(
        {
          countryCode: plan.countryCode,
          methodId: m.methodId,
          ...priced,
          currency: plan.currency,
          tiers: null,
          minCharge: null,
          maxWeightKg: null,
          minChargeableWeightKg: null,
          handlingFee: null,
          freeShippingOver: null,
          audience: "BOTH",
          validFrom: null,
          validTo: null,
          active: true,
          verified: true,
          packageLabel: null,
          note: "",
        },
        actor,
        db
      );
      if (!res.ok) return { ok: false, error: res.error, methodId: m.methodId };
      changed++;
    }
  }

  // the destination's other simple rates follow its currency too
  const planned = new Set(plan.methods.map((m) => m.methodId));
  for (const r of rates) {
    if (planned.has(r.methodId) || r.basis.startsWith("TIERED") || r.currency === plan.currency) continue;
    const res = await saveRate({ ...toInput(r), currency: plan.currency }, actor, db);
    if (res.ok) changed++;
  }
  return { ok: true, changed };
}
