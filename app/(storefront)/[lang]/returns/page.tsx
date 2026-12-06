import type { Metadata } from "next";
import { ReturnsV2View } from "@/components/storefront/returns/returns-v2-view";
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

/** WA-first Phase 1: policy + process + WhatsApp CTA only (no public verify). */
export default async function ReturnsPage() {
  const { locale, dict } = await getRequestDictionary();
  const bundle = await loadReturnPolicyBundle();
  const text = pickReturnCopy(bundle.copy, locale);

  return (
    <ReturnsV2View
      locale={locale}
      dict={dict}
      text={text}
      tiers={bundle.tiers}
      responseSlaDays={bundle.copy.responseSlaDays}
      enabled={bundle.enabled}
    />
  );
}
