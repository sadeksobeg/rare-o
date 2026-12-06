"use client";

import { useRef } from "react";
import { PlateFrame, usePlateMotion } from "@/components/storefront/editorial-band";
import type { Locale } from "@/lib/i18n/config";
import { cn } from "@/lib/utils";

const PLATES = [
  {
    key: "wood",
    index: "01",
    src: "/brand/plates/wood.jpg",
    aspect: "aspect-[3/4]",
    width: "w-[min(76vw,20rem)]",
    eyebrow: { ar: "الخشب", en: "The wood" },
    title: { ar: "عرقٌ يتذكّر.", en: "Grain that remembers." },
    body: {
      ar: "نختار الخشب كما يُختار الصمت: عميقاً، هادئاً، لا يبهت مع السنين.",
      en: "We choose wood the way one chooses silence: deep, quiet, and unwilling to fade.",
    },
  },
  {
    key: "rosette",
    index: "02",
    src: "/brand/plates/rosette.jpg",
    aspect: "aspect-square",
    width: "w-[min(70vw,18rem)]",
    eyebrow: { ar: "الوردة", en: "The rosette" },
    title: { ar: "نافذة الهواء.", en: "A window for the air." },
    body: {
      ar: "تُثقب يداً يداً. منها يخرج النفس، وعليها يبقى اسم الصانع.",
      en: "Pierced by hand, opening by opening. The breath leaves through it, and the maker’s name stays.",
    },
  },
  {
    key: "strings",
    index: "03",
    src: "/brand/plates/strings.jpg",
    aspect: "aspect-[3/4]",
    width: "w-[min(72vw,19rem)]",
    eyebrow: { ar: "الوتر", en: "The string" },
    title: { ar: "أدبُ التوتر.", en: "The manners of tension." },
    body: {
      ar: "خمسة مجارٍ مزدوجة وقرارٌ واحد. النايلون يلامس الضوء، والنحاس يحمل العمق.",
      en: "Five double courses and one bass. Nylon meets the light. Copper carries the depth.",
    },
  },
] as const;

export function StoryChapters({ locale }: { locale: Locale }) {
  const rootRef = useRef<HTMLElement>(null);
  const isAr = locale === "ar";
  usePlateMotion(rootRef);

  return (
    <section
      ref={rootRef}
      id="story"
      data-story="plates"
      className="scroll-mt-24 bg-[#0B080D] text-[var(--ro-sand-100)]"
    >
      <div className="mx-auto max-w-[1120px] px-6 pb-28 pt-32 md:px-12 md:pb-36 md:pt-40">
        <div data-plate-copy>
          <p className="ro-type-overline text-[var(--ro-plum-300)]">
            {isAr ? "من الخشب إلى الوتر" : "From wood to string"}
          </p>
          <h2 lang={locale} className="mt-4 max-w-[14ch] font-display text-4xl leading-tight md:text-6xl">
            {isAr ? "يُصنع ليُعمَّر." : "Made to outlast."}
          </h2>
        </div>

        <div className="mt-16 flex flex-col gap-24 md:mt-28 md:gap-32">
          {PLATES.map((plate, index) => {
            const reverse = index % 2 === 1;
            return (
              <article key={plate.key} className="grid items-center gap-8 md:grid-cols-2 md:gap-16">
                <div className={cn(reverse && "md:order-2")}>
                  <PlateFrame
                    src={plate.src}
                    alt={isAr ? plate.title.ar : plate.title.en}
                    aspect={plate.aspect}
                    width={plate.width}
                    index={plate.index}
                    caption={isAr ? plate.eyebrow.ar : plate.eyebrow.en}
                  />
                </div>
                <div
                  data-plate-copy
                  lang={locale}
                  dir={isAr ? "rtl" : "ltr"}
                  className={cn("max-w-[28rem]", reverse && "md:order-1")}
                >
                  <p className="ro-type-overline text-[var(--ro-plum-300)]">
                    {isAr ? plate.eyebrow.ar : plate.eyebrow.en}
                  </p>
                  <h3 className="mt-3 font-display text-3xl leading-tight md:text-5xl">
                    {isAr ? plate.title.ar : plate.title.en}
                  </h3>
                  <p className="mt-4 text-base leading-relaxed text-[color-mix(in_srgb,var(--ro-sand-100)_78%,transparent)] md:text-lg">
                    {isAr ? plate.body.ar : plate.body.en}
                  </p>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
