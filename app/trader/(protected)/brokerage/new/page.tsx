import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { BrokerageNewForm } from "@/components/trader/brokerage-new-form";
import { getRequestDictionary } from "@/lib/i18n/server";

export default async function TraderBrokerageNewPage() {
  const { locale, dict } = await getRequestDictionary();
  const t = dict.trader;

  return (
    <section className="mx-auto w-full max-w-3xl space-y-6">
      <div>
        <Link
          href="/trader/brokerage"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[color:var(--rad-ac)]"
        >
          <ArrowLeft className="size-4 rtl:-scale-x-100" strokeWidth={1.5} aria-hidden />
          {t.brokerage}
        </Link>
        <h1 className="mt-2 text-xl font-semibold text-[color:var(--rad-tx)] sm:text-2xl">
          {t.brokerageWizardTitle}
        </h1>
      </div>
      <BrokerageNewForm locale={locale} labels={t} />
    </section>
  );
}
