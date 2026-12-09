import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { PieceWholesale } from "@/components/storefront/piece/piece-buy";
import { PieceStage } from "@/components/storefront/piece/piece-stage";
import { PriceBlock } from "@/components/storefront/catalog/price-block";
import { requireTraderSession } from "@/lib/auth/trader-session";
import { buildPiece } from "@/lib/catalog/piece";
import { getPublishedProductBySlug } from "@/lib/catalog/service";
import { getRequestDictionary } from "@/lib/i18n/server";
import { pieceCopy } from "@/lib/storefront/piece-copy";

export const dynamic = "force-dynamic";

/** The piece as a trader sees it: the same stage, ordered into a wholesale request. */
export default async function TraderPiecePage({ params }: { params: Promise<{ slug: string }> }) {
  await requireTraderSession();
  const { slug } = await params;
  const product = await getPublishedProductBySlug(slug);
  if (!product?.wholesaleEligible) notFound();
  const { locale, dict } = await getRequestDictionary();
  const ar = locale === "ar";
  const piece = await buildPiece(product, locale, dict);
  const copy = pieceCopy(locale);
  // A piece with its own wholesale-offer quantity is judged on that pile alone.
  // Any other piece keeps the earlier rule: the retail quantity and the shop flag.
  const fromOffer = product.stockQuantity != null && product.wholesaleFromOffer;
  const stock = fromOffer ? product.stockOffer : (product.stockQuantity ?? null);
  const out = fromOffer ? stock === 0 : product.availability !== "available" || stock === 0;
  const label = ar ? "أضفها إلى طلب الجملة" : "Add to wholesale request";
  return (
    <PieceStage
      piece={piece}
      locale={locale}
      crumbs={
        <nav aria-label={dict.product.breadcrumb} className="ro-pc-crumbs">
          <ol>
            <li>
              <Link href="/trader/wholesale">{dict.trader.wsTitle}</Link>
              <ChevronRight className="size-3.5 rtl:rotate-180" aria-hidden />
            </li>
            <li aria-current="page">{piece.name}</li>
          </ol>
        </nav>
      }
      buy={
        <>
          <div className="ro-pc-priceline">
            <div>
              <p className="ro-pc-ref">{ar ? "سعر التجزئة المرجعي" : "Retail reference"}</p>
              <PriceBlock
                size="pdp"
                className="ro-pc-price"
                price={product.retailPrice == null ? null : Number(product.retailPrice)}
                currency={product.currency}
                locale={locale}
                onRequestLabel={dict.product.priceOnRequest}
              />
            </div>
            <p className="ro-pc-state">
              {out ? dict.product.unavailable : stock != null ? (ar ? `المتاح الآن: ${stock}` : `In stock: ${stock}`) : ar ? "متوفرة" : "Available"}
            </p>
          </div>
          <div id="pdp-cta">
            {out ? (
              <p className="ro-pc-unavailable">{dict.product.unavailableReason}</p>
            ) : (
              <PieceWholesale productId={product.id} stock={stock} label={label} copy={copy} />
            )}
          </div>
        </>
      }
      dock={out ? undefined : <PieceWholesale compact productId={product.id} stock={stock} label={label} copy={copy} />}
    />
  );
}
