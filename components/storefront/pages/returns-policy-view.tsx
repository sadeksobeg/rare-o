"use client";

import Link from "next/link";
import { useState } from "react";
import {
  Camera,
  ClipboardCheck,
  PackageOpen,
  Scale,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { PageStage } from "@/components/storefront/page-stage";
import {
  AssuranceReveal,
  AssuranceSeal,
} from "@/components/storefront/returns/assurance-seal";
import { href } from "@/lib/href";
import type { Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import type { ReturnTierView } from "@/lib/returns/types";

type Picked = {
  intro: string;
  defectCover: string;
  changeOfMind: string;
  remedy: string;
  condition: string;
  packaging: string;
  accessories: string;
  returnShipping: string;
  responseSla: string;
  misuse: string;
  expert: string;
  forceMajeure: string;
  note: string;
};

function tierRange(tier: ReturnTierView, locale: Locale): string {
  if (tier.maxUsd == null) {
    return locale === "ar" ? `${tier.minUsd}$ فأكثر` : `$${tier.minUsd}+`;
  }
  return locale === "ar"
    ? `${tier.minUsd}–${tier.maxUsd}$`
    : `$${tier.minUsd}–${tier.maxUsd}`;
}

export function ReturnsPolicyView({
  locale,
  dict,
  text,
  tiers,
  responseSlaDays,
  enabled,
}: {
  locale: Locale;
  dict: Dictionary;
  text: Picked;
  tiers: ReturnTierView[];
  responseSlaDays: number;
  enabled: boolean;
}) {
  const ar = locale === "ar";
  const t = dict.returns;
  const [open, setOpen] = useState(false);
  const activeTiers = [...tiers]
    .filter((tier) => tier.active)
    .sort((a, b) => a.sortOrder - b.sortOrder || a.minUsd - b.minUsd);

  if (!enabled) {
    return (
      <div className="space-y-10 md:space-y-14">
        <PageStage
          locale={locale}
          mark="knot"
          eyebrow={t.assuranceMark}
          title={t.aftercareTitle}
          body={
            ar
              ? "ختم العناية غير مفعّل حالياً. التفاصيل تُتفق عند تأكيد الطلب."
              : "The care seal is not active yet. Details are agreed when the request is confirmed."
          }
        >
          <Link
            href={href("/terms", locale)}
            className="ro-returns-page__ghost-link"
            prefetch={false}
          >
            {ar ? "الشروط والأحكام" : "Terms & conditions"}
          </Link>
        </PageStage>
      </div>
    );
  }

  const steps = ar
    ? [
        {
          icon: PackageOpen,
          t: "استلم وافحص",
          d: "افتح القطعة بقدر الفحص اللازم. إن وجدت تلفاً صوّر القطعة والتغليف فوراً.",
        },
        {
          icon: ClipboardCheck,
          t: "أرسل الطلب",
          d: "من صفحة المنتج: رقم الطلب ورقم الهاتف المسجّل.",
        },
        {
          icon: Camera,
          t: "أرفق الدليل",
          d: "صور واضحة ضرورية للتلف أو عدم المطابقة. لتغيير الرأي تأكد من الحالة الأصلية.",
        },
        {
          icon: ShieldCheck,
          t: "نرد ونفحص",
          d: `نرد خلال ${responseSlaDays} أيام عمل، ونفحص القطعة عند وصولها خلال المهلة نفسها.`,
        },
      ]
    : [
        {
          icon: PackageOpen,
          t: "Receive & inspect",
          d: "Open only as needed to verify the piece. For damage, photograph the piece and packaging at once.",
        },
        {
          icon: ClipboardCheck,
          t: "Submit the request",
          d: "From the product page: retail order number and the phone registered on the order.",
        },
        {
          icon: Camera,
          t: "Attach proof",
          d: "Clear photos matter for damage or not-as-described. For change-of-mind, keep original condition.",
        },
        {
          icon: ShieldCheck,
          t: "We reply & inspect",
          d: `We respond within ${responseSlaDays} business days, and inspect within the same window after arrival.`,
        },
      ];

  const detailCards: Array<{ title: string; body: string }> = [
    { title: t.conditionTitle, body: text.condition },
    { title: t.packagingTitle, body: text.packaging },
    { title: t.accessoriesTitle, body: text.accessories },
    { title: t.shippingTitle, body: text.returnShipping },
    { title: t.slaTitle, body: `${text.responseSla} (${responseSlaDays}d)` },
    { title: t.misuseTitle, body: text.misuse },
    { title: t.expertTitle, body: text.expert },
    { title: t.forceMajeureTitle, body: text.forceMajeure },
  ];

  return (
    <div className="space-y-0">
      <PageStage
        locale={locale}
        mark="knot"
        index="04"
        eyebrow={t.assuranceMark}
        title={t.aftercareTitle}
        body={t.aftercareLead}
      >
        <div className="ro-returns-page__seal-stage">
          <AssuranceSeal
            mark={t.assuranceMark}
            hint={t.assuranceHint}
            openLabel={t.assuranceOpen}
            closeLabel={t.assuranceClose}
            open={open}
            onToggle={() => setOpen((v) => !v)}
          />
        </div>
      </PageStage>

      <AssuranceReveal open={open}>
        <section
          className="ro-bleed ro-story-dark ro-returns-page__pillars"
          aria-label={t.aftercareTitle}
        >
          <div className="ro-returns-page__shell">
            <p className="ro-story-kicker">
              {ar ? "غطاءان واضحان" : "Two clear covers"}
            </p>
            <h2 className="ro-returns-page__section-title">
              {ar
                ? "لا التباس بين التلف وتغيير الرأي."
                : "No blur between damage and change of mind."}
            </h2>
            <p className="ro-returns-page__lead">{text.intro}</p>

            <div className="ro-returns-page__pillar-grid">
              <article className="ro-returns-page__pillar ro-returns-page__pillar--always">
                <div className="ro-returns-page__pillar-icon" aria-hidden>
                  <ShieldCheck strokeWidth={1.5} />
                </div>
                <p className="ro-returns-page__pillar-kicker">
                  {ar ? "دائماً" : "Always"}
                </p>
                <h3>{t.defectTitle}</h3>
                <p>{text.defectCover}</p>
              </article>
              <article className="ro-returns-page__pillar ro-returns-page__pillar--tiered">
                <div className="ro-returns-page__pillar-icon" aria-hidden>
                  <Sparkles strokeWidth={1.5} />
                </div>
                <p className="ro-returns-page__pillar-kicker">
                  {ar ? "حسب السعر" : "By paid price"}
                </p>
                <h3>{t.changeOfMindTitle}</h3>
                <p>{text.changeOfMind}</p>
              </article>
            </div>

            <p className="ro-returns-page__legal" role="note">
              {t.legalRightsNote}
            </p>
          </div>
        </section>

        <section
          className="ro-bleed ro-story-dark ro-returns-page__tiers"
          aria-labelledby="returns-tiers"
        >
          <div className="ro-returns-page__shell">
            <p className="ro-story-kicker">{t.tiersTitle}</p>
            <h2 id="returns-tiers" className="ro-returns-page__section-title">
              {ar
                ? "المدة تُقرأ من السعر الذي دفعته."
                : "The window follows the price you paid."}
            </h2>
            <p className="ro-returns-page__lead">
              {ar
                ? "الجدول حي من إعدادات الإدارة. البداية من تأكيد التسليم."
                : "Live from admin settings. The clock starts on confirmed delivery."}
            </p>

            <ol className="ro-returns-page__tier-runway">
              {activeTiers.map((tier, i) => {
                const range = tierRange(tier, locale);
                const label =
                  (ar ? tier.labelAr : tier.labelEn)?.trim() || range;
                const daysLabel =
                  tier.windowDays <= 0
                    ? t.noReturnsBand
                    : t.daysUnit.replace("{n}", String(tier.windowDays));
                return (
                  <li
                    key={tier.id}
                    className="ro-returns-page__tier"
                    style={{ ["--i" as string]: String(i) }}
                  >
                    <div className="ro-returns-page__tier-meta">
                      <span className="ro-returns-page__tier-idx" aria-hidden>
                        <bdi dir="ltr">
                          {String(i + 1).padStart(2, "0")}
                        </bdi>
                      </span>
                      <div>
                        <p className="ro-returns-page__tier-label">{label}</p>
                        {label !== range ? (
                          <p className="ro-returns-page__tier-range">
                            <bdi dir="ltr">{range}</bdi>
                          </p>
                        ) : null}
                      </div>
                    </div>
                    <div
                      className="ro-returns-page__tier-days"
                      aria-label={daysLabel}
                    >
                      {tier.windowDays > 0 ? (
                        <>
                          <bdi dir="ltr">{tier.windowDays}</bdi>
                          <span>{ar ? "يوم" : "days"}</span>
                        </>
                      ) : (
                        <span className="ro-returns-page__tier-zero">
                          {daysLabel}
                        </span>
                      )}
                    </div>
                  </li>
                );
              })}
            </ol>
          </div>
        </section>

        <section
          id="returns-how"
          className="ro-bleed ro-story-dark ro-returns-page__how"
          aria-labelledby="returns-how-title"
        >
          <div className="ro-returns-page__shell">
            <p className="ro-story-kicker">{ar ? "للمشتري" : "For the buyer"}</p>
            <h2 id="returns-how-title" className="ro-returns-page__section-title">
              {ar ? "كيف نعتني بعد التسليم؟" : "How aftercare works"}
            </h2>
            <ol className="ro-returns-page__steps">
              {steps.map((step, i) => {
                const Icon = step.icon;
                return (
                  <li key={step.t} className="ro-returns-page__step">
                    <span className="ro-returns-page__step-n" aria-hidden>
                      <bdi dir="ltr">{String(i + 1).padStart(2, "0")}</bdi>
                    </span>
                    <span className="ro-returns-page__step-icon" aria-hidden>
                      <Icon strokeWidth={1.5} />
                    </span>
                    <div>
                      <h3>{step.t}</h3>
                      <p>{step.d}</p>
                    </div>
                  </li>
                );
              })}
            </ol>
          </div>
        </section>

        <section
          className="ro-bleed ro-story-dark ro-returns-page__details"
          aria-label={t.termsTitle}
        >
          <div className="ro-returns-page__shell">
            <div className="ro-returns-page__details-head">
              <div>
                <p className="ro-story-kicker">{t.remedyTitle}</p>
                <h2 className="ro-returns-page__section-title">
                  {ar ? "ما يحدث بعد القبول." : "What happens after acceptance."}
                </h2>
                <p className="ro-returns-page__lead">{text.remedy}</p>
              </div>
              <div className="ro-returns-page__seal" aria-hidden>
                <Scale strokeWidth={1.25} />
              </div>
            </div>

            <div className="ro-returns-page__detail-grid">
              {detailCards.map((card) => (
                <details key={card.title} className="ro-returns-page__detail">
                  <summary>{card.title}</summary>
                  <p>{card.body}</p>
                </details>
              ))}
            </div>

            <p className="ro-returns-page__note">{text.note}</p>

            <div className="ro-returns-page__foot">
              <Link
                href={href("/terms", locale)}
                className="ro-returns-page__ghost-link"
                prefetch={false}
              >
                {ar ? "الشروط والأحكام" : "Terms & conditions"}
              </Link>
              <Link
                href={href("/catalog", locale)}
                className="ro-returns-page__cta"
                prefetch={false}
              >
                {ar ? "العودة إلى الكتالوج" : "Back to the catalog"}
              </Link>
            </div>
          </div>
        </section>
      </AssuranceReveal>
    </div>
  );
}
