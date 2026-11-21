import type { Metadata } from "next";
import { getRequestDictionary } from "@/lib/i18n/server";
import { storefrontMetadata } from "@/lib/seo";
import { ShippingEstimator } from "@/components/storefront/shipping/shipping-estimator";
import { PageBody, PageStage, StageFacts } from "@/components/storefront/page-stage";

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
  const facts: Array<[string, string]> = ar
    ? [
        [
          "داخل سوريا",
          "يُحسب الشحن لكل قطعة حسب طريقة التوصيل المتاحة في المحافظة المختارة.",
        ],
        [
          "خارج سوريا",
          "يُقدَّر الشحن حسب الوزن الحجمي للصناديق، مع رمز بريدي وعنوان وبريد إلكتروني للتوصيل.",
        ],
        [
          "تقدير استرشادي",
          "الرقم الظاهر ليس فاتورة نهائية — نثبّت الكلفة معك عند تجهيز الطلب.",
        ],
      ]
    : [
        [
          "Inside Syria",
          "Shipping is priced per piece by the delivery methods available in the selected governorate.",
        ],
        [
          "Outside Syria",
          "Estimates use volumetric case weight; postal code, address, and email are required for delivery.",
        ],
        [
          "Advisory estimate",
          "The figure shown is not a final invoice — we confirm the cost with you before dispatch.",
        ],
      ];

  return (
    <div className="mx-auto max-w-5xl space-y-8 md:space-y-10">
      <PageStage
        locale={locale}
        mark="voyage"
        eyebrow={ar ? "الشحن" : "Shipping"}
        title={ar ? "القصعة تسافر كاملة." : "The bowl travels whole."}
        body={
          ar
            ? "اختر سوريا ثم المحافظة، أو بلداً آخر وعدد الأعواد. التقدير واضح، ونثبّت الكلفة معك قبل أن يغادر الصندوق."
            : "Choose Syria and a governorate, or another country and the number of ouds. The estimate is clear. We confirm the cost before the case leaves."
        }
      />

      <StageFacts items={facts} />

      <PageBody>
        <ShippingEstimator locale={locale} mode="page" />
      </PageBody>
    </div>
  );
}
