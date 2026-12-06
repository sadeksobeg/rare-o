import Link from "next/link";
import { PriceBlock } from "@/components/storefront/catalog/price-block";
import { href } from "@/lib/href";
import { objectPositionStyle } from "@/lib/catalog/image-focal";
import type { Locale } from "@/lib/i18n/config";
import { localizedName } from "@/lib/utils";

type Row = {
  id: string;
  slug: string;
  nameAr: string;
  nameEn: string;
  retailPrice: { toString(): string } | number | string | null;
  currency: string | null;
  images: { path: string; kind: string; focalX?: number; focalY?: number }[];
};

export function PieceRelated({
  products,
  locale,
  title,
  onRequestLabel,
}: {
  products: Row[];
  locale: Locale;
  title: string;
  onRequestLabel: string;
}) {
  if (products.length === 0) return null;
  return (
    <section className="ro-pc-rel ro-story-dark" aria-labelledby="piece-related">
      <h2 id="piece-related" className="ro-pc-h2">
        {title}
      </h2>
      <ul>
        {products.map((p) => {
          const img = p.images.find((i) => i.kind === "image");
          const name = localizedName(locale, p.nameAr, p.nameEn) || p.slug;
          return (
            <li key={p.id}>
              <Link href={href(`/product/${p.slug}`, locale)}>
                <span className="ro-pc-rel__img">
                  {img ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={img.path}
                      alt=""
                      loading="lazy"
                      decoding="async"
                      style={objectPositionStyle(img.focalX, img.focalY)}
                    />
                  ) : null}
                </span>
                <b>{name}</b>
                <PriceBlock price={p.retailPrice == null ? null : Number(p.retailPrice)} currency={p.currency} locale={locale} onRequestLabel={onRequestLabel} />
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
