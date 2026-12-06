"use client";

import { useCart } from "@/components/storefront/cart-provider";
import { PriceBlock } from "@/components/storefront/catalog/price-block";
import { href } from "@/lib/href";
import type { Locale } from "@/lib/i18n/config";
import { localizedName } from "@/lib/utils";
import Link from "next/link";

export type AccessorySuggestItem = {
  id: string;
  slug: string;
  nameAr: string;
  nameEn: string;
  retailPrice: number | null;
  compareAtPrice: number | null;
  currency: string | null;
  stockQuantity: number | null;
  imagePath: string | null;
};

/** When the cart has an oud, offer available accessories with one-tap add. */
export function AccessorySuggest({
  locale,
  enabled,
  items,
  title,
  body,
  addLabel,
  addedLabel,
  priceOnRequest,
  wasLabel,
  nowLabel,
  onSaleLabel,
}: {
  locale: Locale;
  /** True when cart validation found an oud / instrument line. */
  enabled: boolean;
  items: AccessorySuggestItem[];
  title: string;
  body: string;
  addLabel: string;
  addedLabel: string;
  priceOnRequest: string;
  wasLabel: string;
  nowLabel: string;
  onSaleLabel: string;
}) {
  const { items: cart, addItem } = useCart();
  const open = items.filter((a) => !cart.some((c) => c.productId === a.id));
  if (!enabled || open.length === 0) return null;

  return (
    <section
      className="space-y-3 rounded-[var(--ro-r-sm)] border border-ro-border bg-ro-surface/50 px-4 py-4"
      aria-labelledby="accessory-suggest-title"
    >
      <div className="space-y-1">
        <h2 id="accessory-suggest-title" className="font-display text-lg text-ro-ink">
          {title}
        </h2>
        <p className="text-sm text-ro-muted">{body}</p>
      </div>
      <ul className="grid gap-3 sm:grid-cols-2">
        {open.map((a) => {
          const name = localizedName(locale, a.nameAr, a.nameEn, a.slug);
          const inCart = cart.some((c) => c.productId === a.id);
          return (
            <li
              key={a.id}
              className="flex items-center gap-3 rounded-[var(--ro-r-sm)] border border-ro-line/50 bg-ro-paper/80 p-2.5"
            >
              <Link
                href={href(`/product/${a.slug}`, locale)}
                className="relative size-14 shrink-0 overflow-hidden rounded-[8px] bg-ro-sunken"
              >
                {a.imagePath ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={a.imagePath} alt="" className="size-full object-cover" loading="lazy" />
                ) : null}
              </Link>
              <div className="min-w-0 flex-1 space-y-0.5">
                <Link
                  href={href(`/product/${a.slug}`, locale)}
                  className="line-clamp-1 text-sm font-medium text-ro-ink hover:text-ro-plum"
                >
                  {name}
                </Link>
                <PriceBlock
                  price={a.retailPrice}
                  compareAtPrice={a.compareAtPrice}
                  currency={a.currency}
                  locale={locale}
                  onRequestLabel={priceOnRequest}
                  wasLabel={wasLabel}
                  nowLabel={nowLabel}
                  onSaleLabel={onSaleLabel}
                  size="card"
                />
              </div>
              <button
                type="button"
                className="shrink-0 rounded-full border border-ro-plum/40 px-3 py-1.5 text-xs font-medium text-ro-plum transition-colors hover:bg-ro-plum hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ro-focus)]"
                disabled={inCart}
                onClick={() => {
                  addItem({
                    productId: a.id,
                    slug: a.slug,
                    name,
                    price: a.retailPrice ?? 0,
                    currency: a.currency ?? "USD",
                    quantity: 1,
                    imagePath: a.imagePath,
                    maxQuantity: a.stockQuantity,
                  });
                }}
              >
                {inCart ? addedLabel : addLabel}
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
