"use client";

import Link from "next/link";
import {
  ArrowUpLeft,
  ArrowUpRight,
  ChevronDown,
  MessageCircle,
  Package,
  RefreshCcw,
  ShieldCheck,
} from "lucide-react";
import { useId, useState } from "react";

import { ReturnsWaHandoffForm } from "@/components/storefront/returns/returns-wa-handoff";
import { href } from "@/lib/href";
import type { Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { arDays, defectDaysFromCopy, payerLabel } from "@/lib/returns/copy-helpers";
import { pickReturnCopy } from "@/lib/returns/policy";
import type { ReturnPolicyCopy } from "@/lib/returns/types";

/**
 * Returns & exchanges on a piece page: one headline that says what applies to
 * THIS piece, three plain facts, the full terms behind one disclosure, and the
 * WhatsApp start form inline. Wording comes from the published policy copy.
 */
export function ReturnPolicyPanel({
  productId,
  productName,
  windowDays,
  changeOfMindEligible,
  productExcluded,
  copy,
  locale,
  dict,
  productSlug,
}: {
  productId: string;
  productName: string;
  windowDays: number;
  changeOfMindEligible: boolean;
  productExcluded: boolean;
  copy: ReturnPolicyCopy;
  locale: Locale;
  dict: Dictionary;
  productSlug?: string;
}) {
  void productId;
  const ar = locale === "ar";
  const t = dict.returns;
  const text = pickReturnCopy(copy, locale);
  const formId = useId();
  const [formOpen, setFormOpen] = useState(false);

  const canChangeMind = changeOfMindEligible && windowDays > 0 && !productExcluded;
  const defectDays = defectDaysFromCopy(text.defectCover);
  const Arrow = ar ? ArrowUpLeft : ArrowUpRight;

  const headline = canChangeMind
    ? ar
      ? `إرجاع خلال ${arDays(windowDays)} من الاستلام`
      : `${windowDays}-day returns from delivery`
    : ar
      ? "مغطّاة إن وصلت تالفة أو غير مطابقة"
      : "Covered if it arrives damaged or not as described";

  const lead = canChangeMind
    ? ar
      ? "إن غيّرت رأيك أعدها بحالتها الأصلية. وإن وصلت تالفة أو مختلفة عن وصفها نصلح الأمر على حسابنا."
      : "Changed your mind? Send it back as it came. If it arrives damaged or not as described, we make it right at our cost."
    : ar
      ? "هذه القطعة لا تُرجَع بتغيير الرأي. لكن إن وصلت تالفة أو مختلفة عن وصفها نستبدلها أو نصلحها أو نرد المبلغ."
      : "This piece cannot be returned for a change of mind. If it arrives damaged or not as described, we replace, repair or refund it.";

  const facts = [
    {
      icon: ShieldCheck,
      title: t.defectTitle,
      value: defectDays
        ? ar
          ? `أبلغنا خلال ${arDays(defectDays)}`
          : `Tell us within ${defectDays} days`
        : ar
          ? "أبلغنا فور الاستلام"
          : "Tell us on arrival",
      note: ar ? "شحن الإرجاع علينا" : "Return shipping on us",
      tone: "always" as const,
    },
    {
      icon: RefreshCcw,
      title: t.changeOfMindTitle,
      value: canChangeMind
        ? ar
          ? `خلال ${arDays(windowDays)}`
          : `Within ${windowDays} days`
        : ar
          ? "غير متاح لهذه القطعة"
          : "Not for this piece",
      note: canChangeMind
        ? ar
          ? `بحالتها الأصلية · الشحن ${payerLabel(copy.returnShippingPayer, true)}`
          : `As it came · shipping ${payerLabel(copy.returnShippingPayer, false).toLowerCase()}`
        : ar
          ? "التلف وعدم المطابقة مغطّيان دائماً"
          : "Damage and not-as-described stay covered",
      tone: canChangeMind ? ("open" as const) : ("off" as const),
    },
    {
      icon: Package,
      title: ar ? "ما تحصل عليه" : "What you get",
      value: ar ? "استبدال، إصلاح أو استرداد" : "Replace, repair or refund",
      note: ar
        ? `نرد على طلبك خلال ${arDays(copy.responseSlaDays)} عمل`
        : `We reply within ${copy.responseSlaDays} business days`,
      tone: "open" as const,
    },
  ];

  const terms = [
    { title: t.defectTitle, body: text.defectCover },
    { title: t.changeOfMindTitle, body: text.changeOfMind },
    { title: t.remedyTitle, body: text.remedy },
    { title: t.conditionTitle, body: text.condition },
    { title: t.packagingTitle, body: text.packaging },
    { title: t.accessoriesTitle, body: text.accessories },
    { title: t.shippingTitle, body: text.returnShipping },
    { title: t.slaTitle, body: text.responseSla },
    { title: t.misuseTitle, body: text.misuse },
    { title: t.expertTitle, body: text.expert },
    { title: t.forceMajeureTitle, body: text.forceMajeure },
  ].filter((row) => row.body?.trim());

  return (
    <section className="ro-pc-returns ro-story-dark ro-pp" aria-labelledby="piece-assurance">
      <div className="ro-pc-returns__in ro-pp__in">
        <header className="ro-pp__head">
          <div className="ro-pp__titles">
            <p className="ro-pp__eyebrow">{t.title}</p>
            <h2 id="piece-assurance" className="ro-pp__title">
              {headline}
            </h2>
            <p className="ro-pp__lead">{lead}</p>
          </div>
          <div className="ro-pp__actions">
            <button
              type="button"
              className="ro-pc-returns__cta ro-pp__cta"
              aria-expanded={formOpen}
              aria-controls={formId}
              onClick={() => setFormOpen((v) => !v)}
            >
              <MessageCircle strokeWidth={1.5} className="size-4" aria-hidden />
              {t.waHandoffTitle}
            </button>
            <Link href={href("/returns", locale)} className="ro-pp__link" prefetch={false}>
              {t.learnMore}
              <Arrow strokeWidth={1.5} className="size-4" aria-hidden />
            </Link>
          </div>
        </header>

        <ul className="ro-pp__facts">
          {facts.map((f) => (
            <li key={f.title} className={`ro-pp__fact ro-pp__fact--${f.tone}`}>
              <f.icon strokeWidth={1.5} className="ro-pp__icon" aria-hidden />
              <p className="ro-pp__fact-title">{f.title}</p>
              <p className="ro-pp__fact-value">{f.value}</p>
              <p className="ro-pp__fact-note">{f.note}</p>
            </li>
          ))}
        </ul>

        <div id={formId} hidden={!formOpen} className="ro-pp__form">
          {formOpen ? (
            <>
              <p className="ro-pp__form-title">
                {t.waHandoffTitle}
                <span className="sr-only"> — {productName}</span>
              </p>
              <p className="ro-pp__form-lead">{t.waHandoffLead}</p>
              <ReturnsWaHandoffForm
                locale={locale}
                dict={dict}
                productName={productName}
                productSlug={productSlug}
                defaultIntent={canChangeMind ? "CHANGE_OF_MIND" : "DEFECT"}
                compact
              />
            </>
          ) : null}
        </div>

        <details className="ro-pp__terms">
          <summary>
            <span>{ar ? "الشروط كاملة" : "Full terms"}</span>
            <ChevronDown strokeWidth={1.5} className="size-4" aria-hidden />
          </summary>
          <dl className="ro-pp__dl">
            {terms.map((row) => (
              <div key={row.title}>
                <dt>{row.title}</dt>
                <dd>{row.body}</dd>
              </div>
            ))}
          </dl>
          {text.note?.trim() ? <p className="ro-pp__fine">{text.note}</p> : null}
          <p className="ro-pp__fine" role="note">
            {t.legalRightsNote}
          </p>
        </details>
      </div>
    </section>
  );
}
