import { isFixtureOffer } from "@/lib/offers/fixtures";
import { offerSoldOutEverywhere, type OfferStockProduct } from "@/lib/offers/sold-out";
import { offerLiveState, type OfferLiveState } from "@/lib/offers/window";

/**
 * The state the admin sees, using the same rules as the store queries, so
 * «يظهر الآن» always means visible: fixture markers hide it, and a live offer
 * whose piece ran out (with the option on) reads «نفدت الكمية».
 */
export function adminOfferState(
  o: {
    slug: string;
    status: string;
    audience?: string | null;
    startsAt?: Date | null;
    endsAt?: Date | null;
    titleAr?: string | null;
    summaryAr?: string | null;
    summaryEn?: string | null;
    endsWhenSoldOut?: boolean | null;
    product?: (Partial<OfferStockProduct> & { slug?: string | null }) | null;
  },
  now: Date = new Date()
): OfferLiveState {
  if (isFixtureOffer(o)) return "hidden";
  const state = offerLiveState(o, now);
  if (state !== "live") return state;
  const p = o.product;
  const stock: OfferStockProduct | null =
    p && p.stockOffer !== undefined && p.wholesaleFromOffer !== undefined && p.stockQuantity !== undefined
      ? { stockQuantity: p.stockQuantity, stockOffer: p.stockOffer, wholesaleFromOffer: p.wholesaleFromOffer }
      : null;
  return offerSoldOutEverywhere({ audience: o.audience, endsWhenSoldOut: o.endsWhenSoldOut, product: stock })
    ? "soldout"
    : "live";
}
