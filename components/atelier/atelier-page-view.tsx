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
  const [zoomIndex, setZoomIndex] = useState<number | null>(null);
  const [sealOn, setSealOn] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);
  const prevFocus = useRef<HTMLElement | null>(null);
  const titleId = useId();

  useEffect(() => {
    const t = window.setTimeout(() => setSealOn(true), reduce ? 0 : 700);
    return () => window.clearTimeout(t);
  }, [reduce]);

  useEffect(() => {
    if (zoomIndex === null) return;
    prevFocus.current = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setZoomIndex(null);
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        e.preventDefault();
        setZoomIndex((i) => {
          if (i === null) return i;
          const step = e.key === "ArrowRight" ? 1 : -1;
          const next = (i + step + lightboxPhotos.length) % lightboxPhotos.length;
          return next;
        });
      }
      if (e.key !== "Tab" || !closeRef.current) return;
      e.preventDefault();
      closeRef.current.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      prevFocus.current?.focus?.();
    };
  }, [zoomIndex]);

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

  const galleryFrames = [...vm.gallery].filter(Boolean);
  const lightboxPhotos = [vm.heroPath, ...galleryFrames].filter(
    (p, i, all) => Boolean(p) && all.indexOf(p) === i
  );
  const zoom = zoomIndex !== null ? lightboxPhotos[zoomIndex] ?? null : null;
  const openZoom = (src: string) => {
    const i = lightboxPhotos.indexOf(src);
    setZoomIndex(i >= 0 ? i : 0);
  };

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
        <span className="ro-dossier__chrome-spacer" aria-hidden />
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

      {/* A — split hero: line-reveal title + arch portrait + stamp */}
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
          <motion.div
            className="ro-dossier__title-wrap"
            variants={fadeUp}
            transition={transition}
          >
            <motion.span
              className="ro-dossier__title-rule"
              aria-hidden
              initial={reduce ? false : { scaleX: 0, opacity: 0 }}
              animate={reduce ? undefined : { scaleX: 1, opacity: 1 }}
              transition={{ ...transition, delay: 0.12 }}
              style={{ transformOrigin: rtl ? "100% 50%" : "0% 50%" }}
            />
            <motion.h1
              id={titleId}
              className="ro-dossier__title"
              initial={reduce ? false : { opacity: 0, y: 18 }}
              animate={reduce ? undefined : { opacity: 1, y: 0 }}
              transition={{ ...transition, delay: 0.22 }}
            >
              {vm.titleMadeFor}
            </motion.h1>
          </motion.div>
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

        <motion.div
          className="ro-dossier__hero-visual"
          initial={reduce ? false : { opacity: 0, y: 32 }}
          animate={reduce ? undefined : { opacity: 1, y: 0 }}
          transition={{ ...transition, delay: 0.18 }}
        >
          <motion.div
            className="ro-dossier__arch-ring"
            initial={reduce ? false : { opacity: 0, scale: 0.94 }}
            animate={reduce ? undefined : { opacity: 1, scale: 1 }}
            transition={{ ...transition, delay: 0.28 }}
          >
            <button
              type="button"
              className="ro-dossier__arch"
              onClick={() => vm.heroPath && openZoom(vm.heroPath)}
              disabled={!vm.heroPath}
              aria-label={
                vm.heroPath
                  ? locale === "ar"
                    ? "تكبير صورة الوجه"
                    : "Enlarge face portrait"
                  : undefined
              }
            >
              {vm.heroPath ? (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={vm.heroPath} alt={piece.name} />
                  <span className="ro-dossier__arch-shine" aria-hidden />
                </>
              ) : (
                <span className="ro-dossier__arch-placeholder" aria-hidden />
              )}
            </button>
            <motion.div
              className="ro-dossier__arch-seal"
              initial={reduce ? false : { opacity: 0, scale: 0.72, rotate: -14 }}
              animate={
                sealOn || reduce
                  ? { opacity: 1, scale: 1, rotate: -6 }
                  : { opacity: 0, scale: 0.72, rotate: -14 }
              }
              transition={{ type: "spring", stiffness: 220, damping: 22, delay: reduce ? 0 : 0.55 }}
            >
              <DossierSeal
                label={vm.sealLabel}
                orderRef={vm.orderReference}
                stamped={sealOn}
                overlay
              />
            </motion.div>
          </motion.div>
        </motion.div>
      </section>

      {/* B — brief cards */}
      <motion.section
        className="ro-dossier__section ro-dossier__section--brief"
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

      {/* Photos — arch frames, click to cinematic lightbox */}
      {galleryFrames.length > 0 ? (
        <motion.section
          className="ro-dossier__section ro-dossier__section--gallery"
          aria-labelledby="dossier-photos"
          initial={reduce ? false : { opacity: 0, y: 24 }}
          whileInView={reduce ? undefined : { opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={transition}
        >
          <div className="ro-dossier__section-inner">
            <h2 id="dossier-photos" className="ro-dossier__h2">
              {locale === "ar" ? "صور عودك" : "Your oud in frames"}
            </h2>
            <p className="ro-dossier__support">
              {locale === "ar"
                ? "انقر أي إطار للتكبير — محاريب مقوّسة، ضوء دافئ، عرض كامل الشاشة."
                : "Tap a frame to enlarge — arched niches, warm light, full-screen view."}
            </p>
            <ul className="ro-dossier__gal">
              {galleryFrames.map((src, i) => (
                <li key={src}>
                  <button
                    type="button"
                    className="ro-dossier__gal-frame"
                    onClick={() => openZoom(src)}
                    aria-label={copy.open}
                  >
                    <span className="ro-dossier__gal-ring">
                      <span className="ro-dossier__gal-arch">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={src} alt={`${piece.name} — ${i + 1}`} loading="lazy" />
                        <span className="ro-dossier__gal-wash" aria-hidden />
                      </span>
                    </span>
                    <span className="ro-dossier__gal-cap">
                      {locale === "ar" ? `إطار ${i + 1}` : `Frame ${i + 1}`}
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

      {/* Journey — horizontal stages like the atelier brief */}
      <motion.section
        className="ro-dossier__section ro-dossier__section--journey"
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
          <ol className="ro-dossier__steps">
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
                  className="ro-dossier__step"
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
                  <span className="ro-dossier__step-dot" aria-hidden />
                  <p className="ro-dossier__step-title">
                    {locale === "ar"
                      ? st.titleAr || st.titleEn
                      : st.titleEn || st.titleAr}
                  </p>
                  <p className="ro-dossier__step-meta">
                    <span data-status={st.status}>{statusLabel}</span>
                    {st.etaAt ? (
                      <>
                        {" · "}
                        <bdi dir="ltr">{st.etaAt}</bdi>
                      </>
                    ) : null}
                  </p>
                </motion.li>
              );
            })}
          </ol>
        </div>
      </motion.section>

      {/* Agreement — certificate card */}
      <motion.section
        className="ro-dossier__section ro-dossier__section--agree"
        aria-labelledby="dossier-agree"
        initial={reduce ? false : { opacity: 0, y: 24 }}
        whileInView={reduce ? undefined : { opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={transition}
      >
        <div className="ro-dossier__section-inner">
          <div className="ro-dossier__cert">
            <div className="ro-dossier__cert-stamp" aria-hidden>
              <DossierSeal
                label={vm.sealLabel}
                orderRef={vm.orderReference}
                stamped={sealOn}
                overlay
              />
            </div>
            <div className="ro-dossier__cert-price">
              <h2 id="dossier-agree" className="ro-dossier__h2 ro-dossier__h2--ink">
                {vm.agreementTitle}
              </h2>
              <p className="ro-dossier__support ro-dossier__support--ink">
                {vm.agreementLead}
              </p>
              <p className="ro-dossier__price-caption">{vm.priceCaption}</p>
              <p className="ro-dossier__price">
                <bdi dir="ltr">{vm.priceLabel}</bdi>
              </p>
            </div>
            <div className="ro-dossier__cert-body">
              <span className="ro-dossier__legal-flag">{vm.legalReviewFlag}</span>
              <ul className="ro-dossier__cert-list">
                <li>{vm.paymentTerms}</li>
                <li>{vm.deliveryTerms}</li>
                <li>{vm.agreementBody}</li>
              </ul>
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
            </div>
          </div>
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

      {zoom && zoomIndex !== null ? (
        <div
          className="ro-dossier__dialog"
          role="dialog"
          aria-modal="true"
          aria-label={copy.close}
          onClick={() => setZoomIndex(null)}
        >
          <div
            className="ro-dossier__dialog-stage"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              className="ro-dossier__dialog-nav"
              aria-label={copy.prev}
              onClick={() =>
                setZoomIndex(
                  (zoomIndex - 1 + lightboxPhotos.length) % lightboxPhotos.length
                )
              }
            >
              {rtl ? "›" : "‹"}
            </button>
            <div className="ro-dossier__dialog-niche">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={zoom} alt={piece.name} />
            </div>
            <button
              type="button"
              className="ro-dossier__dialog-nav"
              aria-label={copy.next}
              onClick={() =>
                setZoomIndex((zoomIndex + 1) % lightboxPhotos.length)
              }
            >
              {rtl ? "‹" : "›"}
            </button>
          </div>
          <p className="ro-dossier__dialog-count" aria-live="polite">
            <bdi dir="ltr">
              {zoomIndex + 1} / {lightboxPhotos.length}
            </bdi>
          </p>
          <button
            ref={closeRef}
            type="button"
            className="ro-dossier__btn ro-dossier__btn--ghost ro-dossier__dialog-close"
            onClick={() => setZoomIndex(null)}
          >
            {copy.close}
          </button>
        </div>
      ) : null}
    </div>
  );
}
