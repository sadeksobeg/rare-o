import { TEST_CURRENCY_CODE } from "@/lib/catalog/currency";
import { discountPercent, resolveCompareAt } from "@/lib/catalog/pricing";
import { formatCurrency } from "@/lib/i18n/format";
import type { Locale } from "@/lib/i18n/config";
import { cn } from "@/lib/utils";

/** S09 — currency-formatted price; optional real compare-at from admin. */
export function PriceBlock({
  price,
  compareAtPrice,
  currency,
  locale,
  onRequestLabel,
  wasLabel,
  nowLabel,
  onSaleLabel,
  size = "card",
  className,
}: {
  price: number | null | undefined;
  compareAtPrice?: number | string | null;
  currency: string | null | undefined;
  locale: Locale;
  onRequestLabel: string;
  wasLabel?: string;
  nowLabel?: string;
  onSaleLabel?: string;
  size?: "card" | "pdp";
  className?: string;
}) {
  const { retail, compareAt, onSale } = resolveCompareAt(price, compareAtPrice);
  const pct = onSale ? discountPercent(price, compareAtPrice) : null;
  const code = currency?.trim();
  const displayCurrency =
    code && code !== TEST_CURRENCY_CODE ? code : null;
  const hasPrice = Number.isFinite(retail) && !!displayCurrency;

  if (!hasPrice) {
    return (
      <p
        className={cn(
          "font-normal text-ro-text-2",
          size === "pdp" ? "text-lg" : "text-sm",
          className
        )}
      >
        {onRequestLabel}
      </p>
    );
  }

  if (onSale && compareAt != null && wasLabel && nowLabel) {
    return (
      <div className={cn("space-y-1.5", className)}>
        <div className="flex flex-wrap items-center gap-2">
          {pct != null ? (
            <span
              className={cn(
                "inline-flex items-center rounded-full bg-[color:var(--ro-plum,#6b3a5a)] font-semibold text-white tabular-nums",
                size === "pdp" ? "px-2.5 py-1 text-sm" : "px-2 py-0.5 text-xs"
              )}
            >
              <bdi dir="ltr">−{pct}%</bdi>
            </span>
          ) : null}
          {onSaleLabel ? (
            <p className="ro-type-overline text-ro-plum">{onSaleLabel}</p>
          ) : null}
        </div>
        <p
          className={cn(
            "flex flex-wrap items-baseline gap-x-3 gap-y-1 tabular-nums",
            size === "pdp" ? "font-display text-2xl md:text-3xl" : "text-sm"
          )}
        >
          <bdi dir="ltr" className="font-semibold text-ro-ink">
            <span className="sr-only">{nowLabel}: </span>
            {formatCurrency(retail, displayCurrency, locale, onRequestLabel)}
          </bdi>
          <bdi
            dir="ltr"
            className={cn(
              "text-ro-muted line-through decoration-[color:var(--ro-plum,#6b3a5a)]/55 decoration-2",
              size === "pdp" ? "text-base font-normal md:text-lg" : "text-xs"
            )}
          >
            <span className="sr-only">{wasLabel}: </span>
            {formatCurrency(compareAt, displayCurrency, locale, onRequestLabel)}
          </bdi>
        </p>
      </div>
    );
  }

  return (
    <p
      className={cn(
        "tabular-nums text-ro-ink",
        size === "pdp"
          ? "font-display text-2xl md:text-3xl"
          : "text-sm font-semibold",
        className
      )}
    >
      <bdi dir="ltr">
        {formatCurrency(retail, displayCurrency, locale, onRequestLabel)}
      </bdi>
    </p>
  );
}
