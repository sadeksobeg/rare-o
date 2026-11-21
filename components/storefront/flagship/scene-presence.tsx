"use client";

import Image from "next/image";
import { LogoSceneMount } from "@/components/brand/logo-scene-mount";
import { Grain } from "@/components/brand/grain";
import { ButtonLink } from "@/components/ui/button";
import { FLAGSHIP } from "@/components/storefront/flagship/assets";
import { href } from "@/lib/href";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import type { Locale } from "@/lib/i18n/config";
import { cn } from "@/lib/utils";

/**
 * Scene 01 — The Presence.
 * Instrument photography leads; LogoScene 3D is signature only (unchanged).
 */
export function ScenePresence({
  dict,
  locale,
}: {
  dict: Dictionary;
  locale: Locale;
}) {
  const isAr = locale === "ar";

  return (
    <section
      data-flagship-scene="presence"
      data-story="presence"
      className="relative isolate min-h-[100svh] overflow-hidden bg-[#0B080D] text-[var(--ro-sand-100)]"
    >
      <div className="absolute inset-0 z-0">
        <Image
          data-story-presence-photo
          src={FLAGSHIP.hero}
          alt={isAr ? "عود نادر على مسرح بصري" : "A rare oud on a visual stage"}
          fill
          priority
          sizes="100vw"
          className="object-cover object-[58%_42%] scale-105 opacity-90"
        />
        <div
          aria-hidden
          className="absolute inset-0"
          style={{
            background: [
              "linear-gradient(90deg, rgba(11,8,13,0.82) 0%, rgba(11,8,13,0.35) 42%, rgba(11,8,13,0.55) 100%)",
              "linear-gradient(180deg, rgba(11,8,13,0.45) 0%, transparent 28%, transparent 62%, rgba(11,8,13,0.88) 100%)",
              "radial-gradient(ellipse 50% 55% at 62% 48%, rgba(82,39,124,0.28), transparent 65%)",
            ].join(", "),
          }}
        />
        <div className="pointer-events-none absolute inset-0 text-[var(--ro-sand-200)] opacity-50">
          <Grain opacity={0.04} patternId="flagship-presence-grain" />
        </div>
      </div>

      <div
        dir="ltr"
        className="relative z-10 mx-auto grid min-h-[100svh] max-w-[1440px] grid-cols-1 items-end gap-8 px-6 pb-16 pt-[6.5rem] md:grid-cols-12 md:items-center md:gap-6 md:px-10 md:pb-20 md:pt-28 lg:px-12"
      >
        <div
          data-story-presence-logo
          className="relative order-1 mx-auto h-[min(36svh,16rem)] w-full max-w-[18rem] md:order-none md:col-span-4 md:mx-0 md:h-[min(52svh,24rem)] md:max-w-none"
          aria-label="RARE OUD"
        >
          <div
            aria-hidden
            className="pointer-events-none absolute inset-[-12%] rounded-full"
            style={{
              background:
                "radial-gradient(circle at 50% 48%, rgba(11,8,13,0.72) 0%, rgba(11,8,13,0.35) 48%, transparent 72%)",
            }}
          />
          <LogoSceneMount className="relative h-full w-full" />
        </div>

        <div
          data-story-presence-copy
          lang={locale}
          dir={isAr ? "rtl" : "ltr"}
          className={cn(
            "order-2 flex flex-col justify-center md:order-none md:col-span-7 md:col-start-6",
            isAr ? "text-start" : "text-left"
          )}
        >
          <p
            className={cn(
              "ro-type-overline text-[var(--ro-plum-300)]",
              !isAr && "tracking-[0.32em]"
            )}
          >
            {dict.home.heroLabel}
          </p>
          <div className="mt-3 h-px w-14 bg-[color-mix(in_srgb,var(--ro-plum-300)_70%,transparent)]" />

          <h1
            className={cn(
              "mt-6 font-[family-name:var(--ro-font-display)] font-medium text-[clamp(2.4rem,1.2rem+4vw,4.75rem)] leading-[1.22]",
              "text-[color-mix(in_srgb,var(--ro-sand-50,#fffcf8)_96%,white)]",
              isAr ? "max-w-[11ch]" : "max-w-[14ch] tracking-[-0.02em]"
            )}
          >
            {isAr ? (
              <>
                <span className="block">عودٌ نادر،</span>
                <span className="mt-1 block text-[var(--ro-plum-300)]">
                  صُنع ليبقى.
                </span>
              </>
            ) : (
              <>
                <span className="block">Rare by nature.</span>
                <span className="mt-1 block text-[var(--ro-plum-300)]">
                  Made to resonate.
                </span>
              </>
            )}
          </h1>

          <p
            className={cn(
              "mt-6 max-w-[34ch] text-[color-mix(in_srgb,var(--ro-sand-100)_88%,white)]",
              isAr ? "text-base md:text-lg md:leading-[1.75]" : "text-[1.05rem] md:leading-[1.7]"
            )}
          >
            {dict.home.sub}
          </p>

          <div className="mt-9 flex flex-wrap items-center gap-3 sm:gap-4">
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
              href="#house"
              variant="inverse-secondary"
              size="lg"
              className="rounded-full !border-[color-mix(in_srgb,var(--ro-plum-300)_45%,transparent)] !bg-transparent !text-[color-mix(in_srgb,var(--ro-sand-100)_80%,transparent)]"
            >
              {dict.nav.story}
            </ButtonLink>
          </div>
        </div>
      </div>

      <div
        data-story-presence-scroll
        className="pointer-events-none absolute inset-x-0 bottom-6 z-20 flex justify-center"
        aria-hidden
      >
        <span className="flex flex-col items-center gap-2 text-[0.65rem] uppercase tracking-[0.2em] text-[color-mix(in_srgb,var(--ro-sand-100)_55%,transparent)]">
          <span className="h-10 w-px origin-top bg-current opacity-70" />
          {isAr ? "مرّر" : "Scroll"}
        </span>
      </div>
    </section>
  );
}
