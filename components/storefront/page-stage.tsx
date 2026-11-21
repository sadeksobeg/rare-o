import type { ReactNode } from "react";
import type { Locale } from "@/lib/i18n/config";
import { cn } from "@/lib/utils";

export type StageMark =
  | "layers"
  | "rose"
  | "voyage"
  | "ear"
  | "knot"
  | "tune"
  | "offer";

function StageGlyph({ mark }: { mark: StageMark }) {
  const stroke = "currentColor";
  switch (mark) {
    case "layers":
      return (
        <svg viewBox="0 0 160 160" className="size-full" aria-hidden>
          <g fill="none" stroke={stroke} strokeWidth="1.4">
            <path d="M20 118h120" opacity="0.35" />
            <path d="M28 94h104" opacity="0.55" />
            <path d="M36 70h88" opacity="0.75" />
            <path d="M48 46h64" />
            <circle cx="80" cy="28" r="4" fill={stroke} stroke="none" />
          </g>
        </svg>
      );
    case "rose":
      return (
        <svg viewBox="0 0 160 160" className="size-full" aria-hidden>
          <g fill="none" stroke={stroke} strokeWidth="1.3">
            <circle cx="80" cy="80" r="54" opacity="0.35" />
            <circle cx="80" cy="80" r="34" opacity="0.55" />
            <path d="M80 26 L92 68 L134 68 L100 92 L112 134 L80 108 L48 134 L60 92 L26 68 L68 68 Z" />
          </g>
        </svg>
      );
    case "voyage":
      return (
        <svg viewBox="0 0 160 160" className="size-full" aria-hidden>
          <g fill="none" stroke={stroke} strokeWidth="1.4">
            <path d="M80 18c22 18 38 42 38 70 0 28-17 52-38 54-21-2-38-26-38-54 0-28 16-52 38-70Z" />
            <path d="M52 78c10 8 20 12 28 12s18-4 28-12" opacity="0.55" />
            <path d="M18 132h124" opacity="0.3" strokeDasharray="3 6" />
          </g>
        </svg>
      );
    case "ear":
      return (
        <svg viewBox="0 0 160 160" className="size-full" aria-hidden>
          <g fill="none" stroke={stroke} strokeWidth="1.35">
            <path d="M48 40c28-18 64-10 78 18 12 24 6 54-16 72" opacity="0.4" />
            <path d="M56 52c20-12 46-8 56 12 10 18 6 40-12 52" opacity="0.65" />
            <path d="M66 66c12-8 28-6 34 8 6 12 4 26-8 34" />
            <circle cx="92" cy="88" r="3.5" fill={stroke} stroke="none" />
          </g>
        </svg>
      );
    case "knot":
      return (
        <svg viewBox="0 0 160 160" className="size-full" aria-hidden>
          <g fill="none" stroke={stroke} strokeWidth="1.3">
            <path d="M28 70h104" />
            <path d="M28 80h104" opacity="0.75" />
            <path d="M28 90h104" opacity="0.55" />
            <path d="M28 100h104" opacity="0.4" />
            <rect x="58" y="62" width="44" height="46" rx="3" opacity="0.85" />
            <path d="M66 108v18M80 108v18M94 108v18" opacity="0.5" />
          </g>
        </svg>
      );
    case "tune":
      return (
        <svg viewBox="0 0 160 160" className="size-full" aria-hidden>
          <g fill="none" stroke={stroke} strokeWidth="1.35">
            <path d="M72 148V72c0-18 10-30 28-38 8-4 14-12 14-22" />
            <circle cx="114" cy="18" r="6" />
            <circle cx="96" cy="48" r="4.5" opacity="0.7" />
            <circle cx="88" cy="68" r="4.5" opacity="0.5" />
            <path d="M48 148h48" opacity="0.35" />
          </g>
        </svg>
      );
    case "offer":
      return (
        <svg viewBox="0 0 160 160" className="size-full" aria-hidden>
          <g fill="none" stroke={stroke} strokeWidth="1.3">
            <circle cx="80" cy="80" r="48" opacity="0.35" />
            <path d="M80 40l10 28h30l-24 18 9 28-25-18-25 18 9-28-24-18h30z" />
          </g>
        </svg>
      );
  }
}

/**
 * Page opening without a stacked photo: ink stage + large type + SVG mark.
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
}: {
  locale: Locale;
  eyebrow?: string;
  title: string;
  body: string;
  mark: StageMark;
  level?: 1 | 2;
  children?: ReactNode;
  className?: string;
}) {
  const isAr = locale === "ar";
  const Heading = level === 1 ? "h1" : "h2";

  return (
    <section
      data-folio-band
      className={cn(
        "relative -mx-4 -mt-10 mb-10 overflow-hidden bg-[#0B080D] text-[var(--ro-sand-100)] md:mb-14",
        className
      )}
    >
      <div
        className="pointer-events-none absolute inset-0"
        aria-hidden
        style={{
          background:
            "radial-gradient(ellipse 55% 70% at 12% 20%, color-mix(in srgb, var(--ro-plum-300) 22%, transparent), transparent 60%), linear-gradient(180deg, transparent 70%, color-mix(in srgb, #0B080D 88%, black))",
        }}
      />
      <div className="relative mx-auto grid max-w-6xl gap-10 px-6 py-14 md:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] md:items-end md:gap-12 md:px-8 md:py-20">
        <div>
          {eyebrow ? (
            <p className="ro-type-overline text-[var(--ro-plum-300)]">{eyebrow}</p>
          ) : null}
          <Heading
            className={cn(
              "max-w-[13ch] font-display leading-[1.08]",
              eyebrow ? "mt-4" : null,
              "text-[clamp(2.4rem,6.5vw,4.75rem)]"
            )}
          >
            {title}
          </Heading>
          <p className="mt-5 max-w-[42ch] text-base leading-relaxed text-[color-mix(in_srgb,var(--ro-sand-100)_78%,transparent)] md:text-lg">
            {body}
          </p>
          {children ? <div className="mt-8">{children}</div> : null}
        </div>
        <div className="relative mx-auto flex w-full max-w-[18rem] items-center justify-center md:ms-auto md:me-0 md:max-w-[22rem]">
          <div
            className="absolute inset-6 rounded-full opacity-40 blur-2xl"
            style={{
              background:
                "radial-gradient(circle, color-mix(in srgb, var(--ro-plum-300) 45%, transparent), transparent 70%)",
            }}
            aria-hidden
          />
          <div
            className={cn(
              "relative aspect-square w-full text-[color-mix(in_srgb,var(--ro-sand-100)_72%,transparent)]",
              isAr ? null : null
            )}
          >
            <StageGlyph mark={mark} />
          </div>
        </div>
      </div>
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
