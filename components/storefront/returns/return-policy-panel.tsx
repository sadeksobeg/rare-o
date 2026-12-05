"use client";

import Link from "next/link";
import { useId, useState, useTransition } from "react";
import { createReturnRequestAction } from "@/app/returns-actions";
import {
  AssuranceReveal,
  AssuranceSeal,
} from "@/components/storefront/returns/assurance-seal";
import { href } from "@/lib/href";
import type { Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { pickReturnCopy } from "@/lib/returns/policy";
import type { ReturnPolicyCopy } from "@/lib/returns/types";

function mapError(code: string, t: Dictionary["returns"]): string {
  switch (code) {
    case "ORDER_VERIFY_FAILED":
    case "ORDER_NOT_FOUND":
    case "ORDER_MISMATCH":
    case "NOT_ON_ORDER":
      return t.errVerify;
    case "DELIVERY_PENDING":
      return t.errDelivery;
    case "WINDOW_EXPIRED":
      return t.errWindow;
    case "RATE_LIMIT":
      return t.errRate;
    case "CHANGE_OF_MIND_UNAVAILABLE":
    case "PRODUCT_EXCLUDED":
      return t.noChangeOfMind;
    default:
      return t.errGeneric;
  }
}

export function ReturnPolicyPanel({
  productId,
  productName,
  windowDays,
  changeOfMindEligible,
  productExcluded,
  copy,
  locale,
  dict,
}: {
  productId: string;
  productName: string;
  windowDays: number;
  changeOfMindEligible: boolean;
  productExcluded: boolean;
  copy: ReturnPolicyCopy;
  locale: Locale;
  dict: Dictionary;
}) {
  const t = dict.returns;
  const text = pickReturnCopy(copy, locale);
  const panelId = useId();
  const [revealed, setRevealed] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<{
    reference: string;
    deepLink: string | null;
  } | null>(null);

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
                setError(null);
              }}
            >
              {t.requestCta}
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
              {done ? (
                <div className="ro-pc-returns__success" role="status">
                  <h3>{t.successTitle}</h3>
                  <p>{t.successBody}</p>
                  <p>
                    {t.referenceLabel}:{" "}
                    <bdi dir="ltr" className="rad-mono">
                      {done.reference}
                    </bdi>
                  </p>
                  {done.deepLink ? (
                    <a
                      className="ro-pc-returns__cta"
                      href={done.deepLink}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {t.openWhatsApp}
                    </a>
                  ) : null}
                </div>
              ) : (
                <form
                  className="ro-pc-returns__form"
                  onSubmit={(e) => {
                    e.preventDefault();
                    const fd = new FormData(e.currentTarget);
                    fd.set("productId", productId);
                    fd.set("locale", locale);
                    setError(null);
                    start(async () => {
                      const res = await createReturnRequestAction(fd);
                      if (!res.ok) {
                        setError(mapError(res.error, t));
                        return;
                      }
                      setDone({
                        reference: res.reference || "",
                        deepLink: res.deepLink ?? null,
                      });
                    });
                  }}
                >
                  <p className="ro-pc-returns__form-title">
                    {t.formTitle}
                    <span className="sr-only"> — {productName}</span>
                  </p>
                  <label>
                    {t.orderReference}
                    <input
                      name="orderReference"
                      required
                      autoComplete="off"
                      dir="ltr"
                      maxLength={40}
                      placeholder="RO-2026-…"
                    />
                  </label>
                  <label>
                    {t.name}
                    <input
                      name="customerName"
                      required
                      autoComplete="name"
                      maxLength={120}
                    />
                  </label>
                  <label>
                    {t.phone}
                    <input
                      name="customerPhone"
                      required
                      autoComplete="tel"
                      inputMode="tel"
                      dir="ltr"
                      maxLength={32}
                    />
                  </label>
                  <label>
                    {t.email}
                    <input
                      name="customerEmail"
                      type="email"
                      autoComplete="email"
                      dir="ltr"
                      maxLength={120}
                    />
                  </label>
                  <label>
                    {t.claimKind}
                    <select name="claimKind" defaultValue="DEFECT" required>
                      <option value="DEFECT">{t.claimDefect}</option>
                      <option value="NOT_AS_DESCRIBED">
                        {t.claimNotAsDescribed}
                      </option>
                      {changeOfMindEligible ? (
                        <option value="CHANGE_OF_MIND">
                          {t.claimChangeOfMind}
                        </option>
                      ) : null}
                    </select>
                  </label>
                  <label>
                    {t.reason}
                    <input name="reason" required maxLength={200} />
                  </label>
                  <label>
                    {t.detail}
                    <textarea name="detail" rows={3} maxLength={2000} />
                  </label>
                  <label>
                    {t.photos}
                    <input
                      name="photos"
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      multiple
                    />
                  </label>
                  <label className="ro-pc-returns__check">
                    <input type="checkbox" name="conditionOk" value="1" />
                    {t.confirmCondition}
                  </label>
                  <label className="ro-pc-returns__check">
                    <input type="checkbox" name="packagingOk" value="1" />
                    {t.confirmPackaging}
                  </label>
                  <label className="ro-pc-returns__check">
                    <input type="checkbox" name="accessoriesOk" value="1" />
                    {t.confirmAccessories}
                  </label>
                  {error ? (
                    <p role="alert" className="ro-pc-returns__error">
                      {error}
                    </p>
                  ) : null}
                  <button
                    type="submit"
                    className="ro-pc-returns__cta"
                    disabled={pending}
                  >
                    {pending ? t.submitting : t.submit}
                  </button>
                </form>
              )}
            </div>
          ) : null}
        </AssuranceReveal>
      </div>
    </section>
  );
}
