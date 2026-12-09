"use client";

import Link from "next/link";
import { ArrowUpLeft, ArrowUpRight } from "lucide-react";
import type { Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import type { CatalogCardProduct } from "@/components/storefront/catalog/product-card";
import { ProductBadges } from "@/components/storefront/catalog/product-badges";
import { QuickAddButton } from "@/components/storefront/catalog/quick-add-button";
import { RoImage } from "@/components/ui/ro-image";
import { RosetteMark } from "@/components/storefront/story/story-bits";
import { formatCurrency } from "@/lib/i18n/format";
import { href } from "@/lib/href";
import { localizedName } from "@/lib/utils";

/** Seed stock mislabelled as oud — never shown as a product photo. */
const usable = (p: string) => !p.startsWith("/brand/instruments/");

function num(v: CatalogCardProduct["retailPrice"]) {
  if (v == null) return null;
  const n = Number(typeof v === "object" ? v.toString() : v);
  return Number.isFinite(n) ? n : null;
}

/** Catalog cards for the dark salon: tilt, light sheen, second photo, quick add. */
export function SalonGrid({
  products,
  locale,
  dict,
}: {
  products: CatalogCardProduct[];
  locale: Locale;
  dict: Dictionary;
}) {
  const Arrow = locale === "ar" ? ArrowUpLeft : ArrowUpRight;

  const tilt = (e: React.PointerEvent<HTMLElement>) => {
    if (e.pointerType !== "mouse") return;
    const el = e.currentTarget;
    const r = el.getBoundingClientRect();
    el.style.setProperty("--mx", ((e.clientX - r.left) / r.width).toFixed(3));
    el.style.setProperty("--my", ((e.clientY - r.top) / r.height).toFixed(3));
  };
  const untilt = (e: React.PointerEvent<HTMLElement>) => {
    e.currentTarget.style.setProperty("--mx", "0.5");
    e.currentTarget.style.setProperty("--my", "0.5");
  };

  return (
    <ul className="ro-salon__grid">
      {products.map((p, i) => {
        const name = localizedName(locale, p.nameAr, p.nameEn, p.slug);
        const modelName = localizedName(locale, p.modelNameAr ?? "", p.modelNameEn ?? "");
        const modelNumber = (p.modelNumber ?? "").trim();
        const imgs = p.images.filter((m) => (m.kind ?? "image") === "image" && usable(m.path));
        const [a, b] = imgs;
        const price = num(p.retailPrice);
        const was = num(p.compareAtPrice ?? null);
        const available = p.availability !== "unavailable";
        const category = p.category ? localizedName(locale, p.category.nameAr, p.category.nameEn) : "";
        return (
          <li key={p.id} className="ro-salon-card" style={{ ["--i" as string]: String(i % 6) }}>
            <article onPointerMove={tilt} onPointerLeave={untilt} className="ro-salon-card__inner">
              <div className="ro-salon-card__frame">
                {a ? (
                  <RoImage
                    src={a.path}
                    alt={locale === "ar" ? a.altAr || name : a.altEn || name}
                    fill
                    sizes="(min-width: 1280px) 26vw, (min-width: 768px) 40vw, 90vw"
                    className="ro-salon-card__img object-cover"
                  />
                ) : (
                  <div className="ro-story-card__blank absolute inset-0 grid place-items-center" aria-hidden>
                    <RosetteMark className="w-1/2 opacity-70" />
                  </div>
                )}
                {b ? (
                  <RoImage src={b.path} alt="" fill sizes="(min-width: 1280px) 26vw, 40vw" className="ro-salon-card__img2 object-cover" />
                ) : null}
                <span className="ro-salon-card__sheen" aria-hidden />
                <ProductBadges
                  product={{
                    badgeNew: p.badgeNew,
                    badgeFeatured: p.badgeFeatured,
                    badgeSale: p.badgeSale,
                    retailPrice: price,
                    compareAtPrice: was,
                    categorySlug: p.category?.slug,
                  }}
                  locale={locale}
                />
                {available ? (
                  <QuickAddButton
                    productId={p.id}
                    slug={p.slug}
                    name={name}
                    price={price ?? 0}
                    currency={p.currency ?? ""}
                    imagePath={a?.path ?? null}
                    maxQuantity={p.stockQuantity ?? null}
                    label={dict.catalog.quickAdd}
                    addedLabel={dict.catalog.quickAdded.replace("{name}", name)}
                    className="absolute bottom-3 end-3 z-10"
                  />
                ) : (
                  <span className="ro-salon-card__soldout">{dict.product.unavailable}</span>
                )}
                {modelNumber ? (
                  <span className="ro-salon-card__stamp" aria-hidden>
                    <bdi dir="ltr">{modelNumber}</bdi>
                  </span>
                ) : null}
              </div>

              <div className="ro-salon-card__meta">
                {category ? <p className="ro-salon-card__cat">{category}</p> : null}
                <h3 className="ro-salon-card__name">
                  <Link href={href(`/product/${p.slug}`, locale)} className="ro-salon-card__link">
                    {name}
                  </Link>
                </h3>
                {modelName || modelNumber ? (
                  <p className="ro-salon-card__model">
                    {modelName ? <span>{modelName}</span> : null}
                    {modelNumber ? <bdi dir="ltr" className="ro-salon-card__model-no">{modelNumber}</bdi> : null}
                  </p>
                ) : null}
                <div className="ro-salon-card__row">
                  <p className="ro-salon-card__price">
                    {formatCurrency(price, p.currency, locale, dict.product.priceOnRequest)}
                    {was && price != null && was > price ? (
                      <s className="ro-salon-card__was">{formatCurrency(was, p.currency, locale, "")}</s>
                    ) : null}
                  </p>
                  <span className="ro-salon-card__more" aria-hidden>
                    <Arrow className="size-4" strokeWidth={1.5} />
                  </span>
                </div>
              </div>
            </article>
          </li>
        );
      })}
    </ul>
  );
}
