"use client";

import Link from "next/link";
import {
  Check,
  ChevronDown,
  MessageCircle,
  Package,
  ScanSearch,
  ShieldCheck,
  Truck,
} from "lucide-react";

import { PageStage } from "@/components/storefront/page-stage";
import { ReturnsWaHandoffForm } from "@/components/storefront/returns/returns-wa-handoff";
import { StickyCtaBar } from "@/components/storefront/sticky-cta-bar";
import { href } from "@/lib/href";
import type { Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import type { pickReturnCopy } from "@/lib/returns/policy";
import type { ReturnShippingPayer, ReturnTierView } from "@/lib/returns/types";

type Picked = ReturnType<typeof pickReturnCopy>;

const START_ID = "start-return";

function tierRange(tier: ReturnTierView, locale: Locale): string {
  if (tier.maxUsd == null) {
    return locale === "ar" ? `${tier.minUsd}$ فأكثر` : `$${tier.minUsd}+`;
  }
  return locale === "ar"
    ? `${tier.minUsd}–${tier.maxUsd}$`
    : `$${tier.minUsd}–$${tier.maxUsd}`;
}

/** Arabic day count: يوم واحد، يومان، 3–10 أيام، 11+ يوماً. */
function arDays(n: number): string {
  if (n === 1) return "يوم واحد";
  if (n === 2) return "يومان";
  if (n >= 3 && n <= 10) return `${n} أيام`;
  return `${n} يوماً`;
}

/** Unit word only, for a big numeral set apart from its unit. */
function arUnit(n: number): string {
  if (n === 1) return "يوم";
  if (n === 2) return "يومان";
  if (n >= 3 && n <= 10) return "أيام";
  return "يوماً";
}

function days(n: number, ar: boolean): string {
  return ar ? arDays(n) : `${n} day${n === 1 ? "" : "s"}`;
}

function payerLabel(payer: ReturnShippingPayer, ar: boolean): string {
  switch (payer) {
    case "merchant":
      return ar ? "علينا" : "On us";
    case "shared":
      return ar ? "مناصفة بيننا" : "Shared between us";
    default:
      return ar ? "عليك، بشحن مؤمَّن" : "On you, insured";
  }
}

/** First "N days" in the published defect text, so the summary never drifts from it. */
function defectDaysFromCopy(text: string): number | null {
  const m = text.match(/(\d{1,2})\s*(?:أيام|يوماً|يوم|days?)/);
  if (!m) return null;
  const n = Number(m[1]);
  return Number.isFinite(n) && n > 0 ? n : null;
}

export function ReturnsV2View({
  locale,
  dict,
  text,
  tiers,
  responseSlaDays,
  shippingPayer,
  enabled,
}: {
  locale: Locale;
  dict: Dictionary;
  text: Picked;
  tiers: ReturnTierView[];
  responseSlaDays: number;
  shippingPayer: ReturnShippingPayer;
  enabled: boolean;
}) {
  const ar = locale === "ar";
  const t = dict.returns;
  const activeTiers = [...tiers]
    .filter((tier) => tier.active)
    .sort((a, b) => a.sortOrder - b.sortOrder || a.minUsd - b.minUsd);

  if (!enabled) {
    return (
      <div className="space-y-10">
        <PageStage
          locale={locale}
          mark="knot"
          image="/story/photos/trunk-lock.webp"
          className="ro-rt-stage"
          eyebrow={t.title}
          title={ar ? "سياسة الإرجاع قيد التجهيز" : "Our return policy is on its way"}
          body={
            ar
              ? "إن كان لديك سؤال عن قطعة وصلتك، راسلنا عبر صفحة التواصل."
              : "If you have a question about a piece you received, reach us from the contact page."
          }
        >
          <Link
            href={href("/contact", locale)}
            className="ro-returns-page__ghost-link"
            prefetch={false}
          >
            {ar ? "تواصل معنا" : "Contact us"}
          </Link>
        </PageStage>
      </div>
    );
  }

  const windowTier = activeTiers
    .filter((tier) => tier.windowDays > 0)
    .sort((a, b) => a.minUsd - b.minUsd)[0];
  const comDays = windowTier?.windowDays ?? 0;
  const comFrom = windowTier?.minUsd ?? null;
  const defectDays = defectDaysFromCopy(text.defectCover);

  const facts = [
    comDays > 0
      ? {
          big: String(comDays),
          unit: ar ? arUnit(comDays) : "days",
          label:
            comFrom && comFrom > 0
              ? ar
                ? `لإرجاع القطع من ${comFrom}$ إن غيّرت رأيك`
                : `to return pieces from $${comFrom} if you change your mind`
              : ar
                ? "لإرجاع القطعة إن غيّرت رأيك"
                : "to return a piece if you change your mind",
        }
      : null,
    defectDays
      ? {
          big: String(defectDays),
          unit: ar ? arUnit(defectDays) : "days",
          label: ar
            ? "للإبلاغ عن قطعة تالفة أو غير مطابقة — وشحن الإرجاع علينا"
            : "to report a damaged or not-as-described piece — return shipping on us",
        }
      : null,
    {
      big: String(responseSlaDays),
      unit: ar ? `${arUnit(responseSlaDays)} عمل` : "business days",
      label: ar ? "لنرد على طلبك" : "for us to reply to your request",
    },
  ].filter(Boolean) as { big: string; unit: string; label: string }[];

  const steps = [
    {
      icon: MessageCircle,
      title: ar ? "راسلنا عبر واتساب" : "Message us on WhatsApp",
      body: ar
        ? "من هذه الصفحة برسالة جاهزة. أرسل رقم طلبك، وصوراً واضحة إن كانت القطعة تالفة."
        : "From this page, with a ready message. Send your order number, and clear photos if the piece is damaged.",
    },
    {
      icon: ShieldCheck,
      title: ar ? "نراجع طلبك" : "We review it",
      body: ar
        ? `نرد خلال ${arDays(responseSlaDays)} عمل، ونرسل لك رابط تتبّع خاصاً بطلبك.`
        : `We reply within ${responseSlaDays} business days and send you a private tracking link.`,
    },
    {
      icon: Truck,
      title: ar ? "تشحن القطعة إلينا" : "You ship the piece",
      body: ar
        ? "بعد الموافقة نرسل لك العنوان وتعليمات التغليف. غلّفها جيداً مع كل ملحقاتها."
        : "Once approved we send the address and packing instructions. Pack it well, with every accessory.",
    },
    {
      icon: ScanSearch,
      title: ar ? "نفحصها ونحلّ" : "We inspect and resolve",
      body: ar
        ? "يفحصها خبراؤنا عند وصولها، ثم نستبدلها أو نصلحها أو نرد المبلغ حسب الحالة."
        : "Our experts inspect it on arrival, then we replace, repair or refund as the case requires.",
    },
  ];

  const faqs = ar
    ? [
        {
          q: "متى تبدأ مدة الإرجاع؟",
          a: "من تاريخ تأكيد تسليم القطعة إليك، لا من تاريخ الطلب.",
        },
        {
          q: "هل أحتاج الصندوق الأصلي والملحقات؟",
          a: `${text.packaging} ${text.accessories}`,
        },
        { q: "من يدفع شحن الإرجاع؟", a: text.returnShipping },
        { q: "كيف أسترد المبلغ؟", a: text.remedy },
        {
          q: "كيف أعرف إن كانت قطعتي تُرجَع بتغيير الرأي؟",
          a: "صفحة كل قطعة تذكر ذلك بوضوح تحت «الإرجاع والاستبدال». بعض القطع لا تُرجَع بتغيير الرأي، لكن التلف وعدم المطابقة مغطّيان دائماً.",
        },
      ]
    : [
        {
          q: "When does the return window start?",
          a: "On the date delivery to you is confirmed — not the order date.",
        },
        {
          q: "Do I need the original box and accessories?",
          a: `${text.packaging} ${text.accessories}`,
        },
        { q: "Who pays return shipping?", a: text.returnShipping },
        { q: "How is my money returned?", a: text.remedy },
        {
          q: "How do I know if my piece can be returned for change of mind?",
          a: "Every piece page says so clearly under “Returns & exchanges”. Some pieces cannot be returned for change of mind, but damage and not-as-described are always covered.",
        },
      ];

  const terms = [
    { title: t.conditionTitle, body: text.condition },
    { title: t.misuseTitle, body: text.misuse },
    { title: t.expertTitle, body: text.expert },
    { title: t.forceMajeureTitle, body: text.forceMajeure },
    { title: ar ? "ملاحظات" : "Notes", body: text.note },
  ];

  return (
    <div className="ro-rt">
      <PageStage
        locale={locale}
        mark="knot"
        image="/story/photos/trunk-lock.webp"
        className="ro-rt-stage"
        eyebrow={t.title}
        title={ar ? "قطعتك محمية بعد وصولها" : "Your piece is protected after it arrives"}
        body={
          ar
            ? "إن وصلت تالفة أو مختلفة عن وصفها نصلح الأمر دائماً. وإن غيّرت رأيك، يمكن إرجاع كثير من قطعنا خلال مدة واضحة."
            : "If it arrives damaged or not as described, we always make it right. And if you change your mind, many of our pieces can be returned within a clear window."
        }
      >
        <a href={`#${START_ID}`} className="ro-pc-returns__cta ro-rt-stage__cta">
          <MessageCircle strokeWidth={1.5} className="size-4" aria-hidden />
          {t.waHandoffTitle}
        </a>
      </PageStage>

      {/* Key numbers */}
      <section className="ro-bleed ro-story-dark ro-rt-band" aria-label={ar ? "باختصار" : "In short"}>
        <div className="ro-rt-shell">
          <ul className="ro-rt-facts">
            {facts.map((f) => (
              <li key={f.label} className="ro-rt-fact">
                <p className="ro-rt-fact__num">
                  <bdi dir="ltr">{f.big}</bdi>
                  <span>{f.unit}</span>
                </p>
                <p className="ro-rt-fact__label">{f.label}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* At a glance: the two covers side by side */}
      <section className="ro-bleed ro-story-dark ro-rt-band" aria-labelledby="rt-glance">
        <div className="ro-rt-shell">
          <p className="ro-story-kicker">{ar ? "بنظرة واحدة" : "At a glance"}</p>
          <h2 id="rt-glance" className="ro-rt-h2">
            {ar ? "حالتان، ولكلٍّ منهما قواعد واضحة" : "Two cases, clear rules for each"}
          </h2>
          <p className="ro-rt-lead">{text.intro}</p>

          <div className="ro-rt-covers">
            <article className="ro-rt-cover ro-rt-cover--always">
              <header>
                <ShieldCheck strokeWidth={1.5} className="size-5" aria-hidden />
                <h3>{t.defectTitle}</h3>
                <p className="ro-rt-cover__tag">{ar ? "مغطّى دائماً" : "Always covered"}</p>
              </header>
              <dl className="ro-rt-cover__rows">
                <div>
                  <dt>{ar ? "المدة" : "Window"}</dt>
                  <dd>
                    {defectDays
                      ? ar
                        ? `أبلغنا خلال ${arDays(defectDays)} من الاستلام`
                        : `Tell us within ${defectDays} days of delivery`
                      : ar
                        ? "أبلغنا فور الاستلام"
                        : "Tell us as soon as it arrives"}
                  </dd>
                </div>
                <div>
                  <dt>{ar ? "شحن الإرجاع" : "Return shipping"}</dt>
                  <dd>{ar ? "علينا" : "On us"}</dd>
                </div>
                <div>
                  <dt>{ar ? "ما تحصل عليه" : "What you get"}</dt>
                  <dd>
                    {ar
                      ? "استبدال أو إصلاح أو استرداد كامل"
                      : "Replacement, repair or a full refund"}
                  </dd>
                </div>
              </dl>
              <details className="ro-rt-more">
                <summary>
                  {ar ? "النص الكامل" : "Full wording"}
                  <ChevronDown strokeWidth={1.5} className="size-4" aria-hidden />
                </summary>
                <p>{text.defectCover}</p>
              </details>
            </article>

            <article className="ro-rt-cover">
              <header>
                <Package strokeWidth={1.5} className="size-5" aria-hidden />
                <h3>{t.changeOfMindTitle}</h3>
                <p className="ro-rt-cover__tag">
                  {ar ? "حسب السعر والقطعة" : "Depends on price and piece"}
                </p>
              </header>
              <dl className="ro-rt-cover__rows">
                <div>
                  <dt>{ar ? "المدة" : "Window"}</dt>
                  <dd>
                    {comDays > 0
                      ? ar
                        ? `${arDays(comDays)} من تأكيد التسليم`
                        : `${comDays} days from confirmed delivery`
                      : ar
                        ? "غير متاح حالياً"
                        : "Not offered at the moment"}
                  </dd>
                </div>
                <div>
                  <dt>{ar ? "شحن الإرجاع" : "Return shipping"}</dt>
                  <dd>{payerLabel(shippingPayer, ar)}</dd>
                </div>
                <div>
                  <dt>{ar ? "الشرط" : "Condition"}</dt>
                  <dd>
                    {ar
                      ? "حالتها الأصلية، بتغليفها وكل ملحقاتها"
                      : "Original condition, packing and every accessory"}
                  </dd>
                </div>
              </dl>
              <details className="ro-rt-more">
                <summary>
                  {ar ? "النص الكامل" : "Full wording"}
                  <ChevronDown strokeWidth={1.5} className="size-4" aria-hidden />
                </summary>
                <p>{text.changeOfMind}</p>
              </details>
            </article>
          </div>
        </div>
      </section>

      {/* Window by price */}
      {activeTiers.length ? (
        <section className="ro-bleed ro-story-dark ro-rt-band" aria-labelledby="rt-tiers">
          <div className="ro-rt-shell">
            <p className="ro-story-kicker">{t.tiersTitle}</p>
            <h2 id="rt-tiers" className="ro-rt-h2">
              {ar ? "المدة تتبع السعر الذي دفعته" : "The window follows the price you paid"}
            </h2>
            <ol className="ro-rt-tiers">
              {activeTiers.map((tier) => {
                const range = tierRange(tier, locale);
                const label = (ar ? tier.labelAr : tier.labelEn)?.trim() || range;
                return (
                  <li key={tier.id} className="ro-rt-tier">
                    <span className="ro-rt-tier__range">
                      <bdi dir={ar ? "rtl" : "ltr"}>{label}</bdi>
                    </span>
                    <span className="ro-rt-tier__days">
                      {tier.windowDays > 0 ? days(tier.windowDays, ar) : t.noReturnsBand}
                    </span>
                  </li>
                );
              })}
            </ol>
            <p className="ro-rt-note">
              {ar
                ? "بعض القطع لا تُرجَع بتغيير الرأي، كالمصنوعة حسب الطلب أو المنقوشة. تجد ذلك مكتوباً بوضوح في صفحة القطعة نفسها."
                : "Some pieces cannot be returned for change of mind, such as made-to-order or engraved pieces. Each piece page says so clearly."}
            </p>
          </div>
        </section>
      ) : null}

      {/* How it works */}
      <section className="ro-bleed ro-story-dark ro-rt-band" aria-labelledby="rt-how">
        <div className="ro-rt-shell">
          <p className="ro-story-kicker">{ar ? "كيف يجري الإرجاع" : "How it works"}</p>
          <h2 id="rt-how" className="ro-rt-h2">
            {ar ? "أربع خطوات، ونحن معك في كل منها" : "Four steps, with us at each one"}
          </h2>
          <ol className="ro-rt-steps">
            {steps.map((step, i) => (
              <li key={step.title} className="ro-rt-step">
                <div className="ro-rt-step__head">
                  <span className="ro-rt-step__n" aria-hidden>
                    <bdi dir="ltr">{i + 1}</bdi>
                  </span>
                  <step.icon strokeWidth={1.5} className="ro-rt-step__icon" aria-hidden />
                </div>
                <h3>{step.title}</h3>
                <p>{step.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Before you send it back */}
      <section className="ro-bleed ro-story-dark ro-rt-band" aria-labelledby="rt-prep">
        <div className="ro-rt-shell">
          <p className="ro-story-kicker">{ar ? "قبل الإرسال" : "Before you send it"}</p>
          <h2 id="rt-prep" className="ro-rt-h2">
            {ar ? "ما نحتاجه لتصلنا القطعة سالمة" : "What we need so the piece arrives safely"}
          </h2>
          <ul className="ro-rt-checks">
            {[
              { h: t.packagingTitle, p: text.packaging },
              { h: t.accessoriesTitle, p: text.accessories },
              { h: t.shippingTitle, p: text.returnShipping },
              { h: t.remedyTitle, p: text.remedy },
            ].map((row) => (
              <li key={row.h}>
                <Check strokeWidth={1.5} className="ro-rt-checks__icon" aria-hidden />
                <div>
                  <h3>{row.h}</h3>
                  <p>{row.p}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Start */}
      <section
        id={START_ID}
        className="ro-bleed ro-story-dark ro-rt-band ro-rt-start"
        aria-labelledby="rt-start"
      >
        <div className="ro-rt-shell ro-rt-start__grid">
          <div>
            <p className="ro-story-kicker">{ar ? "ابدأ الآن" : "Start now"}</p>
            <h2 id="rt-start" className="ro-rt-h2">
              {t.waHandoffTitle}
            </h2>
            <p className="ro-rt-lead">{t.waHandoffLead}</p>
            <p className="ro-rt-note">{text.responseSla}</p>
          </div>
          <div className="ro-rt-start__card">
            <ReturnsWaHandoffForm locale={locale} dict={dict} />
          </div>
        </div>
      </section>

      {/* FAQ + exact terms */}
      <section className="ro-bleed ro-story-dark ro-rt-band" aria-labelledby="rt-faq">
        <div className="ro-rt-shell">
          <p className="ro-story-kicker">{ar ? "أسئلة شائعة" : "Questions"}</p>
          <h2 id="rt-faq" className="ro-rt-h2">
            {ar ? "إجابات مباشرة" : "Straight answers"}
          </h2>
          <div className="ro-rt-faq">
            {faqs.map((item) => (
              <details key={item.q} className="ro-rt-more ro-rt-faq__item">
                <summary>
                  {item.q}
                  <ChevronDown strokeWidth={1.5} className="size-4" aria-hidden />
                </summary>
                <p>{item.a}</p>
              </details>
            ))}
          </div>

          <h2 className="ro-rt-h3">{t.termsTitle}</h2>
          <div className="ro-rt-faq">
            {terms.map((item) => (
              <details key={item.title} className="ro-rt-more ro-rt-faq__item">
                <summary>
                  {item.title}
                  <ChevronDown strokeWidth={1.5} className="size-4" aria-hidden />
                </summary>
                <p>{item.body}</p>
              </details>
            ))}
          </div>

          <p className="ro-rt-legal" role="note">
            {t.legalRightsNote}
          </p>
        </div>
      </section>

      <StickyCtaBar watchId={START_ID} tone="dark">
        <p className="text-sm">
          {ar ? "وصلتك قطعة وتريد إرجاعها؟" : "Need to return a piece?"}
        </p>
        <a href={`#${START_ID}`} className="ro-pc-returns__cta inline-flex items-center gap-2">
          <MessageCircle strokeWidth={1.5} className="size-4" aria-hidden />
          {ar ? "ابدأ" : "Start"}
        </a>
      </StickyCtaBar>
    </div>
  );
}
