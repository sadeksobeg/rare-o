import Image from "next/image";
import Link from "next/link";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import type { Locale } from "@/lib/i18n/config";
import type { HomepageCategory } from "@/lib/catalog/homepage";
import { SectionHeader } from "@/components/storefront/home/section-header";
import { localizedName } from "@/lib/utils";
import { href } from "@/lib/href";
import { ArrowRight } from "lucide-react";

const TIER_ART: Record<string, string> = {
  "oud-economy": "/brand/folio/sadr-full.jpg",
  "oud-mid": "/brand/folio/sadr.jpg",
  "oud-professional": "/brand/folio/shamsiya.jpg",
  "oud-vip": "/brand/folio/shamsiya-star.jpg",
  accessories: "/brand/folio/risha-pro.jpg",
  "string-instruments": "/brand/folio/awtars.jpg",
};

export function CategoryExplorer({
  dict,
  locale,
  categories,
}: {
  dict: Dictionary;
  locale: Locale;
  categories: HomepageCategory[];
}) {
  const desc = (slug: string) => {
    switch (slug) {
      case "oud-economy":
        return dict.home.categoryDescEconomy;
      case "oud-mid":
        return dict.home.categoryDescMid;
      case "oud-professional":
        return dict.home.categoryDescProfessional;
      case "oud-vip":
        return dict.home.categoryDescVip;
      case "accessories":
        return dict.home.categoryDescAccessories;
      case "string-instruments":
        return dict.home.categoryDescInstruments;
      default:
        return dict.home.categoriesCta;
    }
  };

  return (
    <section id="categories">
      <div data-story-collections-head className="will-change-transform">
        <SectionHeader
          eyebrow={dict.home.categoriesEyebrow}
          title={dict.home.categoriesTitle}
          href={href("/catalog", locale)}
          actionLabel={dict.home.viewCollection}
        />
      </div>
      <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {categories.map((category, i) => {
          const name = localizedName(
            locale,
            category.nameAr,
            category.nameEn,
            category.slug
          );
          const art = TIER_ART[category.slug] ?? "/brand/folio/sadr.jpg";
          return (
            <li
              key={category.id}
              data-story-collections-item
              className="will-change-transform"
            >
              <Link
                href={`${href("/catalog", locale)}?type=${encodeURIComponent(category.slug)}`}
                className="group relative flex min-h-[16rem] flex-col justify-end overflow-hidden rounded-[1.25rem] border border-ro-line bg-[#0B080D] text-[var(--ro-sand-100)]"
              >
                <Image
                  src={art}
                  alt=""
                  fill
                  sizes="(max-width: 768px) 100vw, 33vw"
                  className="object-cover opacity-55 transition-transform duration-700 group-hover:scale-105"
                />
                <div
                  className="absolute inset-0"
                  style={{
                    background:
                      "linear-gradient(180deg, transparent 20%, rgba(11,8,13,0.88) 78%)",
                  }}
                  aria-hidden
                />
                <div className="relative z-[1] space-y-2 p-5 md:p-6">
                  <span className="font-display text-sm text-[var(--ro-plum-300)]">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <h3 className="font-display text-2xl tracking-wide">{name}</h3>
                  <p className="text-sm leading-relaxed text-[color-mix(in_srgb,var(--ro-sand-100)_72%,transparent)]">
                    {desc(category.slug)}
                  </p>
                  <p className="flex items-center justify-between pt-2 text-xs text-[color-mix(in_srgb,var(--ro-sand-100)_58%,transparent)]">
                    <span>
                      {category.productCount} {dict.home.pieces}
                    </span>
                    <ArrowRight
                      className="size-4 transition-transform group-hover:-translate-x-0.5 rtl:rotate-180 rtl:group-hover:translate-x-0.5"
                      strokeWidth={1.5}
                      aria-hidden
                    />
                  </p>
                </div>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
