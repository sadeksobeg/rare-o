import { ReturnsSubnav } from "@/components/admin/returns/returns-subnav";
import { getRequestDictionary } from "@/lib/i18n/server";

export default async function ReturnsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { locale, dict } = await getRequestDictionary();

  return (
    <div className="space-y-4">
      <ReturnsSubnav locale={locale} title={dict.admin.returns} />
      {children}
    </div>
  );
}
