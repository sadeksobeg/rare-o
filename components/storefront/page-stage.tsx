import Image from "next/image";
import type { ReactNode } from "react";
import type { Locale } from "@/lib/i18n/config";
import { cn } from "@/lib/utils";
import { StageFx } from "@/components/storefront/stage-fx";

export type StageMark =
  | "layers"
  | "rose"
  | "voyage"
  | "ear"
  | "knot"
  | "tune"
  | "offer";

/** Licensed photograph for each page opening (docs/storefront/STORY-CREDITS.md). */
const STAGE_IMAGE: Record<StageMark, string> = {
  layers: "/story/photos/ouds-hanging.webp",
  rose: "/story/photos/ney-oud-still.webp",
  offer: "/story/photos/oud-dark-wall.webp",
  voyage: "/story/photos/map-light.webp",
  ear: "/story/photos/seal-envelopes.webp",
  knot: "/story/photos/letter-pen.webp",
  tune: "/story/photos/oud-pegbox.webp",
};

/**
 * Cinematic page opening shared by the storefront pages: full-bleed licensed
 * photograph with a slow drift and parallax, rising title, and the house
 * signature — a playable string across the bottom.
 */
export function PageStage({
  locale,
  eyebrow,
  title,
  body,
  mark,
  level = 1,
  children,
  className,
  image,
  index,
}: {
  locale: Locale;
  eyebrow?: string;
  title: string;
  body: string;
  mark: StageMark;
  level?: 1 | 2;
  children?: ReactNode;
  className?: string;
  /** Override the photograph for this page. */
  image?: string;
  /** Optional chapter numeral shown before the eyebrow ("02"). */
  index?: string;
}) {
  const Heading = level === 1 ? "h1" : "h2";
  const words = title.split(" ");

  return (
    <section data-folio-band className={cn("ro-stage ro-story-dark", className)}>
      <div data-stage-media className="ro-stage__media" aria-hidden>
        <Image
          src={image ?? STAGE_IMAGE[mark]}
          alt=""
          fill
          priority
          sizes="100vw"
          className="ro-stage__img object-cover"
        />
      </div>
      <div className="ro-stage__veil" aria-hidden />

      <div data-stage-copy className="ro-stage__inner">
        {eyebrow ? (
          <div className="ro-story-mark ro-story-rise" style={{ ["--d" as string]: "0.05s" }}>
            {index ? (
              <span className="ro-story-mark__n" aria-hidden>
                <bdi dir="ltr">{index}</bdi>
              </span>
            ) : null}
            <span className="ro-story-mark__rule" aria-hidden />
            <p className="ro-story-mark__label">{eyebrow}</p>
          </div>
        ) : null}
        <Heading className="ro-stage__title">
          {words.map((w, i) => (
            <span key={`${w}-${i}`} className="ro-story-line ro-stage__line">
              <span className="ro-story-word" style={{ ["--d" as string]: `${0.12 + i * 0.07}s` }}>
                {w}
                {i < words.length - 1 ? " " : ""}
              </span>
            </span>
          ))}
        </Heading>
        <p className="ro-stage__body ro-story-rise" style={{ ["--d" as string]: "0.5s" }}>
          {body}
        </p>
        {children ? (
          <div className="ro-story-rise mt-8" style={{ ["--d" as string]: "0.65s" }}>
            {children}
          </div>
        ) : null}
      </div>

      <StageFx rtl={locale === "ar"} />
      <span className="ro-stage__cue" aria-hidden />
    </section>
  );
}

/** Elevated cream panel for commerce / forms under the ink stage. */
export function PageBody({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "relative rounded-[1.25rem] border border-ro-border bg-[color-mix(in_srgb,var(--ro-sand-100)_92%,white)] p-5 shadow-[0_24px_60px_-40px_rgba(11,8,13,0.45)] md:p-8",
        className
      )}
    >
      {children}
    </div>
  );
}

/** Fact / meta cards for shipping, contact, etc. */
export function StageFacts({
  items,
  className,
}: {
  items: Array<[string, string]>;
  className?: string;
}) {
  return (
    <ul className={cn("grid gap-3 sm:grid-cols-3", className)}>
      {items.map(([k, v], i) => (
        <li
          key={k}
          className="relative overflow-hidden rounded-[1rem] border border-[color-mix(in_srgb,var(--ro-ink-950)_12%,transparent)] bg-[#0B080D] p-5 text-[var(--ro-sand-100)]"
        >
          <span className="font-display text-2xl text-[var(--ro-plum-300)]">
            {String(i + 1).padStart(2, "0")}
          </span>
          <p className="mt-3 text-sm font-semibold">{k}</p>
          <p className="mt-1.5 text-xs leading-relaxed text-[color-mix(in_srgb,var(--ro-sand-100)_70%,transparent)]">
            {v}
          </p>
        </li>
      ))}
    </ul>
  );
}
