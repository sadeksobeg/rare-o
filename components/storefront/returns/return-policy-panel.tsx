"use client";

import Link from "next/link";
import { useId, useState } from "react";

import {
  AssuranceReveal,
  AssuranceSeal,
} from "@/components/storefront/returns/assurance-seal";
import { ReturnsWaHandoffForm } from "@/components/storefront/returns/returns-wa-handoff";
import { href } from "@/lib/href";
import type { Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { pickReturnCopy } from "@/lib/returns/policy";
import type { ReturnPolicyCopy } from "@/lib/returns/types";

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
  const t = dict.returns;
  const text = pickReturnCopy(copy, locale);
  const panelId = useId();
  const [revealed, setRevealed] = useState(false);
  const [formOpen, setFormOpen] = useState(false);

  const softLine = productExcluded
    ? t.excludedTitle
    : changeOfMindEligible
      ? undefined
      : t.noChangeOfMind;

  return (
    <section
      className="ro-pc-returns ro-story-dark"
      aria-labelledby="piece-assurance"
    >
      <div className="ro-pc-returns__in">
        <h2 id="piece-assurance" className="sr-only">
          {t.aftercareTitle}
        </h2>

        <AssuranceSeal
          mark={t.assuranceMark}
          hint={t.assuranceHint}
          openLabel={t.assuranceOpen}
          closeLabel={t.assuranceClose}
          open={revealed}
          onToggle={() => {
            setRevealed((v) => !v);
            if (revealed) setFormOpen(false);
          }}
          days={changeOfMindEligible ? windowDays : null}
          daysUnit={changeOfMindEligible ? t.daysBadge : undefined}
          softLine={softLine}
        />

        <AssuranceReveal open={revealed}>
          <div className="ro-pc-returns__grid" id={panelId}>
            <article className="ro-pc-returns__card">
              <h3>{t.defectTitle}</h3>
              <p>{text.defectCover}</p>
            </article>
            <article className="ro-pc-returns__card">
              <h3>{t.changeOfMindTitle}</h3>
              <p>{text.changeOfMind}</p>
            </article>
            <article className="ro-pc-returns__card">
              <h3>{t.remedyTitle}</h3>
              <p>{text.remedy}</p>
            </article>
            <details className="ro-pc-returns__card">
              <summary>{t.conditionTitle}</summary>
              <p>{text.condition}</p>
            </details>
            <details className="ro-pc-returns__card">
              <summary>{t.packagingTitle}</summary>
              <p>{text.packaging}</p>
            </details>
            <details className="ro-pc-returns__card">
              <summary>{t.accessoriesTitle}</summary>
              <p>{text.accessories}</p>
            </details>
            <details className="ro-pc-returns__card">
              <summary>{t.shippingTitle}</summary>
              <p>{text.returnShipping}</p>
            </details>
            <details className="ro-pc-returns__card">
              <summary>{t.slaTitle}</summary>
              <p>
                {text.responseSla}{" "}
                <bdi dir="ltr">({copy.responseSlaDays}d)</bdi>
              </p>
            </details>
            <details className="ro-pc-returns__card">
              <summary>{t.misuseTitle}</summary>
              <p>{text.misuse}</p>
            </details>
            <details className="ro-pc-returns__card">
              <summary>{t.expertTitle}</summary>
              <p>{text.expert}</p>
            </details>
            <details className="ro-pc-returns__card">
              <summary>{t.forceMajeureTitle}</summary>
              <p>{text.forceMajeure}</p>
            </details>
          </div>

          <p className="ro-pc-returns__note">{text.note}</p>
          <p className="ro-pc-returns__note" role="note">
            {t.legalRightsNote}
          </p>

          <div className="ro-pc-returns__actions">
            <button
              type="button"
              className="ro-pc-returns__cta"
              onClick={() => {
                setFormOpen((v) => !v);
              }}
            >
              {t.waHandoffCta}
            </button>
            <Link
              href={href("/returns", locale)}
              className="ro-pc-returns__link"
              prefetch={false}
            >
              {t.learnMore}
            </Link>
          </div>

          {formOpen ? (
            <div className="ro-pc-returns__form-wrap">
              <p className="ro-pc-returns__form-title">
                {t.waHandoffTitle}
                <span className="sr-only"> — {productName}</span>
              </p>
              <p className="ro-pc-returns__note">{t.waHandoffLead}</p>
              <ReturnsWaHandoffForm
                locale={locale}
                dict={dict}
                productName={productName}
                productSlug={productSlug}
                defaultIntent={changeOfMindEligible ? "CHANGE_OF_MIND" : "DEFECT"}
                compact
              />
            </div>
          ) : null}
        </AssuranceReveal>
      </div>
    </section>
  );
}
