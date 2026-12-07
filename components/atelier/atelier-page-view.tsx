"use client";

import { useState } from "react";
import { PieceShowcase } from "@/components/storefront/piece/piece-showcase";
import { PieceSpecs } from "@/components/storefront/piece/piece-anatomy";
import type { Piece } from "@/lib/catalog/piece";
import type { PieceCopy } from "@/lib/storefront/piece-copy";
import type { Locale } from "@/lib/i18n/config";

export type AtelierViewModel = {
  clientName: string;
  modelName: string;
  modelNumber: string;
  headline: string;
  lead: string;
  workshopNote: string;
  priceLabel: string;
  priceCaption: string;
  greeting: string;
  privateBadge: string;
  storyTitle: string;
  galleryTitle: string;
  galleryLead: string;
  anatomyTitle: string;
  anatomyLead: string;
  ctaTitle: string;
  ctaLead: string;
  ctaWhatsApp: string;
  whatsappHref: string | null;
  brand: string;
  faceCaption: string;
  sideCaption: string;
  heroPath: string;
  sidePath: string;
};

export function AtelierPageView({
  locale,
  rtl,
  vm,
  piece,
  copy,
}: {
  locale: Locale;
  rtl: boolean;
  vm: AtelierViewModel;
  piece: Piece;
  copy: PieceCopy;
}) {
  const [zoom, setZoom] = useState<number | null>(null);
  const other: Locale = locale === "ar" ? "en" : "ar";

  return (
    <div
      id="main-content"
      className="ro-atelier"
      lang={locale}
      dir={rtl ? "rtl" : "ltr"}
    >
      <nav className="ro-atelier__lang" aria-label={locale === "ar" ? "اللغة" : "Language"}>
        <a href={`?lang=ar`} aria-current={locale === "ar" ? "true" : undefined}>
          ع
        </a>
        <a href={`?lang=en`} aria-current={locale === "en" ? "true" : undefined}>
          EN
        </a>
      </nav>

      <header className="ro-atelier__hero">
        <div className="ro-atelier__hero-media" aria-hidden={false}>
          {vm.heroPath ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={vm.heroPath} alt={vm.modelName} />
          ) : null}
        </div>
        <div className="ro-atelier__hero-scrim" aria-hidden />
        <div className="ro-atelier__hero-copy">
          <p className="ro-atelier__brand">{vm.brand}</p>
          <p className="ro-atelier__kicker">{vm.privateBadge}</p>
          {vm.greeting ? <p className="ro-atelier__kicker">{vm.greeting}</p> : null}
          <h1 className="ro-atelier__title">{vm.modelName}</h1>
          <p className="ro-atelier__model">
            <bdi dir="ltr">{vm.modelNumber}</bdi>
          </p>
          <p className="ro-atelier__lead">{vm.headline}</p>
        </div>
      </header>

      <section className="ro-atelier__section" aria-labelledby="atelier-story">
        <div className="ro-atelier__section-inner">
          <h2 id="atelier-story" className="ro-atelier__h2">
            {vm.storyTitle}
          </h2>
          <p className="ro-atelier__muted">{vm.lead}</p>
          {vm.workshopNote ? <p className="ro-atelier__muted">{vm.workshopNote}</p> : null}
          <dl className="ro-atelier__meta">
            <div>
              <dt>{locale === "ar" ? "الموديل" : "Model"}</dt>
              <dd>{vm.modelName}</dd>
            </div>
            <div>
              <dt>{locale === "ar" ? "الرقم" : "Number"}</dt>
              <dd>
                <bdi dir="ltr">{vm.modelNumber}</bdi>
              </dd>
            </div>
            <div>
              <dt>{vm.priceCaption}</dt>
              <dd className="ro-atelier__price">
                <bdi dir="ltr">{vm.priceLabel}</bdi>
              </dd>
            </div>
          </dl>
        </div>
      </section>

      <section className="ro-atelier__section" aria-labelledby="atelier-gallery">
        <div className="ro-atelier__section-inner">
          <h2 id="atelier-gallery" className="ro-atelier__h2">
            {vm.galleryTitle}
          </h2>
          <p className="ro-atelier__muted">{vm.galleryLead}</p>
          <div className="ro-atelier__gallery">
            {vm.heroPath ? (
              <figure className="ro-atelier__shot">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={vm.heroPath} alt={vm.faceCaption} />
                <figcaption>{vm.faceCaption}</figcaption>
              </figure>
            ) : null}
            {vm.sidePath ? (
              <figure className="ro-atelier__shot">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={vm.sidePath} alt={vm.sideCaption} />
                <figcaption>{vm.sideCaption}</figcaption>
              </figure>
            ) : null}
          </div>
        </div>
      </section>

      {piece.oud ? (
        <section className="ro-atelier__section ro-atelier__anatomy" aria-labelledby="atelier-anatomy">
          <div className="ro-atelier__section-inner">
            <h2 id="atelier-anatomy" className="ro-atelier__h2">
              {vm.anatomyTitle}
            </h2>
            <p className="ro-atelier__muted">{vm.anatomyLead}</p>
            <div className="ro-pc" data-presentation="brand_stage">
              <PieceShowcase
                piece={piece}
                copy={copy}
                rtl={rtl}
                onZoom={(i) => setZoom(i)}
              />
            </div>
          </div>
        </section>
      ) : null}

      <div className="ro-pc">
        <PieceSpecs piece={piece} copy={copy} />
      </div>

      <section className="ro-atelier__section" aria-labelledby="atelier-cta">
        <div className="ro-atelier__section-inner">
          <h2 id="atelier-cta" className="ro-atelier__h2">
            {vm.ctaTitle}
          </h2>
          <p className="ro-atelier__muted">{vm.ctaLead}</p>
          <div className="ro-atelier__cta">
            {vm.whatsappHref ? (
              <a
                className="ro-atelier__btn"
                href={vm.whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
              >
                {vm.ctaWhatsApp}
              </a>
            ) : null}
            <a className="ro-atelier__btn ro-atelier__btn--ghost" href={`?lang=${other}`}>
              {other === "ar" ? "العربية" : "English"}
            </a>
          </div>
        </div>
      </section>

      <footer className="ro-atelier__foot">
        <span className="ro-atelier__brand">RARE OUD</span>
        <span aria-hidden> · </span>
        <span>{vm.privateBadge}</span>
      </footer>

      {zoom != null && piece.views[zoom] ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={copy.close}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4"
          onClick={() => setZoom(null)}
          onKeyDown={(e) => {
            if (e.key === "Escape") setZoom(null);
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={piece.views[zoom]!.path}
            alt={piece.views[zoom]!.alt}
            className="max-h-[90vh] max-w-full object-contain"
          />
          <button
            type="button"
            className="ro-atelier__btn ro-atelier__btn--ghost absolute inset-block-start-4 inset-inline-end-4"
            onClick={() => setZoom(null)}
          >
            {copy.close}
          </button>
        </div>
      ) : null}
    </div>
  );
}
