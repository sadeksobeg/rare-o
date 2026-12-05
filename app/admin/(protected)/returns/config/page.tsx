import { ReturnPolicyConfigForm } from "@/components/admin/returns/policy-config-form";
import { getRequestDictionary } from "@/lib/i18n/server";
import { loadReturnPolicyBundle } from "@/lib/returns/ensure";

export const dynamic = "force-dynamic";

export default async function AdminReturnsConfigPage() {
  const { locale } = await getRequestDictionary();
  const bundle = await loadReturnPolicyBundle();

  return (
    <ReturnPolicyConfigForm
      locale={locale}
      enabled={bundle.enabled}
      copy={bundle.copy}
      tiers={bundle.tiers}
    />
  );
}
