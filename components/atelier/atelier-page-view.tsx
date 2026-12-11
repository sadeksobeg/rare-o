"use client";

import { useEffect, useId, useRef, useState, useTransition } from "react";
import { m, useReducedMotion } from "motion/react";
import { DossierAnatomy } from "@/components/atelier/dossier-anatomy";
import { DossierPaper } from "@/components/atelier/dossier-paper";
import { DossierSeal } from "@/components/atelier/dossier-seal";
import { pieceChapters } from "@/components/storefront/piece/piece-anatomy";
import { acceptAtelierSpecsAction } from "@/app/atelier-actions";
import type {
  AtelierJourneyStage,
  AtelierLocaleLine,
} from "@/lib/atelier/types";
import type { Piece } from "@/lib/catalog/piece";
import type { PieceCopy } from "@/lib/storefront/piece-copy";
import type { Locale } from "@/lib/i18n/config";

export type DossierViewModel = {
  /** Client-page look: night | plum | sand */
  look?: "night" | "plum" | "sand";
  deliveryLabel?: string;
  deliveryValue?: string;
  deliveryHint?: string;
  deliveryTerms?: string;
  journeyPct?: number;
  journeyPctLabel?: string;
  titleLead: string;
  titleName: string;
  kicker: string;
  leadLine: string;
  orderReference: string;
  approvedLabel: string;
  workshopCraftLabel: string;
  approvedValue: string;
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
  agreementBody: string;
  confirmTitle: string;
  confirmLead: string;
  confirmNamePlaceholder: string;
  confirmButton: string;
  acceptedBanner: string;
  acceptSuccessTemplate: string;
  thanks: string;
  sealLabel: string;
  pendingWood: boolean;
  heroPath: string;
  gallery: string[];
  isPreview?: boolean;
};

const fadeUp = {
  hidden: { opacity: 0, y: 24 },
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
    const t = window.setTimeout(() => setSealOn(true), reduce ? 0 : 500);
    return () => window.clearTimeout(t);
  }, [reduce]);

  const photos = [vm.heroPath, ...vm.gallery].filter(
    (p, i, all) => Boolean(p) && all.indexOf(p) === i
  );
  const zoom = zoomIndex !== null ? photos[zoomIndex] ?? null : null;

  useEffect(() => {
    if (zoomIndex === null) return;
    prevFocus.current = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setZoomIndex(null);
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        e.preventDefault();
        const step = e.key === "ArrowRight" ? 1 : -1;
        setZoomIndex((i) => {
          if (i === null) return i;
          return (i + step + photos.length) % photos.length;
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
  }, [zoomIndex, photos.length]);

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

  const openZoom = (src: string) => {
    const i = photos.indexOf(src);
    setZoomIndex(i >= 0 ? i : 0);
  };

  const transition = reduce
    ? { duration: 0.01 }
    : { duration: 0.5, ease: [0.22, 1, 0.36, 1] as const };

  return (
    <div
      id="main-content"
      className="ro-dossier"
      data-look={vm.look ?? "night"}
      lang="ar"
      dir={rtl ? "rtl" : "ltr"}
    >
      <header className="ro-dossier__chrome ro-dossier__chrome--solo">
        <span className="ro-dossier__logo">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/logo-cream.png" alt="RARE OUD" width={148} height={44} />
        </span>
      </header>

      <ChapterRail
        items={[
          { id: "dossier-brief", label: vm.briefTitle },
          ...(piece.oud ? [{ id: "dossier-anatomy", label: vm.anatomyTitle }] : []),
          ...(photos.length ? [{ id: "dossier-photos", label: "صور عودك" }] : []),
          { id: "dossier-specs", label: vm.specsTitle },
          { id: "dossier-journey", label: vm.journeyTitle },
          { id: "dossier-agree", label: vm.agreementTitle },
        ]}
      />

      {vm.isPreview ? (
        <p className="ro-dossier__preview-banner" role="status">
          معاينة إدارة — غير منشورة للعميل
        </p>
      ) : null}

      <section className="ro-dossier__hero" aria-labelledby={titleId}>
        <m.div
          className="ro-dossier__hero-copy"
          initial={reduce ? false : "hidden"}
          animate="show"
          variants={{
            hidden: {},
            show: { transition: { staggerChildren: 0.08 } },
          }}
        >
          <m.p className="ro-dossier__kicker" variants={fadeUp} transition={transition}>
            {vm.kicker}
          </m.p>
          <m.h1
            id={titleId}
            className="ro-dossier__title"
            variants={fadeUp}
            transition={transition}
          >
            <span className="ro-dossier__title-line">{vm.titleLead}</span>
            <span className="ro-dossier__title-line ro-dossier__title-line--name">
              {vm.titleName}
            </span>
          </m.h1>
          <m.p className="ro-dossier__lead" variants={fadeUp} transition={transition}>
            {vm.leadLine}
          </m.p>
          <m.dl
            className="ro-dossier__meta-row"
            variants={fadeUp}
            transition={transition}
          >
            <div className="ro-dossier__meta-card">
              <dt>رقم الطلب</dt>
              <dd>
                <bdi dir="ltr">{vm.orderReference}</bdi>
              </dd>
            </div>
            <div className="ro-dossier__meta-card">
              <dt>{vm.approvedLabel}</dt>
              <dd>{vm.approvedValue}</dd>
            </div>
            {vm.deliveryValue ? (
              <div className="ro-dossier__meta-card ro-dossier__meta-card--eta">
                <dt>{vm.deliveryLabel}</dt>
                <dd>
                  {vm.deliveryValue}
                  {vm.deliveryHint ? <small>{vm.deliveryHint}</small> : null}
                </dd>
              </div>
            ) : (
              <div className="ro-dossier__meta-card">
                <dt>الورشة</dt>
                <dd>{vm.workshopCraftLabel}</dd>
              </div>
            )}
          </m.dl>
        </m.div>

        <m.div
          className="ro-dossier__hero-visual"
          initial={reduce ? false : { opacity: 0, y: 28 }}
          animate={reduce ? undefined : { opacity: 1, y: 0 }}
          transition={{ ...transition, delay: 0.15 }}
        >
          <div className="ro-dossier__arch-ring">
            <button
              type="button"
              className="ro-dossier__arch"
              onClick={() => vm.heroPath && openZoom(vm.heroPath)}
              disabled={!vm.heroPath}
              aria-label={vm.heroPath ? "تكبير صورة الوجه" : undefined}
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
          </div>
        </m.div>
      </section>

      <m.section
        className="ro-dossier__section ro-dossier__section--brief"
        aria-labelledby="dossier-brief"
        initial={reduce ? false : { opacity: 0, y: 20 }}
        whileInView={reduce ? undefined : { opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={transition}
      >
        <div className="ro-dossier__section-inner">
          <h2 id="dossier-brief" className="ro-dossier__h2">
            {vm.briefTitle}
          </h2>
          <p className="ro-dossier__support">{vm.briefLead}</p>
          <m.ul
            className="ro-dossier__card-grid"
            initial={reduce ? false : "hidden"}
            whileInView={reduce ? undefined : "show"}
            viewport={{ once: true, amount: 0.2 }}
            variants={{
              hidden: {},
              show: { transition: { staggerChildren: 0.07 } },
            }}
          >
            {vm.requestedItems.map((it, i) => (
              <m.li
                key={i}
                className="ro-dossier__brief-card"
                variants={fadeUp}
                transition={transition}
              >
                <span className="ro-dossier__card-index" aria-hidden>
                  {String(i + 1).padStart(2, "0")}
                </span>
                <p>{it.ar || it.en}</p>
              </m.li>
            ))}
          </m.ul>
          {(vm.workshopNote || vm.craftsmanSign) && (
            <DossierPaper>
              {vm.workshopNote ? <p className="leading-relaxed">{vm.workshopNote}</p> : null}
              {vm.craftsmanSign ? (
                <p className="ro-dossier__sign">{vm.craftsmanSign}</p>
              ) : null}
            </DossierPaper>
          )}
        </div>
      </m.section>

      {piece.oud ? (
        <m.section
          className="ro-dossier__section ro-dossier__section--stage"
          aria-labelledby="dossier-anatomy"
          initial={reduce ? false : { opacity: 0, y: 20 }}
          whileInView={reduce ? undefined : { opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.12 }}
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
        </m.section>
      ) : null}

      {photos.length > 0 ? (
        <m.section
          className="ro-dossier__section ro-dossier__section--gallery"
          aria-labelledby="dossier-photos"
          initial={reduce ? false : { opacity: 0, y: 20 }}
          whileInView={reduce ? undefined : { opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={transition}
        >
          <div className="ro-dossier__section-inner">
            <h2 id="dossier-photos" className="ro-dossier__h2">
              صور عودك
            </h2>
            <p className="ro-dossier__support">
              لقطات من الورشة لهذه القطعة.
            </p>
            <ul className="ro-dossier__gal">
              {photos.map((src, i) => (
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
                      {new Intl.NumberFormat("ar").format(i + 1)}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </m.section>
      ) : null}

      <m.section
        className="ro-dossier__section"
        aria-labelledby="dossier-specs"
        initial={reduce ? false : { opacity: 0, y: 20 }}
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
      </m.section>

      <m.section
        className="ro-dossier__section ro-dossier__section--journey"
        aria-labelledby="dossier-journey"
        initial={reduce ? false : { opacity: 0, y: 20 }}
        whileInView={reduce ? undefined : { opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={transition}
      >
        <div className="ro-dossier__section-inner">
          <h2 id="dossier-journey" className="ro-dossier__h2">
            {vm.journeyTitle}
          </h2>
          <p className="ro-dossier__support">{vm.journeyLead}</p>
          {typeof vm.journeyPct === "number" && vm.journey.length ? (
            <div className="ro-dossier__progress">
              <div
                className="ro-dossier__progress-bar"
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={vm.journeyPct}
                aria-label={vm.journeyPctLabel}
              >
                <span style={{ transform: `scaleX(${vm.journeyPct / 100})` }} />
              </div>
              <p className="ro-dossier__progress-label">{vm.journeyPctLabel}</p>
            </div>
          ) : null}
          <ol className="ro-dossier__steps">
            {vm.journey.map((st, i) => {
              const statusLabel =
                st.status === "done"
                  ? "مكتمل"
                  : st.status === "active"
                    ? "جارٍ"
                    : "قادم";
              return (
                <m.li
                  key={st.id}
                  className="ro-dossier__step"
                  data-status={st.status}
                  initial={reduce ? false : { opacity: 0, y: 12 }}
                  whileInView={reduce ? undefined : { opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.3 }}
                  transition={{
                    ...transition,
                    delay: reduce ? 0 : Math.min(i, 7) * 0.05,
                  }}
                >
                  <span className="ro-dossier__step-dot" aria-hidden />
                  <p className="ro-dossier__step-title">
                    {st.titleAr || st.titleEn}
                  </p>
                  <p className="ro-dossier__step-meta">
                    <span data-status={st.status}>{statusLabel}</span>
                  </p>
                </m.li>
              );
            })}
          </ol>
        </div>
      </m.section>

      <m.section
        className="ro-dossier__section ro-dossier__section--agree"
        aria-labelledby="dossier-agree"
        initial={reduce ? false : { opacity: 0, y: 20 }}
        whileInView={reduce ? undefined : { opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={transition}
      >
        <div className="ro-dossier__section-inner">
          <div className="ro-dossier__cert">
            <div className="ro-dossier__cert-head">
              <div className="ro-dossier__cert-stamp" data-stamped={sealOn ? "1" : undefined}>
                <DossierSeal
                  label={vm.sealLabel}
                  orderRef={vm.orderReference}
                  stamped={sealOn}
                  overlay
                />
              </div>
              <div className="ro-dossier__cert-titles">
                <h2 id="dossier-agree" className="ro-dossier__h2 ro-dossier__h2--ink">
                  {vm.agreementTitle}
                </h2>
                <p className="ro-dossier__support ro-dossier__support--ink">
                  {vm.agreementLead}
                </p>
              </div>
            </div>
            <div className="ro-dossier__cert-grid">
              <div className="ro-dossier__cert-price">
                <p className="ro-dossier__price-caption">{vm.priceCaption}</p>
                <p className="ro-dossier__price">
                  <bdi dir="ltr">{vm.priceLabel}</bdi>
                </p>
              </div>
              <div className="ro-dossier__cert-body">
                <ul className="ro-dossier__cert-list">
                  {vm.paymentTerms ? <li>{vm.paymentTerms}</li> : null}
                  {vm.agreementBody ? <li>{vm.agreementBody}</li> : null}
                  {vm.deliveryTerms ? <li>{vm.deliveryTerms}</li> : null}
                </ul>
                <div className="ro-dossier__accept">
                  <h3 className="ro-dossier__h3">{vm.confirmTitle}</h3>
                  <p className="m-0 text-sm opacity-80">{vm.confirmLead}</p>
                  {accepted ? (
                    <p className="m-0 font-medium">{acceptMsg}</p>
                  ) : (
                    <>
                      <label className="text-sm">
                        <span className="mb-1 block">{vm.confirmNamePlaceholder}</span>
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
                            if (vm.isPreview || token === "dev-preview") {
                              setAccepted(true);
                              const name = acceptName.trim();
                              setAcceptMsg(
                                name
                                  ? `تم التأكيد — ${name} · ${vm.specsVersionLabel}`
                                  : vm.acceptSuccessTemplate
                              );
                              return;
                            }
                            const res = await acceptAtelierSpecsAction(
                              token,
                              acceptName
                            );
                            if (res.ok) {
                              setAccepted(true);
                              const name = acceptName.trim();
                              setAcceptMsg(
                                name
                                  ? `تم التأكيد — ${name} · ${vm.specsVersionLabel}`
                                  : vm.acceptSuccessTemplate
                              );
                            }
                          });
                        }}
                      >
                        {vm.confirmButton}
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </m.section>

      <footer className="ro-dossier__foot">
        <div className="ro-dossier__foot-brand">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/logo-cream.png" alt="" width={120} height={36} />
          <p>{vm.thanks}</p>
        </div>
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
                setZoomIndex((zoomIndex - 1 + photos.length) % photos.length)
              }
            >
              ›
            </button>
            <div className="ro-dossier__dialog-niche">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={zoom} alt={piece.name} />
            </div>
            <button
              type="button"
              className="ro-dossier__dialog-nav"
              aria-label={copy.next}
              onClick={() => setZoomIndex((zoomIndex + 1) % photos.length)}
            >
              ‹
            </button>
          </div>
          <p className="ro-dossier__dialog-count" aria-live="polite">
            <bdi dir="ltr">
              {zoomIndex + 1} / {photos.length}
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

/** A quiet chapter index: dots on wide screens, a pill row on phones. */
function ChapterRail({ items }: { items: Array<{ id: string; label: string }> }) {
  const [active, setActive] = useState(items[0]?.id ?? "");
  const key = items.map((it) => it.id).join("|");
  useEffect(() => {
    const els = key
      .split("|")
      .map((id) => document.getElementById(id)?.closest("section"))
      .filter((el): el is HTMLElement => Boolean(el));
    if (!els.length || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(
      (entries) => {
        const vis = entries.filter((e) => e.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        const h = vis?.target.querySelector("h2[id]");
        if (h) setActive(h.id);
      },
      { rootMargin: "-35% 0px -50% 0px", threshold: [0, 0.25, 0.5] }
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [key]);
  return (
    <nav className="ro-dossier__rail" aria-label="فصول الصفحة">
      <ol>
        {items.map((it, i) => (
          <li key={it.id}>
            <a href={`#${it.id}`} aria-current={active === it.id ? "true" : undefined}>
              <span className="ro-dossier__rail-n" aria-hidden>
                {new Intl.NumberFormat("ar").format(i + 1)}
              </span>
              <span className="ro-dossier__rail-label">{it.label}</span>
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}
