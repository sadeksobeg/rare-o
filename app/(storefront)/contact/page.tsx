import type { Metadata } from "next";
import { getRequestDictionary } from "@/lib/i18n/server";
import { storefrontMetadata } from "@/lib/seo";
import { whatsAppGreetingLinkAsync } from "@/lib/config/contact";
import { PageBody, PageStage } from "@/components/storefront/page-stage";
import { ButtonLink } from "@/components/ui/button";
import { Banner } from "@/components/ui/banner";

export async function generateMetadata(): Promise<Metadata> {
  const { locale, dict } = await getRequestDictionary();
  return storefrontMetadata({
    locale,
    title: `${dict.contact.title} — ${dict.brand}`,
    description: dict.contact.lead,
    path: "/contact",
  });
}

export default async function ContactPage() {
  const { locale, dict } = await getRequestDictionary();
  const greeting =
    locale === "ar"
      ? "مرحباً، أود الاستفسار عبر RARE OUD."
      : "Hello, I would like to inquire via RARE OUD.";
  const wa = await whatsAppGreetingLinkAsync(greeting);

  return (
    <div className="space-y-8 md:space-y-10">
      <PageStage
        locale={locale}
        mark="ear"
        eyebrow={dict.contact.title}
        title={locale === "ar" ? "الصوت يحتاج أذناً." : "Sound needs an ear."}
        body={
          locale === "ar"
            ? "اكتب ما تبحث عنه. المحادثة تكتمل على واتساب، بهدوء ومن غير عجلة."
            : "Tell us what you are looking for. The conversation continues on WhatsApp, quietly and without hurry."
        }
      >
        {wa ? (
          <ButtonLink href={wa} variant="inverse-primary">
            {dict.contact.whatsapp}
          </ButtonLink>
        ) : null}
      </PageStage>

      <div className="grid gap-4 md:grid-cols-2">
        <PageBody>
          <p className="ro-type-overline text-ro-plum">{locale === "ar" ? "الوقت" : "Hours"}</p>
          <p className="mt-3 font-display text-2xl text-ro-ink md:text-3xl">{dict.contact.hours}</p>
        </PageBody>
        <PageBody>
          <p className="ro-type-overline text-ro-plum">{locale === "ar" ? "المكان" : "Place"}</p>
          <p className="mt-3 font-display text-2xl text-ro-ink md:text-3xl">{dict.contact.location}</p>
        </PageBody>
      </div>

      {!wa ? (
        <Banner tone="attention">{dict.contact.missingNumber}</Banner>
      ) : null}
    </div>
  );
}
