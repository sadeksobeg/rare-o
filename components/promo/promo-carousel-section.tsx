import { PromoCarousel, type PromoCarouselLabels, type PromoSlide } from "@/components/promo/promo-carousel";
import type { Locale } from "@/lib/i18n/config";
import { listActivePromoBands } from "@/lib/promos/service";

export const PROMO_LABELS: Record<Locale, PromoCarouselLabels> = {
  ar: {
    region: "عروض ومناسبات",
    prev: "السابق",
    next: "التالي",
    pause: "إيقاف الحركة",
    play: "تشغيل الحركة",
    slideOf: "{i} من {n}",
    days: "يوم",
    hours: "ساعة",
    minutes: "دقيقة",
    seconds: "ثانية",
    endsIn: "ينتهي العرض بعد",
  },
  en: {
    region: "Offers and occasions",
    prev: "Previous",
    next: "Next",
    pause: "Pause",
    play: "Play",
    slideOf: "{i} of {n}",
    days: "days",
    hours: "hours",
    minutes: "min",
    seconds: "sec",
    endsIn: "Offer ends in",
  },
};

type Row = Awaited<ReturnType<typeof listActivePromoBands>>[number];

/** One stored slide in the reader's language (falls back to the other language when one is empty). */
export function toPromoSlide(b: Pick<Row, "id" | "titleAr" | "titleEn" | "bodyAr" | "bodyEn" | "eyebrowAr" | "eyebrowEn" | "ctaLabelAr" | "ctaLabelEn" | "href" | "imagePath" | "tone" | "theme" | "layout" | "endsAt" | "countdown">, locale: Locale): PromoSlide {
  const pick = (a: string, e: string) => (locale === "ar" ? a || e : e || a);
  return {
    id: b.id,
    title: pick(b.titleAr, b.titleEn),
    body: pick(b.bodyAr, b.bodyEn),
    eyebrow: pick(b.eyebrowAr, b.eyebrowEn),
    cta: pick(b.ctaLabelAr, b.ctaLabelEn),
    href: b.href,
    image: b.imagePath,
    tone: b.tone,
    theme: b.theme,
    layout: b.layout,
    endsAt: b.endsAt ? b.endsAt.toISOString() : null,
    countdown: b.countdown,
  };
}

/** The live carousel for the store or for the traders; nothing at all when no slide is running. */
export async function PromoCarouselSection({ audience, locale }: { audience: "public" | "trader"; locale: Locale }) {
  let rows: Row[] = [];
  try {
    rows = await listActivePromoBands(audience);
  } catch {
    // a carousel must never take a page down
    return null;
  }
  if (!rows.length) return null;
  const slides = rows.map((b) => toPromoSlide(b, locale));
  const carousel = (
    <PromoCarousel
      slides={slides}
      labels={PROMO_LABELS[locale]}
      rtl={locale === "ar"}
      variant={audience === "trader" ? "trader" : "store"}
    />
  );
  // the store wraps it in a dark band that starts under its floating header
  return audience === "trader" ? carousel : <div className="pc-band">{carousel}</div>;
}
