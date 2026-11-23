import type { Metadata } from "next";
import { getRequestDictionary } from "@/lib/i18n/server";
import { storefrontMetadata } from "@/lib/seo";
import { whatsAppGreetingLinkAsync } from "@/lib/config/contact";
import { PageStage } from "@/components/storefront/page-stage";
import { ContactEnvelope } from "@/components/storefront/pages/contact-envelope";
import { ButtonLink } from "@/components/ui/button";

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
        title={locale === "ar" ? "نُصغي قبل أن نقترح." : "We listen before we suggest."}
        body={
          locale === "ar"
            ? "أخبرنا عن الصوت الذي تبحث عنه، أو القطعة التي لفتت نظرك؛ نرشدك بصدق ونكمل معك على واتساب."
            : "Tell us about the sound you are after, or the piece that caught your eye; we guide you honestly and continue on WhatsApp."
        }
      >
        {wa ? (
          <ButtonLink href={wa} variant="inverse-primary">
            {dict.contact.whatsapp}
          </ButtonLink>
        ) : null}
      </PageStage>

      <ContactEnvelope
        title={locale === "ar" ? "رسالة إلى البيت" : "A letter to the house"}
        letter={
          locale === "ar"
            ? "اكتب لنا ما تبحث عنه — قطعة بعينها، أو صوتاً في بالك. نقرأ بعناية ونردّ على واتساب."
            : "Tell us what you are looking for — a particular piece, or a sound you have in mind. We read carefully and reply on WhatsApp."
        }
        cta={dict.contact.whatsapp}
        waHref={wa}
        missing={dict.contact.missingNumber}
        facts={[
          { k: locale === "ar" ? "الوقت" : "Hours", v: dict.contact.hours },
          { k: locale === "ar" ? "المكان" : "Place", v: dict.contact.location },
        ]}
      />
    </div>
  );
}
