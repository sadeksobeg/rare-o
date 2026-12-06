import { HandoffExplainer } from "@/components/storefront/handoff-explainer";
import { ButtonLink } from "@/components/ui/button";
import { href } from "@/lib/href";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import type { Locale } from "@/lib/i18n/config";

/**
 * Thin post-finale utility band — handoff + trader entry (no dramatic story).
 */
export function UtilityStrip({
  dict,
  locale,
}: {
  dict: Dictionary;
  locale: Locale;
}) {
  const isAr = locale === "ar";

  return (
    <section
      data-flagship-scene="utility"
      className="border-b border-ro-border bg-ro-canvas"
    >
      <div className="mx-auto grid max-w-[1440px] gap-8 px-5 py-10 md:grid-cols-12 md:items-center md:gap-10 md:px-10 md:py-12 lg:px-12">
        <div className="md:col-span-7">
          <HandoffExplainer dict={dict} compact />
        </div>
        <div
          lang={locale}
          dir={isAr ? "rtl" : "ltr"}
          className="flex flex-col gap-3 border border-ro-line bg-ro-paper p-5 md:col-span-5 md:p-6"
        >
          <p className="ro-type-overline text-ro-plum">{dict.nav.traders}</p>
          <p className="font-display text-xl tracking-wide text-ro-ink">
            {dict.home.traderBandTitle}
          </p>
          <p className="text-sm leading-relaxed text-ro-text-2">
            {dict.home.traderBandLead}
          </p>
          <ButtonLink
            href={href("/trader/login", locale)}
            variant="secondary"
            size="md"
            className="mt-1 w-fit rounded-full"
          >
            {dict.home.traderBandCta}
          </ButtonLink>
        </div>
      </div>
    </section>
  );
}
