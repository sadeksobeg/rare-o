import Image from "next/image";
import { FLAGSHIP } from "@/components/storefront/flagship/assets";
import type { Locale } from "@/lib/i18n/config";

/** Scene 04 — The art of making (atmospheric craft imagery; no false atelier claims). */
export function SceneMaking({ locale }: { locale: Locale }) {
  const isAr = locale === "ar";

  return (
    <section
      data-flagship-scene="making"
      data-story="making"
      className="relative overflow-hidden border-b border-ro-border bg-[#0B080D] text-[var(--ro-sand-100)]"
    >
      <div className="mx-auto grid max-w-[1440px] items-stretch md:grid-cols-12">
        <div
          className="relative aspect-[4/5] md:col-span-7 md:aspect-auto md:min-h-[36rem]"
          data-story-making-media
        >
          <Image
            src={FLAGSHIP.handcraft}
            alt={
              isAr
                ? "عمل يدوي على آلة وترية — صورة تحريرية"
                : "Handwork on a string instrument — editorial image"
            }
            fill
            sizes="(max-width: 768px) 100vw, 58vw"
            className="object-cover"
          />
          <div
            aria-hidden
            className="absolute inset-0 bg-gradient-to-t from-[rgba(11,8,13,0.55)] via-transparent to-[rgba(50,16,79,0.2)]"
          />
        </div>
        <div
          lang={locale}
          dir={isAr ? "rtl" : "ltr"}
          className="flex flex-col justify-center gap-6 px-5 py-14 md:col-span-5 md:px-10 md:py-20"
          data-story-making-copy
        >
          <p className="ro-type-overline text-[var(--ro-plum-300)]">
            {isAr ? "فن الصنع" : "The art of making"}
          </p>
          <h2 className="font-display text-3xl tracking-wide md:text-4xl">
            {isAr ? "اليد قبل الزخرفة" : "The hand before ornament"}
          </h2>
          <p className="max-w-[36ch] text-base leading-relaxed text-[color-mix(in_srgb,var(--ro-sand-100)_78%,transparent)]">
            {isAr
              ? "الصنعة تُرى في الصبر على المادة — لا في الادعاء. نختار صوراً تحريرية تعكس روح الحرفة دون تلفيق ورشة أو سيرة غير موثّقة."
              : "Craft is seen in patience with material — not in claims. We use editorial imagery that honors craft without inventing an unverified atelier story."}
          </p>
          <blockquote className="border-s-2 border-[var(--ro-amber-500,#b8863f)] ps-5 font-display text-xl leading-snug text-[var(--ro-sand-50)] md:text-2xl">
            {isAr
              ? "الحرفة تُرى في التفاصيل قبل أن تُسمع في النغمة."
              : "Craft is seen in the detail before it is heard in the note."}
          </blockquote>
        </div>
      </div>
    </section>
  );
}
