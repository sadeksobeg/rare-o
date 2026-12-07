"use client";

import { useMemo, useRef } from "react";
import { OUD_COURSES, setSoundEnabled } from "@/components/storefront/story/oud-sound";
import {
  StringField,
  type StringFieldHandle,
} from "@/components/storefront/story/string-field";
import type { Locale } from "@/lib/i18n/config";

/** Interactive risha + string field — same voice samples as the public storefront. */
export function DossierRisha({
  locale,
  rtl,
  title,
  lead,
}: {
  locale: Locale;
  rtl: boolean;
  title: string;
  lead: string;
}) {
  const field = useRef<StringFieldHandle>(null);
  const order = useMemo(() => [...OUD_COURSES.keys()].reverse(), []);
  const strings = useMemo(
    () =>
      order.map((ci, row) => ({
        y: 0.1 + (row * 0.8) / Math.max(1, order.length - 1),
        width: 1 + ci * 0.45,
        hz: () => OUD_COURSES[ci]!.hz,
      })),
    [order]
  );

  return (
    <div className="ro-dossier__risha">
      <div className="ro-dossier__risha-copy">
        <h2 className="ro-dossier__h2">{title}</h2>
        <p className="ro-dossier__support">{lead}</p>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          className="ro-dossier__risha-img"
          src="/brand/folio/risha-pro.jpg"
          alt={locale === "ar" ? "ريشة عود" : "Oud risha"}
        />
      </div>
      <div
        className="ro-dossier__risha-stage"
        onPointerDown={() => setSoundEnabled(true)}
      >
        <StringField
          ref={field}
          strings={strings}
          rtl={rtl}
          maxAmp={22}
          className="absolute inset-0 h-full w-full cursor-crosshair"
        />
        <div
          className="ro-dossier__risha-keys"
          role="group"
          aria-label={title}
        >
          {order.map((ci, row) => (
            <button
              key={ci}
              type="button"
              className="ro-dossier__chip-btn"
              onClick={() => {
                setSoundEnabled(true);
                field.current?.pluckAt(row, 0.5, 0.85);
              }}
            >
              {rtl ? OUD_COURSES[ci]!.ar : OUD_COURSES[ci]!.en}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
