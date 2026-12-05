import { ReturnsSubnav } from "@/components/admin/returns/returns-subnav";
import { getRequestDictionary } from "@/lib/i18n/server";

export default async function ReturnsLayout({ children }: { children: React.ReactNode }) {
  const { locale, dict } = await getRequestDictionary();
  return (
    <div className="space-y-2">
      <h1 className="text-xl font-medium text-[color:var(--rad-tx)]">{dict.admin.returns}</h1>
      <ReturnsSubnav locale={locale} />
      {children}
    </div>
  );
}
