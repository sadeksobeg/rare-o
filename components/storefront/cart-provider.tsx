"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

export type CartItem = {
  productId: string;
  slug: string;
  name: string;
  price: number;
  currency: string;
  quantity: number;
  /** Optional primary image path captured at add-time (display only). */
  imagePath?: string | null;
  /**
   * Live stock cap. `null` / omitted = untracked (soft max 99).
   * `0` = out of stock — line should be removed.
   */
  maxQuantity?: number | null;
};

type CartContextValue = {
  items: CartItem[];
  /** False until localStorage has been read (avoid empty-state flash). */
  hydrated: boolean;
  addItem: (item: CartItem) => { ok: boolean; quantity: number; capped: boolean };
  removeItem: (productId: string) => void;
  setQuantity: (productId: string, quantity: number) => void;
  /** Sync maxQuantity from server and clamp / drop lines. */
  applyStockLimits: (
    limits: Record<string, number | null>,
    removedIds?: string[]
  ) => void;
  clear: () => void;
};

const CartContext = createContext<CartContextValue | null>(null);
const STORAGE_KEY = "ro_cart_v2";
const LEGACY_KEY = "ro_cart_v1";
const SOFT_MAX = 99;

export function resolveMax(max?: number | null): number {
  if (max == null) return SOFT_MAX;
  if (!Number.isFinite(max) || max < 0) return SOFT_MAX;
  return Math.floor(max);
}

export function clampQty(quantity: number, max?: number | null): number {
  const cap = resolveMax(max);
  if (cap <= 0) return 0;
  if (!Number.isFinite(quantity)) return 1;
  return Math.max(1, Math.min(cap, Math.trunc(quantity)));
}

function normalizeItem(raw: CartItem): CartItem | null {
  if (!raw?.productId || typeof raw.productId !== "string") return null;
  const max =
    raw.maxQuantity === undefined
      ? undefined
      : raw.maxQuantity == null
        ? null
        : resolveMax(raw.maxQuantity);
  const quantity = clampQty(Number(raw.quantity) || 1, max ?? null);
  if (quantity <= 0) return null;
  return {
    productId: raw.productId,
    slug: String(raw.slug ?? ""),
    name: String(raw.name ?? ""),
    price: Number(raw.price) || 0,
    currency: String(raw.currency ?? ""),
    quantity,
    imagePath: raw.imagePath ?? null,
    maxQuantity: max === undefined ? undefined : max,
  };
}

function readStoredCart(): CartItem[] {
  try {
    const raw =
      localStorage.getItem(STORAGE_KEY) ?? localStorage.getItem(LEGACY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return (parsed as CartItem[])
      .map((item) => normalizeItem(item))
      .filter((item): item is CartItem => Boolean(item));
  } catch {
    return [];
  }
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  /** `undefined` = not hydrated yet — never write to storage in that state. */
  const [items, setItems] = useState<CartItem[] | undefined>(undefined);

  useEffect(() => {
    setItems(readStoredCart());
  }, []);

  useEffect(() => {
    if (items === undefined) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
      localStorage.removeItem(LEGACY_KEY);
    } catch {
      /* ignore quota / private mode */
    }
  }, [items]);

  const addItem = useCallback((item: CartItem) => {
    const list = items ?? [];
    const incomingMax =
      item.maxQuantity !== undefined ? item.maxQuantity : undefined;
    const existing = list.find((p) => p.productId === item.productId);
    const max =
      incomingMax !== undefined
        ? incomingMax
        : existing?.maxQuantity !== undefined
          ? existing.maxQuantity
          : null;
    const desired = (existing?.quantity ?? 0) + item.quantity;
    const nextQty = clampQty(desired || item.quantity, max);
    const result = {
      ok: nextQty > 0,
      quantity: nextQty,
      capped: nextQty < desired,
    };

    setItems((prev) => {
      const cur = prev ?? [];
      const ex = cur.find((p) => p.productId === item.productId);
      const cap =
        incomingMax !== undefined
          ? incomingMax
          : ex?.maxQuantity !== undefined
            ? ex.maxQuantity
            : null;
      if (ex) {
        const qty = clampQty(ex.quantity + item.quantity, cap);
        if (qty <= 0) return cur.filter((p) => p.productId !== item.productId);
        return cur.map((p) =>
          p.productId === item.productId
            ? {
                ...p,
                quantity: qty,
                maxQuantity: cap,
                imagePath: item.imagePath ?? p.imagePath,
                name: item.name || p.name,
                price: item.price || p.price,
                currency: item.currency || p.currency,
                slug: item.slug || p.slug,
              }
            : p
        );
      }
      const qty = clampQty(item.quantity, incomingMax ?? null);
      if (qty <= 0) return cur;
      return [...cur, { ...item, quantity: qty, maxQuantity: incomingMax ?? null }];
    });
    return result;
  }, [items]);

  const removeItem = useCallback((productId: string) => {
    setItems((prev) => (prev ?? []).filter((p) => p.productId !== productId));
  }, []);

  const setQuantity = useCallback((productId: string, quantity: number) => {
    setItems((prev) =>
      (prev ?? [])
        .map((p) => {
          if (p.productId !== productId) return p;
          const next = clampQty(quantity, p.maxQuantity ?? null);
          return { ...p, quantity: next };
        })
        .filter((p) => p.quantity > 0)
    );
  }, []);

  const applyStockLimits = useCallback(
    (limits: Record<string, number | null>, removedIds: string[] = []) => {
      const removed = new Set(removedIds);
      setItems((prev) =>
        (prev ?? [])
          .filter((p) => !removed.has(p.productId))
          .map((p) => {
            if (!(p.productId in limits)) return p;
            const max = limits[p.productId];
            const next = clampQty(p.quantity, max);
            return { ...p, maxQuantity: max, quantity: next };
          })
          .filter((p) => p.quantity > 0)
      );
    },
    []
  );

  const clear = useCallback(() => setItems([]), []);

  const resolved = items ?? [];

  const value = useMemo(
    () => ({
      items: resolved,
      hydrated: items !== undefined,
      addItem,
      removeItem,
      setQuantity,
      applyStockLimits,
      clear,
    }),
    [resolved, items, addItem, removeItem, setQuantity, applyStockLimits, clear]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within CartProvider");
  return ctx;
}
