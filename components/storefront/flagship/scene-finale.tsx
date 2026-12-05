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

/** Scene 09 — Final signature */
export function SceneFinale({
  dict,
  locale,
}: {
  dict: Dictionary;
  locale: Locale;
}) {
  const isAr = locale === "ar";

  return (
    <section
      data-flagship-scene="finale"
      data-story="finale"
      className="relative isolate min-h-[85svh] overflow-hidden bg-[#0B080D] text-[var(--ro-sand-100)]"
    >
      <div className="absolute inset-0 z-0">
        <Image
          src={FLAGSHIP.performance}
          alt={isAr ? "عود على مسرح" : "Oud on stage"}
          fill
          sizes="100vw"
          className="object-cover object-center opacity-80"
        />
        <div
          aria-hidden
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(180deg, rgba(11,8,13,0.55) 0%, rgba(11,8,13,0.35) 40%, rgba(11,8,13,0.85) 100%), radial-gradient(ellipse 45% 50% at 50% 40%, rgba(82,39,124,0.35), transparent 70%)",
          }}
        />
        <div className="pointer-events-none absolute inset-0 text-[var(--ro-sand-200)] opacity-40">
          <Grain opacity={0.04} patternId="flagship-finale-grain" />
        </div>
      </div>

      <div className="relative z-10 mx-auto flex min-h-[85svh] max-w-[1440px] flex-col items-center justify-center gap-8 px-6 py-24 text-center md:px-10">
        <div
          className="h-[min(40svh,18rem)] w-full max-w-[18rem]"
          aria-label="RARE OUD"
          data-story-finale-logo
        >
          <LogoSceneMount className="h-full w-full" />
        </div>
        <div lang={locale} dir={isAr ? "rtl" : "ltr"} data-story-finale-copy>
          <p
            className={cn(
              "ro-type-overline text-[var(--ro-plum-300)]",
              !isAr && "tracking-[0.28em]"
            )}
          >
            RARE OUD
          </p>
          <h2 className="mx-auto mt-4 max-w-[16ch] font-display text-3xl tracking-wide md:text-5xl">
            {isAr
              ? "التوقيع الأخير: الآلة، المادة، البيت."
              : "Final signature: instrument, material, house."}
          </h2>
          <div className="mt-9 flex justify-center">
            <ButtonLink
              href={href("/catalog", locale)}
              variant="inverse-primary"
              size="lg"
              ripple
              className="rounded-full !bg-[var(--ro-sand-50,#fffcf8)] !px-8 !text-[#0B080D]"
            >
              {dict.home.ctaCatalog}
            </ButtonLink>
          </div>
        </div>
      </div>
    </section>
  );
}
