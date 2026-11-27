import type { Metadata } from "next";
import { LegalDocumentView } from "@/components/storefront/legal-document-view";
import { loadLegalDocument } from "@/lib/content/legal";
import { getRequestDictionary } from "@/lib/i18n/server";
import { storefrontMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const { locale, dict } = await getRequestDictionary();
  const doc = await loadLegalDocument("terms", locale);
  return storefrontMetadata({
    locale,
    title: `${doc?.title ?? "Terms"} — ${dict.brand}`,
    description:
      doc?.description ??
      "Terms of use for the RARE OUD storefront and WhatsApp request flow.",
    path: "/terms",
  });
}

export default async function TermsPage() {
  const { locale, dict } = await getRequestDictionary();
  const doc = await loadLegalDocument("terms", locale);

  if (!doc) {
    return (
      <LegalDocumentView
        locale={locale}
        doc={{
          title: dict.terms.title,
          lastUpdated: "",
          isPlaceholder: false,
          banner: dict.privacy.placeholderBanner,
          fallbackBody: dict.terms.fallbackBody,
          sections: [],
        }}
        dict={dict}
      />
    );
  }

  return (
    <LegalDocumentView
        locale={locale}
      doc={doc}
      dict={dict}
      placeholderBanner={dict.privacy.placeholderBanner}
    />
  );
}
