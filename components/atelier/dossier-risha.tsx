"use client";

import { useMemo } from "react";
import { setSoundEnabled } from "@/components/storefront/story/oud-sound";
import { StringField } from "@/components/storefront/story/string-field";
import type { Locale } from "@/lib/i18n/config";

/** Maqam Rast on C3 by position along a single string (same idea as PageStage). */
const RAST = [130.81, 146.83, 160.1, 174.61, 196.0, 220.0, 239.9, 261.63];

/** Thin single-string strip under anatomy — no multi-course spectacle or maqam panel. */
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
  const strings = useMemo(
    () => [
      {
        y: 0.5,
        width: 1.2,
        hz: (x: number) =>
          RAST[Math.min(RAST.length - 1, Math.floor(x * RAST.length))]!,
      },
    ],
    []
  );
  const ar = locale === "ar";

  return (
    <div className="ro-dossier__string-block">
      <h2 className="ro-dossier__h2">{title}</h2>
      <p className="ro-dossier__support">{lead}</p>
      <div
        className="ro-dossier__string-strip"
        onPointerDown={() => setSoundEnabled(true)}
        role="group"
        aria-label={title}
      >
        <StringField
          strings={strings}
          rtl={rtl}
          maxAmp={18}
          className="ro-story-strings absolute inset-0 h-full w-full cursor-crosshair"
        />
      </div>
      <p className="ro-dossier__string-hint">
        {ar
          ? "المس الوتر أو اسحب عليه — نغمات خفيفة لتخيّل صوت العود."
          : "Touch or drag along the string — gentle tones to imagine the oud's voice."}
      </p>
    </div>
  );
}