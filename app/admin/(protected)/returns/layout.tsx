import { ReturnsSubnav } from "@/components/admin/returns/returns-subnav";
import { getRequestDictionary } from "@/lib/i18n/server";

export default async function ReturnsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { locale, dict } = await getRequestDictionary();
  const ar = locale === "ar";

  return (
    <div className="space-y-4">
      <header className="space-y-1">
        <h1 className="text-xl font-medium text-[color:var(--rad-tx)]">
          {dict.admin.returns}
        </h1>
        <p className="max-w-2xl text-sm text-[color:var(--rad-tx2)]">
          {ar
            ? "عناية ما بعد التسليم: طلبات العملاء، حالات المراجعة، وإعداد ختم العناية والطبقات."
            : "Aftercare: customer requests, review states, and the care-seal policy with tiers."}
        </p>
      </header>
      <ReturnsSubnav locale={locale} />
      {children}
    </div>
  );
}
