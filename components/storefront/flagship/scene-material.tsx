import Image from "next/image";
import { FLAGSHIP } from "@/components/storefront/flagship/assets";
import type { Locale } from "@/lib/i18n/config";

/** Scene 03 — Material / language of wood */
export function SceneMaterial({ locale }: { locale: Locale }) {
  const isAr = locale === "ar";

  return (
    <section
      id="material"
      data-flagship-scene="material"
      data-story="material"
      className="relative overflow-hidden border-b border-ro-border bg-ro-sunken"
    >
      <div
        lang={locale}
        dir={isAr ? "rtl" : "ltr"}
        className="mx-auto max-w-[1440px] px-5 py-16 md:px-10 md:py-24 lg:px-12"
      >
        <div className="mb-10 max-w-xl md:mb-14" data-story-material-head>
          <p className="ro-type-overline text-ro-plum">
            {isAr ? "لغة الخشب" : "The language of wood"}
          </p>
          <h2 className="mt-3 font-display text-3xl tracking-wide text-ro-ink md:text-5xl">
            {isAr ? "المادة تُروى قبل الزخرفة" : "Material before ornament"}
          </h2>
          <p className="mt-4 max-w-[40ch] text-base leading-relaxed text-ro-text-2">
            {isAr
              ? "حبة الخشب، الوردة، والأوتار — مقاييس مختلفة لمادة واحدة تُمسك بالعين قبل الأذن."
              : "Grain, rosette, and strings — different scales of one material held by the eye before the ear."}
          </p>
        </div>

        <div
          className="grid gap-3 md:grid-cols-12 md:gap-4"
          data-story-material-grid
        >
          <figure className="relative aspect-[4/5] overflow-hidden bg-[var(--ro-ink-900)] md:col-span-7 md:aspect-auto md:min-h-[32rem]">
            <Image
              src={FLAGSHIP.woodGrain}
              alt={isAr ? "حبة خشب" : "Wood grain"}
              fill
              sizes="(max-width: 768px) 100vw, 58vw"
              className="object-cover"
            />
            <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[rgba(11,8,13,0.75)] to-transparent px-5 py-6 text-sm text-[var(--ro-sand-100)]">
              01 — {isAr ? "حبة الخشب" : "Grain"}
            </figcaption>
          </figure>
          <div className="grid gap-3 md:col-span-5 md:grid-rows-2">
            <figure className="relative aspect-[5/4] overflow-hidden bg-[var(--ro-ink-900)] md:aspect-auto md:min-h-0">
              <Image
                src={FLAGSHIP.closeup}
                alt={isAr ? "وردة العود" : "Oud rosette"}
                fill
                sizes="(max-width: 768px) 100vw, 40vw"
                className="object-cover"
              />
              <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[rgba(11,8,13,0.7)] to-transparent px-4 py-4 text-xs text-[var(--ro-sand-100)]">
                02 — {isAr ? "الوردة" : "Rosette"}
              </figcaption>
            </figure>
            <figure className="relative aspect-[5/4] overflow-hidden bg-[var(--ro-ink-900)] md:aspect-auto md:min-h-0">
              <Image
                src={FLAGSHIP.strings}
                alt={isAr ? "أوتار وجسر" : "Strings and bridge"}
                fill
                sizes="(max-width: 768px) 100vw, 40vw"
                className="object-cover"
              />
              <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[rgba(11,8,13,0.7)] to-transparent px-4 py-4 text-xs text-[var(--ro-sand-100)]">
                03 — {isAr ? "الأوتار والجسر" : "Strings & bridge"}
              </figcaption>
            </figure>
          </div>
        </div>
      </div>
    </section>
  );
}
