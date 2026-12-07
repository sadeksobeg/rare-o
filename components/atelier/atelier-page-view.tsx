"use client";

import { useEffect, useId, useRef, useState, useTransition } from "react";
import { motion, useReducedMotion } from "motion/react";
import { DossierAnatomy } from "@/components/atelier/dossier-anatomy";
import { DossierPaper } from "@/components/atelier/dossier-paper";
import { DossierRisha } from "@/components/atelier/dossier-risha";
import { DossierSeal } from "@/components/atelier/dossier-seal";
import { pieceChapters } from "@/components/storefront/piece/piece-anatomy";
import { acceptAtelierSpecsAction } from "@/app/atelier-actions";
import type {
  AtelierJourneyStage,
  AtelierLocaleLine,
  AtelierPartNote,
} from "@/lib/atelier/types";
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

const fadeUp = {
  hidden: { opacity: 0, y: 28 },
  show: { opacity: 1, y: 0 },
};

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
  const reduce = useReducedMotion();
  const chapters = piece.oud ? pieceChapters(piece, copy) : [];
  const [acceptName, setAcceptName] = useState("");
  const [accepted, setAccepted] = useState(Boolean(vm.acceptedBanner));
  const [acceptMsg, setAcceptMsg] = useState(vm.acceptedBanner);
  const [pending, start] = useTransition();
  const [zoom, setZoom] = useState<string | null>(null);
  const [sealOn, setSealOn] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);
  const prevFocus = useRef<HTMLElement | null>(null);
  const titleId = useId();

  useEffect(() => {
    const t = window.setTimeout(() => setSealOn(true), reduce ? 0 : 700);
    return () => window.clearTimeout(t);
  }, [reduce]);

  useEffect(() => {
    if (!zoom) return;
    prevFocus.current = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setZoom(null);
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

  const photos = [vm.heroPath, ...vm.gallery].filter(
    (p, i, all) => Boolean(p) && all.indexOf(p) === i
  );

  const transition = reduce
    ? { duration: 0.01 }
    : { duration: 0.55, ease: [0.22, 1, 0.36, 1] as const };

  return (
    <div
      id="main-content"
      className="ro-dossier"
      lang={locale}
      dir={rtl ? "rtl" : "ltr"}
    >
      <header className="ro-dossier__chrome">
        <span className="ro-dossier__logo">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/logo-cream.png" alt="RARE OUD" width={148} height={44} />
        </span>
        <nav
          className="ro-dossier__lang"
          aria-label={locale === "ar" ? "اللغة" : "Language"}
        >
          <a
            href={`?lang=ar${vm.isPreview ? "&preview=1" : ""}`}
            aria-current={locale === "ar" ? "true" : undefined}
          >
            ع
          </a>
          <a
            href={`?lang=en${vm.isPreview ? "&preview=1" : ""}`}
            aria-current={locale === "en" ? "true" : undefined}
          >
            EN
          </a>
        </nav>
      </header>

      {vm.isPreview ? (
        <p className="ro-dossier__preview-banner" role="status">
          {locale === "ar"
            ? "معاينة إدارة — غير منشورة للعميل"
            : "Admin preview — not live for the client"}
        </p>
      ) : null}

      {/* A — cinematic hero: typography + seal, no top product photo */}
      <section className="ro-dossier__hero" aria-labelledby={titleId}>
        <motion.div
          className="ro-dossier__hero-copy"
          initial={reduce ? false : "hidden"}
          animate="show"
          variants={{
            hidden: {},
            show: { transition: { staggerChildren: 0.08 } },
          }}
        >
          <motion.p className="ro-dossier__kicker" variants={fadeUp} transition={transition}>
            {vm.kicker}
          </motion.p>
          <motion.h1
            id={titleId}
            className="ro-dossier__title"
            variants={fadeUp}
            transition={transition}
          >
            {vm.titleMadeFor}
          </motion.h1>
          <motion.p className="ro-dossier__lead" variants={fadeUp} transition={transition}>
            {vm.leadLine}
          </motion.p>
          <motion.dl
            className="ro-dossier__meta-row"
            variants={fadeUp}
            transition={transition}
          >
            <div className="ro-dossier__meta-card">
              <dt>{locale === "ar" ? "رقم الطلب" : "Order no."}</dt>
              <dd>
                <bdi dir="ltr">{vm.orderReference}</bdi>
              </dd>
            </div>
            <div className="ro-dossier__meta-card">
              <dt>{vm.approvedLabel}</dt>
              <dd>{vm.approvedValue}</dd>
            </div>
            <div className="ro-dossier__meta-card">
              <dt>{vm.deliveryLabel}</dt>
              <dd>{vm.deliveryValue}</dd>
            </div>
          </motion.dl>
        </motion.div>
        <div className="ro-dossier__hero-seal">
          <DossierSeal
            label={vm.sealLabel}
            orderRef={vm.orderReference}
            stamped={sealOn}
          />
        </div>
      </section>

      {/* B — brief cards */}
      <motion.section
        className="ro-dossier__section"
        aria-labelledby="dossier-brief"
        initial={reduce ? false : { opacity: 0, y: 24 }}
        whileInView={reduce ? undefined : { opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.25 }}
        transition={transition}
      >
        <div className="ro-dossier__section-inner">
          <h2 id="dossier-brief" className="ro-dossier__h2">
            {vm.briefTitle}
          </h2>
          <p className="ro-dossier__support">{vm.briefLead}</p>
          <motion.ul
            className="ro-dossier__card-grid"
            initial={reduce ? false : "hidden"}
            whileInView={reduce ? undefined : "show"}
            viewport={{ once: true, amount: 0.2 }}
            variants={{
              hidden: {},
              show: { transition: { staggerChildren: 0.07, delayChildren: 0.05 } },
            }}
          >
            {vm.requestedItems.map((it, i) => (
              <motion.li
                key={i}
                className="ro-dossier__brief-card"
                variants={fadeUp}
                transition={transition}
                style={{ ["--i" as string]: Math.min(i, 7) }}
              >
                <span className="ro-dossier__card-index" aria-hidden>
                  {String(i + 1).padStart(2, "0")}
                </span>
                <p>{locale === "ar" ? it.ar || it.en : it.en || it.ar}</p>
              </motion.li>
            ))}
          </motion.ul>
          {(vm.workshopNote || vm.craftsmanSign) && (
            <DossierPaper>
              {vm.workshopNote ? <p className="leading-relaxed">{vm.workshopNote}</p> : null}
              {vm.craftsmanSign ? (
                <p className="ro-dossier__sign">{vm.craftsmanSign}</p>
              ) : null}
            </DossierPaper>
          )}
        </div>
      </motion.section>

      {/* C — anatomy theater */}
      {piece.oud ? (
        <motion.section
          className="ro-dossier__section ro-dossier__section--stage"
          aria-labelledby="dossier-anatomy"
          initial={reduce ? false : { opacity: 0, y: 24 }}
          whileInView={reduce ? undefined : { opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.15 }}
          transition={transition}
        >
          <div className="ro-dossier__section-inner">
            <h2 id="dossier-anatomy" className="ro-dossier__h2">
              {vm.anatomyTitle}
            </h2>
            <p className="ro-dossier__support">{vm.anatomyLead}</p>
            <DossierAnatomy
              rtl={rtl}
              params={piece.oud}
              chapters={chapters}
              label={`${copy.anatomy}: ${piece.name}`}
              copy={copy}
            />
          </div>
        </motion.section>
      ) : null}

      {/* Risha / strings */}
      <motion.section
        className="ro-dossier__section"
        aria-labelledby="dossier-risha"
        initial={reduce ? false : { opacity: 0, y: 24 }}
        whileInView={reduce ? undefined : { opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={transition}
      >
        <div className="ro-dossier__section-inner" id="dossier-risha">
          <DossierRisha
            locale={locale}
            rtl={rtl}
            title={copy.strings}
            lead={
              locale === "ar"
                ? "وتر واحد أنيق — المس أو اسحب لتسمع نغمات خفيفة قبل التسليم."
                : "A single elegant string — touch or drag for gentle tones before delivery."
            }
          />
        </div>
      </motion.section>

      {/* Photos as interactive cards — not a top hero dump */}
      {photos.length > 0 ? (
        <motion.section
          className="ro-dossier__section"
          aria-labelledby="dossier-photos"
          initial={reduce ? false : { opacity: 0, y: 24 }}
          whileInView={reduce ? undefined : { opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={transition}
        >
          <div className="ro-dossier__section-inner">
            <h2 id="dossier-photos" className="ro-dossier__h2">
              {locale === "ar" ? "لقطات الورشة" : "Workshop frames"}
            </h2>
            <p className="ro-dossier__support">
              {locale === "ar"
                ? "انقر أي إطار للتكبير — عرض داخل محراب دافئ، لا صورة عارية على الخلفية."
                : "Tap a frame to enlarge — always in a warm niche, never bare on the page."}
            </p>
            <ul className="ro-dossier__photo-rail">
              {photos.map((src, i) => (
                <li key={src}>
                  <button
                    type="button"
                    className="ro-dossier__photo-card"
                    onClick={() => setZoom(src)}
                    aria-label={copy.open}
                  >
                    <span className="ro-dossier__niche ro-dossier__niche--thumb">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={src} alt={`${piece.name} — ${i + 1}`} loading="lazy" />
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </motion.section>
      ) : null}

      {/* Specs */}
      <motion.section
        className="ro-dossier__section"
        aria-labelledby="dossier-specs"
        initial={reduce ? false : { opacity: 0, y: 24 }}
        whileInView={reduce ? undefined : { opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={transition}
      >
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
              <div key={g.title} className="mb-5">
                <h3 className="ro-dossier__h3">{g.title}</h3>
                <dl className="ro-dossier__spec-grid">
                  {g.rows.map((s) => (
                    <div key={s.key} className="ro-dossier__spec-row">
                      <dt>
                        {s.label}
                        {s.key === "face" && vm.pendingWood ? (
                          <span className="ro-dossier__chip ms-2">
                            {vm.facePendingLabel}
                          </span>
                        ) : null}
                      </dt>
                      <dd>{s.value}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            ))}
          </DossierPaper>
        </div>
      </motion.section>

      {/* Journey */}
      <motion.section
        className="ro-dossier__section"
        aria-labelledby="dossier-journey"
        initial={reduce ? false : { opacity: 0, y: 24 }}
        whileInView={reduce ? undefined : { opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={transition}
      >
        <div className="ro-dossier__section-inner">
          <h2 id="dossier-journey" className="ro-dossier__h2">
            {vm.journeyTitle}
          </h2>
          <p className="ro-dossier__support">{vm.journeyLead}</p>
          <ol className="ro-dossier__journey">
            {vm.journey.map((st, i) => {
              const statusLabel =
                st.status === "done"
                  ? locale === "ar"
                    ? "مكتمل"
                    : "Done"
                  : st.status === "active"
                    ? locale === "ar"
                      ? "جارٍ"
                      : "In progress"
                    : locale === "ar"
                      ? "قادم"
                      : "Upcoming";
              return (
                <motion.li
                  key={st.id}
                  className="ro-dossier__journey-item"
                  data-status={st.status}
                  style={{ ["--i" as string]: Math.min(i, 7) }}
                  initial={reduce ? false : { opacity: 0, y: 14 }}
                  whileInView={reduce ? undefined : { opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.35 }}
                  transition={{
                    ...transition,
                    delay: reduce ? 0 : Math.min(i, 7) * 0.06,
                  }}
                >
                  <span className="ro-dossier__dot" data-status={st.status} aria-hidden />
                  <div>
                    <p className="ro-dossier__journey-title">
                      {locale === "ar"
                        ? st.titleAr || st.titleEn
                        : st.titleEn || st.titleAr}
                    </p>
                    <p className="ro-dossier__journey-meta">
                      <span
                        className="ro-dossier__status"
                        data-status={st.status}
                      >
                        {statusLabel}
                      </span>
                      {st.etaAt ? (
                        <>
                          {" · "}
                          <bdi dir="ltr">{st.etaAt}</bdi>
                        </>
                      ) : null}
                    </p>
                    {(locale === "ar" ? st.noteAr : st.noteEn) ? (
                      <p className="ro-dossier__journey-note">
                        {locale === "ar" ? st.noteAr : st.noteEn}
                      </p>
                    ) : null}
                  </div>
                </motion.li>
              );
            })}
          </ol>
        </div>
      </motion.section>

      {/* Agreement + accept */}
      <motion.section
        className="ro-dossier__section"
        aria-labelledby="dossier-agree"
        initial={reduce ? false : { opacity: 0, y: 24 }}
        whileInView={reduce ? undefined : { opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={transition}
      >
        <div className="ro-dossier__section-inner">
          <h2 id="dossier-agree" className="ro-dossier__h2">
            {vm.agreementTitle}
          </h2>
          <p className="ro-dossier__support">{vm.agreementLead}</p>
          <DossierPaper>
            <span className="ro-dossier__legal-flag">{vm.legalReviewFlag}</span>
            <p className="m-0 text-sm opacity-80">{vm.priceCaption}</p>
            <p className="ro-dossier__price">
              <bdi dir="ltr">{vm.priceLabel}</bdi>
            </p>
            <p className="leading-relaxed">{vm.paymentTerms}</p>
            <p className="leading-relaxed">{vm.deliveryTerms}</p>
            <p className="leading-relaxed">{vm.agreementBody}</p>
            <p>
              <a href={vm.returnsHref} className="ro-dossier__link">
                {vm.returnsLinkLabel}
              </a>
            </p>
            <div className="ro-dossier__accept">
              <h3 className="ro-dossier__h3">{vm.acceptTitle}</h3>
              <p className="m-0 text-sm opacity-80">{vm.acceptLead}</p>
              {vm.isPreview ? (
                <p className="m-0 text-sm opacity-80">
                  {locale === "ar"
                    ? "الاعتماد متاح على الرابط الحي فقط."
                    : "Acceptance is available on the live link only."}
                </p>
              ) : accepted ? (
                <p className="m-0 font-medium">{acceptMsg}</p>
              ) : (
                <>
                  <label className="text-sm">
                    <span className="mb-1 block">{vm.acceptNamePlaceholder}</span>
                    <input
                      className="ro-dossier__input"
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
                        const res = await acceptAtelierSpecsAction(
                          token,
                          acceptName
                        );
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
      </motion.section>

      <footer className="ro-dossier__foot">
        {vm.whatsappHref ? (
          <p className="mb-5">
            <a
              className="ro-dossier__btn"
              href={vm.whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
            >
              {vm.ctaWhatsApp}
            </a>
          </p>
        ) : null}
        <div className="ro-dossier__foot-brand">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/logo-cream.png" alt="" width={120} height={36} />
          <p>{vm.thanks}</p>
        </div>
        <p className="mt-4">
          <a
            className="ro-dossier__btn ro-dossier__btn--ghost"
            href={`?lang=${other}${vm.isPreview ? "&preview=1" : ""}`}
          >
            {other === "ar" ? "العربية" : "English"}
          </a>
        </p>
      </footer>

      {zoom ? (
        <div
          className="ro-dossier__dialog"
          role="dialog"
          aria-modal="true"
          aria-label={copy.close}
          onClick={() => setZoom(null)}
        >
          <div className="ro-dossier__dialog-niche" onClick={(e) => e.stopPropagation()}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={zoom} alt={piece.name} />
          </div>
          <button
            ref={closeRef}
            type="button"
            className="ro-dossier__btn ro-dossier__btn--ghost ro-dossier__dialog-close"
            onClick={() => setZoom(null)}
          >
            {copy.close}
          </button>
        </div>
      ) : null}
    </div>
  );
}
