import Link from "next/link";
import { AddToCartButton } from "@/components/storefront/add-to-cart-button";
import { PriceBlock } from "@/components/storefront/catalog/price-block";
import { ButtonLink } from "@/components/ui/button";
import { RoImage } from "@/components/ui/ro-image";
import type { HomepageProduct } from "@/lib/catalog/homepage";
import { href } from "@/lib/href";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import type { Locale } from "@/lib/i18n/config";
import { localizedName } from "@/lib/utils";

/** Scene 06 — Collection from real homepage data */
export function SceneCollection({
  dict,
  locale,
  featured,
  pieces,
}: {
  dict: Dictionary;
  locale: Locale;
  featured: HomepageProduct | null;
  pieces: HomepageProduct[];
}) {
  const isAr = locale === "ar";
  const side = pieces.slice(0, 3);

  return (
    <section
      data-flagship-scene="collection"
      data-story="collection"
      className="relative overflow-hidden border-b border-ro-border bg-ro-canvas"
    >
      <div
        lang={locale}
        dir={isAr ? "rtl" : "ltr"}
        className="mx-auto max-w-[1440px] px-5 py-16 md:px-10 md:py-24 lg:px-12"
      >
        <div
          className="mb-10 flex flex-wrap items-end justify-between gap-4 md:mb-14"
          data-story-collection-head
        >
          <div>
            <p className="ro-type-overline text-ro-plum">
              {dict.home.featuredEyebrow}
            </p>
            <h2 className="mt-2 font-display text-3xl tracking-wide text-ro-ink md:text-5xl">
              {isAr ? "المجموعة" : "The collection"}
            </h2>
          </div>
          <ButtonLink href={href("/catalog", locale)} variant="text" size="sm">
            {dict.home.viewCollection}
          </ButtonLink>
        </div>

        <div className="grid gap-4 lg:grid-cols-12 lg:gap-6" data-story-collection-grid>
          {featured ? (
            <article className="relative overflow-hidden border border-ro-line bg-ro-paper lg:col-span-7">
              <Link
                href={href(`/product/${featured.slug}`, locale)}
                className="relative block aspect-[4/5] bg-[var(--ro-ink-900)] md:aspect-[5/4]"
              >
                {featured.images[0]?.path ? (
                  <RoImage
                    src={featured.images[0].path}
                    alt={localizedName(
                      locale,
                      featured.nameAr,
                      featured.nameEn,
                      featured.slug
                    )}
                    fill
                    sizes="(max-width: 1024px) 100vw, 58vw"
                    className="object-cover transition-transform duration-700 ease-[var(--ro-ease-standard)] hover:scale-[1.03]"
                  />
                ) : null}
              </Link>
              <div className="space-y-3 p-5 md:p-7">
                <p className="ro-type-overline text-ro-plum">
                  {localizedName(
                    locale,
                    featured.category.nameAr,
                    featured.category.nameEn
                  )}
                </p>
                <h3 className="font-display text-2xl tracking-wide md:text-3xl">
                  <Link
                    href={href(`/product/${featured.slug}`, locale)}
                    className="hover:text-ro-plum"
                  >
                    {localizedName(
                      locale,
                      featured.nameAr,
                      featured.nameEn,
                      featured.slug
                    )}
                  </Link>
                </h3>
                <div className="flex flex-wrap items-center gap-3">
                  <PriceBlock
                    price={Number(featured.retailPrice)}
                    compareAtPrice={
                      featured.compareAtPrice != null
                        ? Number(featured.compareAtPrice)
                        : null
                    }
                    currency={featured.currency}
                    locale={locale}
                    onRequestLabel={dict.product.priceOnRequest}
                  />
                  {featured.availability !== "unavailable" ? (
                    <AddToCartButton
                      productId={featured.id}
                      slug={featured.slug}
                      name={localizedName(
                        locale,
                        featured.nameAr,
                        featured.nameEn,
                        featured.slug
                      )}
                      price={Number(featured.retailPrice) || 0}
                      currency={featured.currency}
                      imagePath={featured.images[0]?.path}
                      maxQuantity={featured.stockQuantity}
                      label={dict.product.addToCart}
                    />
                  ) : null}
                </div>
              </div>
            </article>
          ) : null}

          <div className={`flex flex-col gap-4 ${featured ? "lg:col-span-5" : "lg:col-span-12"}`}>
            {side.map((p) => {
              const name = localizedName(locale, p.nameAr, p.nameEn, p.slug);
              const img = p.images[0];
              return (
                <article
                  key={p.id}
                  className="grid grid-cols-[7rem_1fr] gap-0 overflow-hidden border border-ro-line bg-ro-paper sm:grid-cols-[9rem_1fr]"
                >
                  <Link
                    href={href(`/product/${p.slug}`, locale)}
                    className="relative aspect-[4/5] bg-[var(--ro-ink-900)] sm:aspect-auto sm:min-h-[7.5rem]"
                  >
                    {img?.path ? (
                      <RoImage
                        src={img.path}
                        alt={name}
                        fill
                        sizes="144px"
                        className="object-cover"
                      />
                    ) : null}
                  </Link>
                  <div className="flex flex-col justify-center gap-2 p-4">
                    <h3 className="font-display text-lg tracking-wide">
                      <Link
                        href={href(`/product/${p.slug}`, locale)}
                        className="hover:text-ro-plum"
                      >
                        {name}
                      </Link>
                    </h3>
                    <PriceBlock
                      price={Number(p.retailPrice)}
                      compareAtPrice={
                        p.compareAtPrice != null ? Number(p.compareAtPrice) : null
                      }
                      currency={p.currency}
                      locale={locale}
                      onRequestLabel={dict.product.priceOnRequest}
                    />
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
