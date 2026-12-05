import type { Metadata } from "next";
import Link from "next/link";
import { getRequestDictionary } from "@/lib/i18n/server";
import { href } from "@/lib/href";
import { loadReturnPolicyBundle } from "@/lib/returns/ensure";
import { pickReturnCopy } from "@/lib/returns/policy";
import { storefrontMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const { locale, dict } = await getRequestDictionary();
  const bundle = await loadReturnPolicyBundle();
  if (!bundle.enabled) {
    return storefrontMetadata({
      locale,
      title: dict.returns.title,
      description:
        locale === "ar"
          ? "صفحة سياسة الإرجاع غير متاحة حالياً."
          : "The return policy page is not available yet.",
      path: href("/returns", locale),
    });
  }
  return storefrontMetadata({
    locale,
    title: dict.returns.pageTitle,
    description: dict.returns.pageLead,
    path: href("/returns", locale),
  });
}

export default async function ReturnsPage() {
  const { locale, dict } = await getRequestDictionary();
  const bundle = await loadReturnPolicyBundle();
  const text = pickReturnCopy(bundle.copy, locale);
  const t = dict.returns;

  // When disabled: neutral shell only — no policy body, tiers, or legal review text.
  if (!bundle.enabled) {
    return (
      <main className="ro-pc mx-auto max-w-3xl px-[var(--ro-gutter,1.25rem)] py-12">
        <h1 className="ro-pc-h2 mb-4">{t.title}</h1>
        <p className="max-w-2xl leading-relaxed text-ro-muted">
          {locale === "ar"
            ? "تفاصيل الإرجاع تُتفق معك عند تأكيد الطلب. هذه الصفحة غير مفعّلة حالياً."
            : "Return details are agreed when your request is confirmed. This page is not active yet."}
        </p>
        <p className="mt-10">
          <Link
            href={href("/terms", locale)}
            className="underline underline-offset-4"
            prefetch={false}
          >
            {locale === "ar" ? "الشروط والأحكام" : "Terms & conditions"}
          </Link>
        </p>
      </main>
    );
  }

  return (
    <main className="ro-pc mx-auto max-w-3xl px-[var(--ro-gutter,1.25rem)] py-12">
      <p className="mb-2 text-sm text-ro-muted">{t.title}</p>
      <h1 className="ro-pc-h2 mb-4">{t.pageTitle}</h1>
      <p className="mb-8 max-w-2xl leading-relaxed text-ro-muted">{t.pageLead}</p>
      <p className="mb-8 max-w-2xl text-sm leading-relaxed text-ro-muted" role="note">
        {t.legalRightsNote}
      </p>

      <section className="mb-10 space-y-3">
        <p className="leading-relaxed">{text.intro}</p>
        <p className="leading-relaxed">
          <strong>{t.defectTitle}:</strong> {text.defectCover}
        </p>
        <p className="leading-relaxed">
          <strong>{t.changeOfMindTitle}:</strong> {text.changeOfMind}
        </p>
        <p className="leading-relaxed">{text.remedy}</p>
        <p className="leading-relaxed">{text.condition}</p>
        <p className="leading-relaxed">{text.packaging}</p>
        <p className="leading-relaxed">{text.accessories}</p>
        <p className="leading-relaxed">{text.returnShipping}</p>
        <p className="leading-relaxed">
          {text.responseSla}{" "}
          <bdi dir="ltr">({bundle.copy.responseSlaDays}d)</bdi>
        </p>
        <p className="leading-relaxed">{text.misuse}</p>
        <p className="leading-relaxed">{text.expert}</p>
        <p className="leading-relaxed">{text.forceMajeure}</p>
        <p className="leading-relaxed text-ro-muted">{text.note}</p>
      </section>

      <section aria-labelledby="returns-tiers">
        <h2 id="returns-tiers" className="mb-4 text-xl font-medium">
          {t.tiersTitle}
        </h2>
        <p className="mb-4 text-sm text-ro-muted">
          {locale === "ar"
            ? "الجدول أدناه يُولَّد من إعدادات الإدارة الحالية — إن تغيّرت الطبقات يتغيّر العرض فوراً."
            : "The table below is generated from the live admin tier settings — editing tiers updates this page."}
        </p>
        <ul className="space-y-2">
          {bundle.tiers
            .filter((tier) => tier.active)
            .sort((a, b) => a.sortOrder - b.sortOrder || a.minUsd - b.minUsd)
            .map((tier) => {
              const range =
                tier.maxUsd == null
                  ? locale === "ar"
                    ? `${tier.minUsd}$ فأكثر`
                    : `$${tier.minUsd}+`
                  : locale === "ar"
                    ? `${tier.minUsd}–${tier.maxUsd}$`
                    : `$${tier.minUsd}–${tier.maxUsd}`;
              const label =
                (locale === "ar" ? tier.labelAr : tier.labelEn)?.trim() || range;
              const days =
                tier.windowDays <= 0
                  ? t.noReturnsBand
                  : t.daysUnit.replace("{n}", String(tier.windowDays));
              return (
                <li
                  key={tier.id}
                  className="flex flex-wrap items-baseline justify-between gap-2 border-b border-ro-line/40 py-3"
                >
                  <span>
                    {label}
                    {label !== range ? (
                      <span className="ms-2 text-ro-muted">
                        (<bdi dir="ltr">{range}</bdi>)
                      </span>
                    ) : null}
                  </span>
                  <bdi dir="ltr" className="tabular-nums text-ro-muted">
                    {days}
                  </bdi>
                </li>
              );
            })}
        </ul>
      </section>

      <p className="mt-10">
        <Link href={href("/terms", locale)} className="underline underline-offset-4" prefetch={false}>
          {locale === "ar" ? "الشروط والأحكام" : "Terms & conditions"}
        </Link>
      </p>
    </main>
  );
}
