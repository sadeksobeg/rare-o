import { ReturnsSubnav } from "@/components/admin/returns/returns-subnav";
import { getRequestDictionary } from "@/lib/i18n/server";
import type { CSSProperties } from "react";

export default async function ReturnsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { locale, dict } = await getRequestDictionary();
  const ar = locale === "ar";

  const chromeVars = {
    "--returns-purple-50": "#f5f2ff",
    "--returns-purple-100": "#ebe4ff",
    "--returns-purple-200": "#d4c7ff",
    "--returns-purple-300": "#b5a6ff",
    "--returns-purple-400": "#8f7aff",
    "--returns-purple-500": "#7c5cff",
    "--returns-purple-600": "#6540e8",
    "--returns-purple-700": "#4b2fd6",
    "--returns-purple-800": "#3a24a8",
    "--returns-purple-900": "#2a1a78",
    "--returns-champagne": "#c9a86a",
    "--returns-ivory": "#f7f1e6",
  } as CSSProperties;

  return (
    <div className="space-y-4" style={chromeVars}>
      <header className="space-y-1">
        <h1 className="text-xl font-medium text-[color:var(--rad-tx)]">
          {dict.admin.returns}
        </h1>
        <p className="max-w-2xl text-sm text-[color:var(--rad-tx2)]">
          {ar
            ? "عناية ما بعد التسليم: نظرة عامة، قائمة عمل، وتفاصيل القرار — دون المساس بمنطق الطلبات والدفع."
            : "Aftercare: overview, work queue, and decision detail — without touching order or payment logic."}
        </p>
      </header>
      <ReturnsSubnav locale={locale} />
      {children}
    </div>
  );
}
