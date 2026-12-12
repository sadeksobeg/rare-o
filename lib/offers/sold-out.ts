/**
 * "End the offer when the stock runs out" (PublicCuratedOffer.endsWhenSoldOut).
 *
 * Each side reads the pile the admin set for it on the linked piece:
 * - customers: retail stock (Product.stockQuantity)
 * - traders: the wholesale-offer pile (Product.stockOffer) once the admin has set one
 *   (wholesaleFromOffer), otherwise retail stock, as wholesale requests do.
 * stockQuantity = null means stock is not tracked, so it never runs out.
 * Adding stock back brings the offer back by itself.
 */

export type OfferStockProduct = {
  stockQuantity: number | null;
  stockOffer: number;
  wholesaleFromOffer: boolean;
};

export type OfferSide = "public" | "trader";

/** Units left for one side, or null when stock is not tracked. */
export function offerStockLeft(p: OfferStockProduct, side: OfferSide): number | null {
  if (p.stockQuantity == null) return null;
  if (side === "trader" && p.wholesaleFromOffer) return Math.max(0, p.stockOffer);
  return Math.max(0, p.stockQuantity);
}

export function offerSoldOutFor(
  offer: { endsWhenSoldOut?: boolean | null; product?: OfferStockProduct | null },
  side: OfferSide
): boolean {
  if (!offer.endsWhenSoldOut || !offer.product) return false;
  const left = offerStockLeft(offer.product, side);
  return left !== null && left <= 0;
}

/** The sides this offer is meant for. */
export function offerSides(audience: string | null | undefined): OfferSide[] {
  if (audience === "public") return ["public"];
  if (audience === "trader") return ["trader"];
  return ["public", "trader"];
}

/** Sold out for everyone it is meant for (the admin's «نفدت الكمية»). */
export function offerSoldOutEverywhere(offer: {
  audience?: string | null;
  endsWhenSoldOut?: boolean | null;
  product?: OfferStockProduct | null;
}): boolean {
  return offerSides(offer.audience).every((side) => offerSoldOutFor(offer, side));
}

/** Prisma filter: still in stock for customers (or the option is off / not tracked). */
export function publicInStockWhere() {
  return {
    OR: [
      { endsWhenSoldOut: false },
      { productId: null },
      { product: { is: { stockQuantity: null } } },
      { product: { is: { stockQuantity: { gt: 0 } } } },
    ],
  };
}

/** Prisma filter: still in stock for traders (or the option is off / not tracked). */
export function traderInStockWhere() {
  return {
    OR: [
      { endsWhenSoldOut: false },
      { productId: null },
      { product: { is: { stockQuantity: null } } },
      { product: { is: { wholesaleFromOffer: true, stockOffer: { gt: 0 } } } },
      { product: { is: { wholesaleFromOffer: false, stockQuantity: { gt: 0 } } } },
    ],
  };
}
