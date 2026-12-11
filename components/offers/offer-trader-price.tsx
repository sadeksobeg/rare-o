import type { Locale } from "@/lib/i18n/config";
import { formatMoney } from "@/lib/ui/trader-labels";
import { cn } from "@/lib/utils";

/** Wholesale price on a trader offer. Server-only data: never render on the public store. */
export function OfferTraderPrice({
  price,
  currency,
  locale,
  large = false,
}: {
  price: { toString(): string } | number | null | undefined;
  currency: string | null | undefined;
  locale: Locale;
  large?: boolean;
}) {
  if (price == null) return null;
  const ar = locale === "ar";
  return (
    <p className="flex flex-wrap items-baseline gap-x-2 gap-y-1" data-offer-trader-price="">
      <span className="text-xs font-semibold text-[color:var(--rad-tx3)]">
        {ar ? "سعر الجملة" : "Wholesale price"}
      </span>
      <bdi
        dir="ltr"
        className={cn(
          "font-semibold tabular-nums text-[color:var(--rad-tx)]",
          large ? "text-2xl" : "text-lg"
        )}
      >
        {formatMoney(price, currency, locale)}
      </bdi>
      <span className="text-xs text-[color:var(--rad-tx3)]">{ar ? "للقطعة" : "per piece"}</span>
    </p>
  );
}
