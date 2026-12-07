"use client";

import { useEffect, useId, useRef, useState, useTransition } from "react";
import { DossierAnatomy } from "@/components/atelier/dossier-anatomy";
import { DossierPaper } from "@/components/atelier/dossier-paper";
import { DossierSeal } from "@/components/atelier/dossier-seal";
import { pieceChapters } from "@/components/storefront/piece/piece-anatomy";
import { acceptAtelierSpecsAction } from "@/app/atelier-actions";
import { atelierPictureSources } from "@/lib/atelier/srcset";
import type { AtelierJourneyStage, AtelierLocaleLine, AtelierPartNote } from "@/lib/atelier/types";
import type { Piece } from "@/lib/catalog/piece";
import type { PieceCopy } from "@/lib/storefront/piece-copy";
import type { Locale } from "@/lib/i18n/config";

export type DossierViewModel = {
  titleMadeFor: string;
  kicker: string;
  leadLine: string;
  orderReference: string;
  approvedLabel: string;
  deliveryLabel: string;
  approvedValue: string;
  deliveryValue: string;
  briefTitle: string;
  briefLead: string;
  requestedItems: AtelierLocaleLine[];
  workshopNote: string;
  craftsmanSign: string;
  anatomyTitle: string;
  anatomyLead: string;
  specsTitle: string;
  specsLead: string;
  specsVersionLabel: string;
  facePendingLabel: string;
  journeyTitle: string;
  journeyLead: string;
  journey: AtelierJourneyStage[];
  agreementTitle: string;
  agreementLead: string;
  priceLabel: string;
  priceCaption: string;
  paymentTerms: string;
  deliveryTerms: string;
  agreementBody: string;
  returnsHref: string;
  returnsLinkLabel: string;
  legalReviewFlag: string;
  acceptTitle: string;
  acceptLead: string;
  acceptNamePlaceholder: string;
  acceptButton: string;
  acceptedBanner: string;
  acceptSuccessTemplate: string;
  ctaWhatsApp: string;
  whatsappHref: string | null;
  thanks: string;
  sealLabel: string;
  pendingWood: boolean;
  partNotes: Record<string, AtelierPartNote>;
  heroPath: string;
  gallery: string[];
  isPreview?: boolean;
};

function NicheImage({ src, alt }: { src: string; alt: string }) {
  const sources = atelierPictureSources(src);
  return (
    <picture>
      {sources.map((s) => (
        <source key={s.type} type={s.type} srcSet={s.srcSet} />
      ))}
      <img src={src} alt={alt} fetchPriority="high" />
    </picture>
  );
}

export function AtelierPageView({
  locale,
  rtl,
  token,
  vm,
  piece,
  copy,
}: {
  locale: Locale;
  rtl: boolean;
  token: string;
  vm: DossierViewModel;
  piece: Piece;
  copy: PieceCopy;
}) {
  const other: Locale = locale === "ar" ? "en" : "ar";
  const chapters = piece.oud ? pieceChapters(piece, copy) : [];
  const [acceptName, setAcceptName] = useState("");
  const [accepted, setAccepted] = useState(Boolean(vm.acceptedBanner));
  const [acceptMsg, setAcceptMsg] = useState(vm.acceptedBanner);
  const [pending, start] = useTransition();
  const [zoom, setZoom] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);
  const prevFocus = useRef<HTMLElement | null>(null);
  const titleId = useId();

  useEffect(() => {
    if (!zoom) return;
    prevFocus.current = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setZoom(false);
      if (e.key !== "Tab" || !closeRef.current) return;
      e.preventDefault();
      closeRef.current.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      prevFocus.current?.focus?.();
    };
  }, [zoom]);

  const woodGroups = (
    [
      ["measures", copy.measures],
      ["wood", copy.woods],
      ["details", copy.details],
    ] as const
  )
    .map(([g, title]) => ({
      title,
      rows: piece.specs.filter((s) => s.group === g),
    }))
    .filter((g) => g.rows.length);

  const swatch = (key: string) => {
    const map: Record<string, string> = {
      back: "#5c3a22",
      face: "#1a1412",
      fingerboard: "#0d0b0a",
      pegs: "#12100f",
      bridge: "#161412",
    };
    return map[key] ?? "#6b5a4a";
  };

  return (
    <div
      id="main-content"
      className="ro-dossier ro-dossier__enter"
      lang={locale}
      dir={rtl ? "rtl" : "ltr"}
    >
      <header className="ro-dossier__chrome">
        <span className="ro-dossier__logo">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/logo-cream.png" alt="RARE OUD" width={140} height={42} />
        </span>
        <nav className="ro-dossier__lang" aria-label={locale === "ar" ? "اللغة" : "Language"}>
          <a href={`?lang=ar${vm.isPreview ? "&preview=1" : ""}`} aria-current={locale === "ar" ? "true" : undefined}>
            ع
          </a>
          <a href={`?lang=en${vm.isPreview ? "&preview=1" : ""}`} aria-current={locale === "en" ? "true" : undefined}>
            EN
          </a>
        </nav>
      </header>
      {vm.isPreview ? (
        <p className="ro-dossier__preview-banner" role="status">
          {locale === "ar" ? "معاينة إدارة — غير منشورة للعميل" : "Admin preview — not live for the client"}
        </p>
      ) : null}

      <section className="ro-dossier__hero" aria-labelledby={titleId}>
        <div>
          <p className="ro-dossier__kicker">{vm.kicker}</p>
          <h1 id={titleId} className="ro-dossier__title">
            {vm.titleMadeFor}
          </h1>
          <p className="ro-dossier__lead">{vm.leadLine}</p>
          <dl className="ro-dossier__meta-row">
            <div>
              <dt>{locale === "ar" ? "رقم الطلب" : "Order no."}</dt>
              <dd>
                <bdi dir="ltr">{vm.orderReference}</bdi>
              </dd>
            </div>
            <div>
              <dt>{vm.approvedLabel}</dt>
              <dd>{vm.approvedValue}</dd>
            </div>
            <div>
              <dt>{vm.deliveryLabel}</dt>
              <dd>{vm.deliveryValue}</dd>
            </div>
          </dl>
        </div>
        <div className="ro-dossier__niche-wrap">
          <div className="ro-dossier__niche">
            {vm.heroPath ? (
              <button
                type="button"
                className="absolute inset-0 z-[1] cursor-zoom-in border-0 bg-transparent"
                aria-label={copy.open}
                onClick={() => setZoom(true)}
              >
                <span className="sr-only">{copy.open}</span>
              </button>
            ) : null}
            {vm.heroPath ? <NicheImage src={vm.heroPath} alt={piece.name} /> : null}
          </div>
          <DossierSeal label={vm.sealLabel} orderRef={vm.orderReference} />
        </div>
      </section>

      <section className="ro-dossier__section" aria-labelledby="dossier-brief">
        <div className="ro-dossier__section-inner">
          <h2 id="dossier-brief" className="ro-dossier__h2">
            {vm.briefTitle}
          </h2>
          <p className="ro-dossier__support">{vm.briefLead}</p>
          <DossierPaper>
            <ul className="ro-dossier__list">
              {vm.requestedItems.map((it, i) => (
                <li key={i}>{locale === "ar" ? it.ar || it.en : it.en || it.ar}</li>
              ))}
            </ul>
            {vm.workshopNote ? <p className="mt-4 leading-relaxed">{vm.workshopNote}</p> : null}
            {vm.craftsmanSign ? <p className="ro-dossier__sign">{vm.craftsmanSign}</p> : null}
          </DossierPaper>
        </div>
      </section>

      {piece.oud ? (
        <section className="ro-dossier__section" aria-labelledby="dossier-anatomy">
          <div className="ro-dossier__section-inner">
            <h2 id="dossier-anatomy" className="ro-dossier__h2">
              {vm.anatomyTitle}
            </h2>
            <p className="ro-dossier__support">{vm.anatomyLead}</p>
            <DossierAnatomy
              locale={locale}
              params={piece.oud}
              chapters={chapters}
              label={copy.anatomy}
              partNotes={vm.partNotes}
              facePending={vm.pendingWood}
              pendingLabel={vm.facePendingLabel}
            />
          </div>
        </section>
      ) : null}

      <section className="ro-dossier__section" aria-labelledby="dossier-specs">
        <div className="ro-dossier__section-inner">
          <h2 id="dossier-specs" className="ro-dossier__h2">
            {vm.specsTitle}
          </h2>
          <p className="ro-dossier__support">{vm.specsLead}</p>
          <DossierPaper>
            <div className="ro-dossier__specs-meta">
              <span>{vm.specsVersionLabel}</span>
              <span>
                {vm.approvedLabel}: {vm.approvedValue}
              </span>
            </div>
            {woodGroups.map((g) => (
              <div key={g.title} className="mb-4">
                <h3 className="mb-2 font-[family-name:var(--ro-font-display)] text-lg font-medium">
                  {g.title}
                </h3>
                <dl className="grid gap-2 sm:grid-cols-2">
                  {g.rows.map((s) => (
                    <div key={s.key} className="flex justify-between gap-3 border-b border-black/10 py-1.5 text-sm">
                      <dt>
                        {["back", "face", "fingerboard", "pegs", "bridge"].includes(s.key) ? (
                          <span
                            className="ro-dossier__swatch"
                            style={{ background: swatch(s.key) }}
                            aria-hidden
                          />
                        ) : null}
                        {s.label}
                        {s.key === "face" && vm.pendingWood ? (
                          <span className="ro-dossier__chip ms-2">{vm.facePendingLabel}</span>
                        ) : null}
                      </dt>
                      <dd className="font-medium">{s.value}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            ))}
          </DossierPaper>
        </div>
      </section>

      <section className="ro-dossier__section" aria-labelledby="dossier-journey">
        <div className="ro-dossier__section-inner">
          <h2 id="dossier-journey" className="ro-dossier__h2">
            {vm.journeyTitle}
          </h2>
          <p className="ro-dossier__support">{vm.journeyLead}</p>
          <ol className="ro-dossier__journey">
            {vm.journey.map((st) => (
              <li key={st.id}>
                <span className="ro-dossier__dot" data-status={st.status} aria-hidden />
                <div>
                  <p className="m-0 font-[family-name:var(--ro-font-display)] text-lg font-medium text-[color:var(--champ-100)]">
                    {locale === "ar" ? st.titleAr || st.titleEn : st.titleEn || st.titleAr}
                  </p>
                  <p className="m-0 mt-1 text-sm text-[color:var(--dossier-muted)]">
                    {st.etaAt ? (
                      <bdi dir="ltr">{st.etaAt}</bdi>
                    ) : null}
                    {st.etaAt ? " · " : null}
                    {st.status === "done"
                      ? locale === "ar"
                        ? "مكتمل"
                        : "Done"
                      : st.status === "active"
                        ? locale === "ar"
                          ? "جارٍ"
                          : "In progress"
                        : locale === "ar"
                          ? "قادم"
                          : "Upcoming"}
                  </p>
                  {(locale === "ar" ? st.noteAr : st.noteEn) ? (
                    <p className="m-0 mt-1 text-sm text-[color:var(--dossier-muted)]">
                      {locale === "ar" ? st.noteAr : st.noteEn}
                    </p>
                  ) : null}
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="ro-dossier__section" aria-labelledby="dossier-agree">
        <div className="ro-dossier__section-inner">
          <h2 id="dossier-agree" className="ro-dossier__h2">
            {vm.agreementTitle}
          </h2>
          <p className="ro-dossier__support">{vm.agreementLead}</p>
          <DossierPaper>
            <span className="ro-dossier__legal-flag">{vm.legalReviewFlag}</span>
            <p className="m-0 text-sm">{vm.priceCaption}</p>
            <p className="ro-dossier__price">
              <bdi dir="ltr">{vm.priceLabel}</bdi>
            </p>
            <p className="leading-relaxed">{vm.paymentTerms}</p>
            <p className="leading-relaxed">{vm.deliveryTerms}</p>
            <p className="leading-relaxed">{vm.agreementBody}</p>
            <p>
              <a href={vm.returnsHref} className="underline underline-offset-2">
                {vm.returnsLinkLabel}
              </a>
            </p>
            <div className="ro-dossier__accept">
              <h3 className="m-0 font-[family-name:var(--ro-font-display)] text-lg font-medium">
                {vm.acceptTitle}
              </h3>
              <p className="m-0 text-sm text-[color:var(--mauve-700)]">{vm.acceptLead}</p>
              {vm.isPreview ? (
                <p className="m-0 text-sm text-[color:var(--mauve-700)]">
                  {locale === "ar"
                    ? "الاعتماد متاح على الرابط الحي فقط."
                    : "Acceptance is available on the live link only."}
                </p>
              ) : accepted ? (
                <p className="m-0 font-medium text-[color:var(--mauve-800)]">{acceptMsg}</p>
              ) : (
                <>
                  <label className="text-sm">
                    <span className="mb-1 block">{vm.acceptNamePlaceholder}</span>
                    <input
                      value={acceptName}
                      onChange={(e) => setAcceptName(e.target.value)}
                      autoComplete="name"
                    />
                  </label>
                  <button
                    type="button"
                    className="ro-dossier__btn"
                    disabled={pending}
                    onClick={() => {
                      start(async () => {
                        const res = await acceptAtelierSpecsAction(token, acceptName);
                        if (res.ok) {
                          setAccepted(true);
                          const name = acceptName.trim();
                          setAcceptMsg(
                            name
                              ? locale === "ar"
                                ? `تم الاعتماد — ${name} · ${vm.specsVersionLabel}`
                                : `Accepted — ${name} · ${vm.specsVersionLabel}`
                              : vm.acceptSuccessTemplate
                          );
                        }
                      });
                    }}
                  >
                    {vm.acceptButton}
                  </button>
                </>
              )}
            </div>
          </DossierPaper>
        </div>
      </section>

      <footer className="ro-dossier__foot">
        {vm.whatsappHref ? (
          <p className="mb-4">
            <a className="ro-dossier__btn" href={vm.whatsappHref} target="_blank" rel="noopener noreferrer">
              {vm.ctaWhatsApp}
            </a>
          </p>
        ) : null}
        <p>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/logo-cream.png" alt="" />
          <span>{vm.thanks}</span>
        </p>
        <p className="mt-3 text-sm">
          <a className="ro-dossier__btn ro-dossier__btn--ghost" href={`?lang=${other}`}>
            {other === "ar" ? "العربية" : "English"}
          </a>
        </p>
      </footer>

      {zoom && vm.heroPath ? (
        <div
          className="ro-dossier__dialog"
          role="dialog"
          aria-modal="true"
          aria-label={copy.close}
          onClick={() => setZoom(false)}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={vm.heroPath} alt={piece.name} onClick={(e) => e.stopPropagation()} />
          <button
            ref={closeRef}
            type="button"
            className="ro-dossier__btn ro-dossier__btn--ghost ro-dossier__dialog-close"
            onClick={() => setZoom(false)}
          >
            {copy.close}
          </button>
        </div>
      ) : null}
    </div>
  );
}
