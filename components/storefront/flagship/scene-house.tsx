import Image from "next/image";
import { FLAGSHIP } from "@/components/storefront/flagship/assets";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import type { Locale } from "@/lib/i18n/config";

/** Scene 08 — The House */
export function SceneHouse({
  dict,
  locale,
}: {
  dict: Dictionary;
  locale: Locale;
}) {
  const isAr = locale === "ar";
  const principles = [
    { label: dict.home.principleRare, body: dict.home.heroFeatRare },
    { label: dict.home.principleSelected, body: dict.home.heroFeatSelected },
    { label: dict.home.principleAuthentic, body: dict.home.heroFeatAuthentic },
    {
      label: dict.home.principleConsidered,
      body: dict.home.heroFeatConsidered,
    },
  ];

  return (
    <section
      id="house"
      data-flagship-scene="house"
      data-story="house"
      className="relative overflow-hidden border-b border-ro-border bg-ro-canvas"
    >
      <div className="mx-auto grid max-w-[1440px] items-stretch lg:grid-cols-12">
        <div
          className="relative aspect-[4/5] bg-[var(--ro-ink-900)] lg:col-span-6 lg:aspect-auto lg:min-h-[34rem]"
          data-story-house-media
        >
          <Image
            src={FLAGSHIP.atelierLight}
            alt={isAr ? "ضوء على آلة وترية" : "Light on a string instrument"}
            fill
            sizes="(max-width: 1024px) 100vw, 50vw"
            className="object-cover"
          />
        </div>
        <div
          lang={locale}
          dir={isAr ? "rtl" : "ltr"}
          className="flex flex-col justify-center gap-8 px-5 py-14 sm:px-8 md:px-10 lg:col-span-6 lg:py-20"
          data-story-house-copy
        >
          <div>
            <p className="ro-type-overline text-ro-plum">
              {isAr ? "البيت" : "The house"}
            </p>
            <h2 className="mt-3 font-display text-3xl tracking-wide text-ro-ink md:text-4xl">
              {dict.home.oudTitle}
            </h2>
            <p className="mt-4 max-w-[40ch] text-base leading-relaxed text-ro-text-2 md:text-lg">
              {dict.home.oudBody}
            </p>
          </div>
          <ul className="grid gap-5 sm:grid-cols-2">
            {principles.map((p) => (
              <li key={p.label} className="border-t border-ro-line pt-4">
                <p className="font-display text-xl tracking-wide text-ro-ink">
                  {p.label}
                </p>
                <p className="mt-2 text-sm leading-relaxed text-ro-text-2">
                  {p.body}
                </p>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
