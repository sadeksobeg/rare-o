import Link from "next/link";
import { PriceBlock } from "@/components/storefront/catalog/price-block";
import { RoImage } from "@/components/ui/ro-image";
import type { HomepageProduct } from "@/lib/catalog/homepage";
import { href } from "@/lib/href";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import type { Locale } from "@/lib/i18n/config";
import { localizedName, cn } from "@/lib/utils";

/** Scene 07 — Accessories editorial (real accessory products). */
export function SceneAccessories({
  dict,
  locale,
  products,
}: {
  dict: Dictionary;
  locale: Locale;
  products: HomepageProduct[];
}) {
  const isAr = locale === "ar";
  if (products.length === 0) return null;

  return (
    <section
      data-flagship-scene="accessories"
      data-story="accessories"
      className="relative overflow-hidden border-b border-ro-border bg-ro-sunken"
    >
      <div
        lang={locale}
        dir={isAr ? "rtl" : "ltr"}
        className="mx-auto max-w-[1440px] px-5 py-16 md:px-10 md:py-24 lg:px-12"
      >
        <div className="mb-10 max-w-xl md:mb-14" data-story-accessories-head>
          <p className="ro-type-overline text-ro-plum">
            {isAr ? "الإكسسوارات" : "Accessories"}
          </p>
          <h2 className="mt-2 font-display text-3xl tracking-wide text-ro-ink md:text-5xl">
            {isAr ? "ما يرافق الآلة" : "What accompanies the instrument"}
          </h2>
        </div>

        <ul
          className="grid gap-4 sm:grid-cols-2 lg:grid-cols-12 lg:gap-5"
          data-story-accessories-grid
        >
          {products.slice(0, 5).map((p, i) => {
            const name = localizedName(locale, p.nameAr, p.nameEn, p.slug);
            const img = p.images[0];
            const span =
              i === 0
                ? "lg:col-span-7"
                : i === 1
                  ? "lg:col-span-5"
                  : "lg:col-span-4";
            const aspect = i === 0 ? "aspect-[5/4]" : "aspect-[4/5]";
            return (
              <li key={p.id} className={cn(span)}>
                <Link
                  href={href(`/product/${p.slug}`, locale)}
                  className="group block overflow-hidden border border-ro-line bg-ro-paper"
                >
                  <div
                    className={cn(
                      "relative bg-[var(--ro-ink-900)]",
                      aspect
                    )}
                  >
                    {img?.path ? (
                      <RoImage
                        src={img.path}
                        alt={name}
                        fill
                        sizes="(max-width: 1024px) 50vw, 40vw"
                        className="object-cover transition-transform duration-700 ease-[var(--ro-ease-standard)] group-hover:scale-[1.04]"
                      />
                    ) : null}
                  </div>
                  <div className="space-y-2 p-4 md:p-5">
                    <h3 className="font-display text-xl tracking-wide group-hover:text-ro-plum">
                      {name}
                    </h3>
                    <PriceBlock
                      price={Number(p.retailPrice)}
                      compareAtPrice={
                        p.compareAtPrice != null
                          ? Number(p.compareAtPrice)
                          : null
                      }
                      currency={p.currency}
                      locale={locale}
                      onRequestLabel={dict.product.priceOnRequest}
                    />
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
