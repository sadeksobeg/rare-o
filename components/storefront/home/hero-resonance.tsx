"use client";

import { Grain } from "@/components/brand/grain";
import { LogoSceneMount } from "@/components/brand/logo-scene-mount";
import { ButtonLink } from "@/components/ui/button";
import { href } from "@/lib/href";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import type { Locale } from "@/lib/i18n/config";
import { cn } from "@/lib/utils";

/**
 * Hero §1 — LogoScene as presence (login mark) + craft copy.
 * One-time cinematic enter; logo carries the first viewport.
 */
export function HeroResonance({
  dict,
  locale,
}: {
  dict: Dictionary;
  locale: Locale;
  imageSrc?: string | null;
}) {
  const isAr = locale === "ar";

  return (
    <section
      className="relative isolate min-h-[100svh] overflow-hidden bg-[#0B080D] text-[var(--ro-sand-100)]"
      data-hero="resonance"
      data-story="hero"
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 z-0 motion-safe:animate-[ro-portal-ambient_9s_var(--ro-ease-resonance)_infinite]"
        style={{
          background: [
            "radial-gradient(42% 52% at 34% 42%, rgba(82,39,124,0.62), transparent 62%)",
            "radial-gradient(38% 44% at 68% 62%, rgba(184,134,63,0.2), transparent 60%)",
            "radial-gradient(70% 55% at 50% 110%, rgba(50,16,79,0.7), transparent 68%)",
            "linear-gradient(180deg, rgba(11,8,13,0.4) 0%, transparent 16%, transparent 80%, rgba(11,8,13,0.72) 100%)",
          ].join(", "),
        }}
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 z-[1] text-[var(--ro-sand-200)] opacity-60"
      >
        <Grain opacity={0.045} patternId="storefront-hero-grain" />
      </div>

      <div
        dir="ltr"
        className="relative z-10 mx-auto grid min-h-[100svh] max-w-[1440px] grid-cols-1 items-center gap-8 px-6 pb-16 pt-[5.5rem] md:grid-cols-12 md:gap-6 md:px-10 md:pb-20 md:pt-24 lg:gap-4 lg:px-12"
      >
        {/* Presence stage — larger visual share */}
        <div
          data-story-logo
          className="ro-hero-logo-presence relative z-10 order-1 flex h-[min(58svh,30rem)] w-full items-center justify-center will-change-transform md:order-none md:col-span-7 md:h-[min(82svh,44rem)]"
          role="img"
          aria-label="RARE OUD"
        >
          <div
            className="relative h-full w-full max-w-[44rem] scale-[1.06] md:scale-[1.14] lg:scale-[1.18]"
            style={{
              WebkitMaskImage:
                "radial-gradient(circle at 50% 48%, #000 46%, transparent 72%)",
              maskImage:
                "radial-gradient(circle at 50% 48%, #000 46%, transparent 72%)",
            }}
          >
            <LogoSceneMount className="h-full w-full" />
          </div>
        </div>

        <div
          data-hero-copy
          data-story-copy
          lang={locale}
          dir={isAr ? "rtl" : "ltr"}
          className={cn(
            "relative z-20 order-2 flex flex-col justify-center will-change-transform md:order-none md:col-span-5 md:ps-2 lg:ps-4",
            isAr ? "text-start" : "text-left"
          )}
          style={{ unicodeBidi: "isolate" }}
        >
          <div className="ro-hero-line-a space-y-3">
            <p
              className={cn(
                "ro-type-overline text-[var(--ro-plum-300)]",
                isAr ? "" : "tracking-[0.36em]"
              )}
            >
              {dict.home.heroLabel}
            </p>
            <div className="h-px w-14 bg-[color-mix(in_srgb,var(--ro-plum-300)_70%,transparent)]" />
          </div>

          <h1
            className={cn(
              "ro-hero-line-b mt-6 overflow-visible text-balance font-[family-name:var(--ro-font-display)] font-medium",
              "text-[clamp(2.35rem,1.4rem+3.2vw,4.25rem)] leading-[1.28]",
              "text-[color-mix(in_srgb,var(--ro-sand-50,#fffcf8)_97%,white)]",
              isAr ? "max-w-[10ch] tracking-normal" : "max-w-[11ch] tracking-[-0.02em]"
            )}
          >
            {isAr ? (
              <>
                <span className="block">عودٌ نادر</span>
                <span className="mt-1 block text-[var(--ro-plum-300)]">
                  صُنع ليبقى
                </span>
              </>
            ) : (
              <>
                <span className="block">A rare oud</span>
                <span className="mt-1 block text-[var(--ro-plum-300)]">
                  made to last
                </span>
              </>
            )}
          </h1>

          <p
            className={cn(
              "ro-hero-line-c mt-6 leading-relaxed",
              "text-[color-mix(in_srgb,var(--ro-sand-100)_90%,white)]",
              isAr
                ? "max-w-[28ch] text-[1.05rem] md:text-lg md:leading-[1.75]"
                : "max-w-[32ch] text-[1.05rem] md:text-[1.12rem] md:leading-[1.7]"
            )}
          >
            {dict.home.sub}
          </p>

          <div className="ro-hero-line-d mt-9 flex flex-wrap items-center gap-3 sm:gap-4">
            <ButtonLink
              href={href("/catalog", locale)}
              variant="inverse-primary"
              size="lg"
              ripple
              className="rounded-full !bg-[var(--ro-sand-50,#fffcf8)] !px-8 !text-[#0B080D] hover:!bg-white"
            >
              {dict.home.ctaCatalog}
            </ButtonLink>
            <ButtonLink
              href={href("/contact", locale)}
              variant="inverse-secondary"
              size="lg"
              className="rounded-full !border-[color-mix(in_srgb,var(--ro-plum-300)_45%,transparent)] !bg-transparent !text-[color-mix(in_srgb,var(--ro-sand-100)_78%,transparent)] hover:!border-[var(--ro-plum-300)] hover:!bg-[color-mix(in_srgb,var(--ro-plum-700)_24%,transparent)] hover:!text-[var(--ro-sand-100)]"
            >
              {dict.nav.contact}
            </ButtonLink>
          </div>
        </div>
      </div>

      {/* Scroll bridge into Trust chapter */}
      <div
        data-story-bridge
        aria-hidden
        className="pointer-events-none absolute inset-x-0 bottom-0 z-30 h-[42%] opacity-0"
        style={{
          background:
            "linear-gradient(to top, #0B080D 0%, color-mix(in srgb, var(--ro-plum-900) 55%, #0B080D) 42%, transparent 100%)",
        }}
      />
    </section>
  );
}
