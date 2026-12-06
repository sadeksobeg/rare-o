"use client";

import Link from "next/link";
import { useState } from "react";
import {
  ClipboardCheck,
  HelpCircle,
  Package,
  Search,
  ShieldCheck,
} from "lucide-react";

import { EligibilityChecker } from "@/components/storefront/returns/eligibility-checker";
import { TrackReturnPanel } from "@/components/storefront/returns/track-return-panel";
import { PageStage } from "@/components/storefront/page-stage";
import { href } from "@/lib/href";
import type { Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import type { ReturnTierView } from "@/lib/returns/types";

type Picked = {
  intro: string;
  defectCover: string;
  changeOfMind: string;
  remedy: string;
  returnShipping: string;
  responseSla: string;
  note: string;
};

const PROCESS = [
  { id: 1, ar: "طلب", en: "Request" },
  { id: 2, ar: "مراجعة", en: "Review" },
  { id: 3, ar: "شحن", en: "Ship" },
  { id: 4, ar: "فحص", en: "Inspect" },
  { id: 5, ar: "استرداد", en: "Refund" },
] as const;

function tierRange(tier: ReturnTierView, locale: Locale): string {
  if (tier.maxUsd == null) {
    return locale === "ar" ? `${tier.minUsd}$ فأكثر` : `$${tier.minUsd}+`;
  }
  return locale === "ar"
    ? `${tier.minUsd}–${tier.maxUsd}$`
    : `$${tier.minUsd}–$${tier.maxUsd}`;
}

export function ReturnsV2View({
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
  const [tab, setTab] = useState<"check" | "track">("check");
  const activeTiers = [...tiers]
    .filter((tier) => tier.active)
    .sort((a, b) => a.sortOrder - b.sortOrder || a.minUsd - b.minUsd);

  if (!enabled) {
    return (
      <div className="space-y-10">
        <PageStage
          locale={locale}
          mark="knot"
          eyebrow={t.assuranceMark}
          title={t.aftercareTitle}
          body={
            ar
              ? "ختم العناية غير مفعّل حالياً."
              : "The care seal is not active yet."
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

  const faqs = ar
    ? [
        {
          q: "متى تبدأ المدة؟",
          a: "نافذة تغيير الرأي تبدأ من تأكيد التسليم. غطاء التلف خلال أيام من الاستلام كما في السياسة.",
        },
        {
          q: "ماذا عن الصندوق والملحقات؟",
          a: text.returnShipping,
        },
        {
          q: "كيف أبدأ طلباً؟",
          a: "تحقق هنا من الأحقية، ثم افتح صفحة القطعة واستخدم ختم العناية لإرسال الطلب.",
        },
      ]
    : [
        {
          q: "When does the window start?",
          a: "Change-of-mind starts on confirmed delivery. Defect cover is within days of receipt as stated in the policy.",
        },
        {
          q: "What about the box and accessories?",
          a: text.returnShipping,
        },
        {
          q: "How do I start a request?",
          a: "Check eligibility here, then open the piece page and use the care seal to submit.",
        },
      ];

  return (
    <div className="ro-returns-v2">
      <PageStage
        locale={locale}
        mark="knot"
        index="04"
        eyebrow={t.assuranceMark}
        title={ar ? "إرجاع بلا تعقيد" : "Returns, without friction"}
        body={
          ar
            ? "قطعتك محمية: تالفة أو مختلفة عن الوصف نعوّضك دائماً. تحقق من الأحقية أو تتبّع طلباً قائماً."
            : "Your piece is covered: damaged or not as described, we always make it right. Check eligibility or track an open request."
        }
      />

      <section className="ro-bleed ro-story-dark ro-returns-v2__hero-tools">
        <div className="ro-returns-v2__shell">
          <div
            className="ro-returns-v2__tabs"
            role="tablist"
            aria-label={ar ? "أدوات الإرجاع" : "Return tools"}
          >
            <button
              type="button"
              role="tab"
              aria-selected={tab === "check"}
              className={
                tab === "check"
                  ? "ro-returns-v2__tab is-active"
                  : "ro-returns-v2__tab"
              }
              onClick={() => setTab("check")}
            >
              <Search strokeWidth={1.5} className="size-4" aria-hidden />
              {ar ? "فاحص الأحقية" : "Eligibility"}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === "track"}
              className={
                tab === "track"
                  ? "ro-returns-v2__tab is-active"
                  : "ro-returns-v2__tab"
              }
              onClick={() => setTab("track")}
            >
              <ClipboardCheck strokeWidth={1.5} className="size-4" aria-hidden />
              {ar ? "تتبّع الطلب" : "Track"}
            </button>
          </div>

          {tab === "check" ? (
            <EligibilityChecker locale={locale} dict={dict} />
          ) : (
            <TrackReturnPanel locale={locale} dict={dict} />
          )}
        </div>
      </section>

      <section
        className="ro-bleed ro-story-dark ro-returns-v2__process"
        aria-labelledby="returns-process"
      >
        <div className="ro-returns-v2__shell">
          <p className="ro-story-kicker">{ar ? "المسار" : "The path"}</p>
          <h2 id="returns-process" className="ro-returns-page__section-title">
            {ar ? "خمس خطوات واضحة" : "Five clear steps"}
          </h2>
          <ol className="ro-returns-v2__process-list">
            {PROCESS.map((step) => (
              <li key={step.id}>
                <span aria-hidden>
                  <bdi dir="ltr">{step.id}</bdi>
                </span>
                <span>{ar ? step.ar : step.en}</span>
              </li>
            ))}
          </ol>
          <p className="ro-returns-v2__hint">
            {text.responseSla}{" "}
            <bdi dir="ltr">({responseSlaDays}d)</bdi>
          </p>
        </div>
      </section>

      <section
        className="ro-bleed ro-story-dark"
        aria-labelledby="returns-covers"
      >
        <div className="ro-returns-v2__shell">
          <p className="ro-story-kicker">
            {ar ? "غطاءان" : "Two covers"}
          </p>
          <h2 id="returns-covers" className="ro-returns-page__section-title">
            {ar ? "طمأنينة بنظرة" : "Reassurance at a glance"}
          </h2>
          <p className="ro-returns-page__lead">{text.intro}</p>
          <div className="ro-returns-v2__cover-grid ro-returns-v2__cover-grid--wide">
            <article className="ro-returns-v2__cover">
              <ShieldCheck strokeWidth={1.5} className="size-5" aria-hidden />
              <h3>{t.defectTitle}</h3>
              <p>{text.defectCover}</p>
            </article>
            <article className="ro-returns-v2__cover">
              <Package strokeWidth={1.5} className="size-5" aria-hidden />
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
        className="ro-bleed ro-story-dark"
        aria-labelledby="returns-tiers-v2"
      >
        <div className="ro-returns-v2__shell">
          <p className="ro-story-kicker">{t.tiersTitle}</p>
          <h2 id="returns-tiers-v2" className="ro-returns-page__section-title">
            {ar
              ? "المدة تُقرأ من السعر المدفوع"
              : "The window follows paid price"}
          </h2>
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
                      <bdi dir="ltr">{String(i + 1).padStart(2, "0")}</bdi>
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
          <p className="ro-returns-v2__hint">{text.remedy}</p>
        </div>
      </section>

      <section
        className="ro-bleed ro-story-dark ro-returns-v2__faq"
        aria-labelledby="returns-faq"
      >
        <div className="ro-returns-v2__shell">
          <p className="ro-story-kicker">
            <HelpCircle strokeWidth={1.5} className="size-3.5 inline" aria-hidden />{" "}
            {ar ? "أسئلة شائعة" : "FAQ"}
          </p>
          <h2 id="returns-faq" className="ro-returns-page__section-title">
            {ar ? "إجابات سريعة" : "Quick answers"}
          </h2>
          <dl className="ro-returns-v2__faq-list">
            {faqs.map((item) => (
              <div key={item.q} className="ro-returns-v2__faq-item">
                <dt>{item.q}</dt>
                <dd>{item.a}</dd>
              </div>
            ))}
          </dl>
          <p className="ro-returns-v2__hint">{text.note}</p>
        </div>
      </section>
    </div>
  );
}
