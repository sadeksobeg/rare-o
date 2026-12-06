/**
 * One-shot: write approved return policy (enabled, DEFAULT copy, tiers 0 + 14).
 * Usage: npx tsx scripts/returns-apply-approved-config.ts
 */
import {
  replaceReturnPolicyTiers,
  updateReturnPolicyConfig,
} from "../lib/returns/admin-service";
import { DEFAULT_RETURN_COPY, DEFAULT_RETURN_TIERS } from "../lib/returns/policy";
import { loadReturnPolicyBundle } from "../lib/returns/ensure";

async function main() {
  await updateReturnPolicyConfig({
    enabled: true,
    copy: { ...DEFAULT_RETURN_COPY },
  });
  await replaceReturnPolicyTiers(
    DEFAULT_RETURN_TIERS.map((t, i) => ({
      id: i === 0 ? "rpt_under_100" : "rpt_100_plus",
      ...t,
    }))
  );
  const bundle = await loadReturnPolicyBundle();
  console.log(
    JSON.stringify(
      {
        enabled: bundle.enabled,
        tiers: bundle.tiers.map((t) => ({
          minUsd: t.minUsd,
          maxUsd: t.maxUsd,
          windowDays: t.windowDays,
          labelAr: t.labelAr,
        })),
        defectSample: bundle.copy.defectCoverAr.slice(0, 120),
        shippingSample: bundle.copy.returnShippingAr.slice(0, 120),
      },
      null,
      2
    )
  );
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
