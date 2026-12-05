"use client";

import { useEffect, useRef, useState } from "react";
import { Check } from "lucide-react";
import { useCart } from "@/components/storefront/cart-provider";
import { Button } from "@/components/ui/button";
import { useCartToast } from "@/components/storefront/use-cart-toast";

export function AddToCartButton({
  productId,
  slug,
  name,
  price,
  currency,
  imagePath,
  maxQuantity,
  label,
  addedLabel,
  stockLimitLabel,
  variant = "plain",
}: {
  productId: string;
  slug: string;
  name: string;
  price: number;
  currency: string | null;
  imagePath?: string | null;
  /** Live stock cap; null/undefined = untracked. */
  maxQuantity?: number | null;
  label: string;
  /** `pdp`: full-width primary button that confirms with `addedLabel` for 1.5 s. */
  addedLabel?: string;
  /** Shown briefly when quantity was capped to stock. */
  stockLimitLabel?: string;
  variant?: "plain" | "pdp";
}) {
  const { addItem } = useCart();
  const notifyAdded = useCartToast();
  const [added, setAdded] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    []
  );

  const add = () => {
    const result = addItem({
      productId,
      slug,
      name,
      price,
      currency: currency ?? "",
      quantity: 1,
      imagePath: imagePath ?? null,
      maxQuantity: maxQuantity ?? null,
    });
    if (!result.ok) {
      if (stockLimitLabel) notifyAdded(name, stockLimitLabel);
      return;
    }
    notifyAdded(
      name,
      result.capped && stockLimitLabel ? stockLimitLabel : undefined
    );
  };

  if (variant === "pdp") {
    return (
      <Button
        size="lg"
        className="w-full"
        onClick={() => {
          add();
          if (!addedLabel) return;
          setAdded(true);
          if (timer.current) clearTimeout(timer.current);
          timer.current = setTimeout(() => setAdded(false), 1500);
        }}
      >
        {added && addedLabel ? (
          <>
            <Check className="size-4" aria-hidden />
            <span>{addedLabel}</span>
          </>
        ) : (
          label
        )}
      </Button>
    );
  }

  return (
    <button
      type="button"
      className="bg-ro-purple px-5 py-3 text-sm text-ro-ivory"
      onClick={add}
    >
      {label}
    </button>
  );
}
