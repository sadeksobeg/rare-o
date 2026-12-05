import type { Metadata } from "next";
import { ReturnsPolicyView } from "@/components/storefront/pages/returns-policy-view";
import { getRequestDictionary } from "@/lib/i18n/server";
import { href } from "@/lib/href";
import { loadReturnPolicyBundle } from "@/lib/returns/ensure";
import { pickReturnCopy } from "@/lib/returns/policy";
import { storefrontMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const { locale, dict } = await getRequestDictionary();
  const bundle = await loadReturnPolicyBundle();
  if (!bundle.enabled) {
    return storefrontMetadata({
      locale,
      title: dict.returns.title,
      description:
        locale === "ar"
          ? "صفحة سياسة الإرجاع غير متاحة حالياً."
          : "The return policy page is not available yet.",
      path: href("/returns", locale),
    });
  }
  return storefrontMetadata({
    locale,
    title: dict.returns.pageTitle,
    description: dict.returns.pageLead,
    path: href("/returns", locale),
  });
}

export default async function ReturnsPage() {
  const { locale, dict } = await getRequestDictionary();
  const bundle = await loadReturnPolicyBundle();
  const text = pickReturnCopy(bundle.copy, locale);

  return (
    <ReturnsPolicyView
      locale={locale}
      dict={dict}
      text={text}
      tiers={bundle.tiers}
      responseSlaDays={bundle.copy.responseSlaDays}
      enabled={bundle.enabled}
    />
  );
}
