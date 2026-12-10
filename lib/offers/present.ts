import type { OfferCardData } from "@/components/offers/offer-template-card";
import type { Locale } from "@/lib/i18n/config";
import { APP_TIMEZONE } from "@/lib/i18n/format";
import { offerFrames } from "@/lib/offers/gallery";
import { offerTemplateOf } from "@/lib/offers/templates";
import { parseOfferHighlights } from "@/lib/offers/window";
import { localizedName } from "@/lib/utils";

type OfferRow = {
  id: string;
  slug: string;
  titleAr: string;
  titleEn: string;
  summaryAr: string;
  summaryEn: string;
  imagePath?: string | null;
  imagePlate?: boolean | null;
  gallery?: unknown;
  product?: unknown;
  template?: string | null;
  badgeAr?: string | null;
  badgeEn?: string | null;
  highlightsAr?: string | null;
  highlightsEn?: string | null;
  imageAltAr?: string | null;
  imageAltEn?: string | null;
  endsAt?: Date | null;
};

/** "Until 31 December" in the reader's language, Latin digits, house time zone. */
export function offerUntilLabel(endsAt: Date | null | undefined, locale: Locale): string | null {
  if (!endsAt) return null;
  const date = new Intl.DateTimeFormat(`${locale}-u-nu-latn-ca-gregory`, {
    timeZone: APP_TIMEZONE,
    day: "numeric",
    month: "long",
  }).format(endsAt);
  return locale === "ar" ? `حتى ${date}` : `Until ${date}`;
}

export function offerCardData(o: OfferRow, locale: Locale): OfferCardData {
  const frame = offerFrames(o)[0];
  const title = localizedName(locale, o.titleAr, o.titleEn, o.slug);
  const alt =
    localizedName(locale, o.imageAltAr ?? "", o.imageAltEn ?? "") || title;
  return {
    id: o.id,
    template: offerTemplateOf(o.template),
    title,
    summary: localizedName(locale, o.summaryAr, o.summaryEn),
    badge: localizedName(locale, o.badgeAr ?? "", o.badgeEn ?? ""),
    highlights: parseOfferHighlights(
      localizedName(locale, o.highlightsAr ?? "", o.highlightsEn ?? "")
    ),
    imagePath: frame?.path ?? null,
    plate: frame?.plate === true,
    imageAlt: alt,
    untilLabel: offerUntilLabel(o.endsAt, locale),
  };
}
