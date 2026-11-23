import type { Metadata } from "next";
import { getRequestDictionary } from "@/lib/i18n/server";
import { storefrontMetadata } from "@/lib/seo";
import { ShippingEstimator } from "@/components/storefront/shipping/shipping-estimator";
import { PageStage } from "@/components/storefront/page-stage";
import { ShippingJourney } from "@/components/storefront/pages/shipping-journey";

export async function generateMetadata(): Promise<Metadata> {
  const { locale, dict } = await getRequestDictionary();
  const title =
    locale === "ar" ? `حاسبة الشحن — ${dict.brand}` : `Shipping calculator — ${dict.brand}`;
  const description =
    locale === "ar"
      ? "قدّر تكلفة الشحن حسب الوجهة وعدد القطع دون إضافة منتجات إلى السلة."
      : "Estimate shipping by destination and piece count — no cart required.";
  return storefrontMetadata({
    locale,
    title,
    description,
    path: "/shipping",
  });
}

export default async function ShippingCalculatorPage() {
  const { locale } = await getRequestDictionary();
  const ar = locale === "ar";
  const stops = ar
    ? [
        { t: "في الورشة", d: "نجهّز القطعة لرحلتها، ونختار لها صندوقها." },
        {
          t: "الصندوق",
          d: "داخل سوريا يُحسب الشحن لكل قطعة حسب طريقة التوصيل في المحافظة؛ وخارجها حسب الوزن الحجمي للصندوق.",
        },
        { t: "الطريق", d: "الرقم الظاهر تقدير استرشادي؛ نثبّت معك الكلفة قبل أن يغادر الصندوق." },
        {
          t: "باب بيتك",
          d: "تصل القطعة إلى عنوانك؛ وخارج سوريا نحتاج الرمز البريدي والعنوان والبريد الإلكتروني.",
        },
      ]
    : [
        { t: "In the workshop", d: "We prepare the piece for its journey and choose its case." },
        {
          t: "The case",
          d: "Inside Syria shipping is per piece by the governorate's delivery method; abroad, by the case's volumetric weight.",
        },
        { t: "The road", d: "The figure shown is an advisory estimate; we confirm the cost with you before the case leaves." },
        {
          t: "Your door",
          d: "The piece arrives at your address; outside Syria we need a postal code, address and email.",
        },
      ];

  return (
    <div className="mx-auto max-w-6xl space-y-12 md:space-y-16">
      <PageStage
        locale={locale}
        mark="voyage"
        eyebrow={ar ? "الشحن" : "Shipping"}
        title={ar ? "من ورشتنا إلى بابك، بعناية." : "From our workshop to your door, with care."}
        body={
          ar
            ? "اختر وجهتك وعدد الأعواد لتحصل على تقدير واضح للشحن، ثم نثبّت معك الكلفة قبل أن يغادر الصندوق."
            : "Choose Syria and a governorate, or another country and the number of ouds. The estimate is clear. We confirm the cost before the case leaves."
        }
      />

      <ShippingJourney title={ar ? "رحلة القطعة إليك" : "The journey to you"} stops={stops} />

      <section className="ro-calc" aria-labelledby="ship-calc">
        <div className="ro-calc__intro">
          <p className="ro-calc__kicker">{ar ? "حاسبة الشحن" : "Shipping calculator"}</p>
          <h2 id="ship-calc" className="ro-calc__title">
            {ar ? "اعرف كلفة الرحلة قبل أن تبدأ." : "Know the journey's cost before it begins."}
          </h2>
          <ul className="ro-calc__notes">
            {(ar
              ? [
                  "داخل سوريا: لكل قطعة، حسب طريقة التوصيل في محافظتك.",
                  "خارج سوريا: حسب الوزن الحجمي للصندوق.",
                  "الرقم تقدير استرشادي، ونثبّته معك قبل الشحن.",
                ]
              : [
                  "Inside Syria: per piece, by your governorate's delivery method.",
                  "Abroad: by the case's volumetric weight.",
                  "The figure is an advisory estimate; we confirm it before dispatch.",
                ]
            ).map((n, i) => (
              <li key={n}>
                <span className="ro-calc__n" aria-hidden>
                  <bdi dir="ltr">{String(i + 1).padStart(2, "0")}</bdi>
                </span>
                {n}
              </li>
            ))}
          </ul>
        </div>
        <div className="ro-calc__card">
          <ShippingEstimator locale={locale} mode="page" />
        </div>
      </section>
    </div>
  );
}
