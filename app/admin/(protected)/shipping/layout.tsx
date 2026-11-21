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
              ? "السعر الذي يراه العميل أو التاجر يُؤخذ من جدول معتمد هنا، ثم يُحفظ مع الطلب."
              : "The price a customer or trader sees is taken from a verified rate here, then stored on the request."}
          </p>
        </div>
      </header>
      <ShippingGuide ar={ar} />
      <ShippingSubnav locale={locale} />
      {children}
    </section>
  );
}
