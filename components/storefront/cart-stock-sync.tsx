"use client";

import { useEffect, useRef, useState } from "react";
import { useCart } from "@/components/storefront/cart-provider";
import type { Locale } from "@/lib/i18n/config";

/**
 * On cart/request hydrate: pull live stock caps and clamp quantities.
 */
export function CartStockSync({
  locale,
  onNotice,
}: {
  locale: Locale;
  onNotice?: (message: string | null) => void;
}) {
  const { items, hydrated, applyStockLimits } = useCart();
  const ran = useRef(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!hydrated || ran.current || items.length === 0) return;
    ran.current = true;
    let cancelled = false;
    setBusy(true);
    (async () => {
      try {
        const res = await fetch("/api/cart/validate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            lines: items.map((i) => ({
              productId: i.productId,
              quantity: i.quantity,
            })),
          }),
        });
        if (!res.ok || cancelled) return;
        const data = (await res.json()) as {
          removed?: string[];
          limits?: Record<string, number | null>;
          capped?: { productId: string; maxQuantity: number }[];
        };
        const removed = Array.isArray(data.removed) ? data.removed : [];
        const limits = data.limits ?? {};
        const capped = Array.isArray(data.capped) ? data.capped : [];
        applyStockLimits(limits, removed);
        if (!onNotice) return;
        if (removed.length > 0) {
          onNotice(
            locale === "ar"
              ? "أزلنا من السلة منتجات نفدت أو لم تعد متاحة."
              : "We removed out-of-stock or unavailable products from your cart."
          );
        } else if (capped.length > 0) {
          onNotice(
            locale === "ar"
              ? "عدّلنا الكميات لتطابق المخزون المتاح حالياً."
              : "We adjusted quantities to match current stock."
          );
        } else {
          onNotice(null);
        }
      } catch {
        /* keep local cart */
      } finally {
        if (!cancelled) setBusy(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [hydrated, items, applyStockLimits, locale, onNotice]);

  return busy ? (
    <p className="sr-only" role="status">
      {locale === "ar" ? "جاري التحقق من المخزون…" : "Checking stock…"}
    </p>
  ) : null;
}
