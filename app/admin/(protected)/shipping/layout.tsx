import { ShippingGuide } from "@/components/admin/shipping/guide";
import { ShippingSubnav } from "@/components/admin/shipping/shipping-subnav";
import { getRequestDictionary } from "@/lib/i18n/server";

export default async function ShippingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { locale, dict } = await getRequestDictionary();
  const ar = locale === "ar";

  return (
    <section data-admin-shipping="" className="space-y-5 pb-8">
      <header className="rad-phead">
        <div>
          <h1>{dict.admin.shipping}</h1>
          <p>
            {ar
              ? "اختر الوجهة، عملتها، وطرق الشحن وأسعارها. العميل والتاجر يرون السعر بعملة الوجهة ويُحفظ مع الطلب."
              : "Pick a destination, its currency, its methods and prices. Customers and traders see the price in that currency, stored on the request."}
          </p>
        </div>
      </header>
      <ShippingSubnav locale={locale} />
      <details className="rad-shipguide">
        <summary>{ar ? "كيف يعمل الشحن؟" : "How does shipping work?"}</summary>
        <ShippingGuide ar={ar} />
      </details>
      {children}
    </section>
  );
}
