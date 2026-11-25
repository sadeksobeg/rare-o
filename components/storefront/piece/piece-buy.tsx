"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, Link2, MessageCircle, Minus, Plus, Share2 } from "lucide-react";
import { useCart } from "@/components/storefront/cart-provider";
import { useCartToast } from "@/components/storefront/use-cart-toast";
import type { PieceCopy } from "@/lib/storefront/piece-copy";

export function PieceQty({ value, max, onChange, copy }: { value: number; max: number; onChange: (n: number) => void; copy: PieceCopy }) {
  return (
    <div className="ro-pc-qty" role="group" aria-label={copy.qty}>
      <button type="button" aria-label={copy.less} disabled={value <= 1} onClick={() => onChange(value - 1)}>
        <Minus className="size-4" strokeWidth={1.75} aria-hidden />
      </button>
      <output aria-live="polite">{value}</output>
      <button type="button" aria-label={copy.more} disabled={value >= max} onClick={() => onChange(value + 1)}>
        <Plus className="size-4" strokeWidth={1.75} aria-hidden />
      </button>
    </div>
  );
}

/** Adds to the request list (the store takes no payment). */
export function PieceBuy({
  item,
  stock,
  labels,
  copy,
  compact = false,
}: {
  item: { productId: string; slug: string; name: string; price: number; currency: string; imagePath: string | null };
  stock: number | null;
  labels: { add: string; short?: string; added: string; limit?: string; cart: string; cartHref: string };
  copy: PieceCopy;
  compact?: boolean;
}) {
  const { addItem } = useCart();
  const toast = useCartToast();
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);
  const timer = useRef<number>(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const max = Math.max(1, Math.min(99, stock ?? 99));
  function add() {
    const res = addItem({ ...item, quantity: qty, maxQuantity: stock });
    if (!res.ok) {
      if (labels.limit) toast(item.name, labels.limit);
      return;
    }
    toast(item.name, res.capped && labels.limit ? labels.limit : undefined);
    setAdded(true);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setAdded(false), 1800);
  }
  return (
    <div className="ro-pc-buy">
      {!compact && max > 1 ? <PieceQty value={qty} max={max} onChange={setQty} copy={copy} /> : null}
      <button type="button" className="ro-pc-cta" data-added={added || undefined} onClick={add}>
        <span>{compact ? (labels.short ?? labels.add) : labels.add}</span>
        <span aria-hidden={!added}>
          <Check className="size-5" strokeWidth={1.75} aria-hidden /> {labels.added}
        </span>
      </button>
      {!compact ? (
        <Link href={labels.cartHref} className="ro-pc-ghost">
          {labels.cart}
        </Link>
      ) : null}
    </div>
  );
}

const DRAFT_KEY = "ro-trader-wholesale-draft";

/** Trader: put the piece into the wholesale request being prepared. */
export function PieceWholesale({
  productId,
  stock,
  label,
  copy,
  compact = false,
}: {
  productId: string;
  stock: number | null;
  label: string;
  copy: PieceCopy;
  compact?: boolean;
}) {
  const router = useRouter();
  const max = Math.max(1, Math.min(10_000, stock ?? 10_000));
  const [qty, setQty] = useState(1);
  function add() {
    try {
      const draft = JSON.parse(sessionStorage.getItem(DRAFT_KEY) ?? "{}") as { qtyById?: Record<string, number> };
      const next = Math.min(max, (draft.qtyById?.[productId] ?? 0) + qty);
      sessionStorage.setItem(DRAFT_KEY, JSON.stringify({ ...draft, qtyById: { ...draft.qtyById, [productId]: next } }));
    } catch {
      /* the request page opens without it */
    }
    router.push("/trader/wholesale");
  }
  return (
    <div className="ro-pc-buy">
      {!compact && max > 1 ? <PieceQty value={qty} max={max} onChange={setQty} copy={copy} /> : null}
      <button type="button" className="ro-pc-cta" onClick={add}>
        <span>{label}</span>
      </button>
    </div>
  );
}

export function PieceShare({ name, askHref, copy }: { name: string; askHref: string | null; copy: PieceCopy }) {
  const [done, setDone] = useState(false);
  async function share() {
    const url = window.location.href;
    try {
      if (navigator.share && window.matchMedia("(pointer: coarse)").matches) {
        await navigator.share({ title: name, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setDone(true);
      window.setTimeout(() => setDone(false), 1800);
    } catch {
      /* closed by the visitor */
    }
  }
  return (
    <div className="ro-pc-hero__links">
      {askHref ? (
        <a href={askHref} target="_blank" rel="noopener noreferrer">
          <MessageCircle className="size-4" strokeWidth={1.5} aria-hidden /> {copy.ask}
        </a>
      ) : null}
      <button type="button" onClick={share}>
        {done ? <Link2 className="size-4" strokeWidth={1.5} aria-hidden /> : <Share2 className="size-4" strokeWidth={1.5} aria-hidden />}
        <span aria-live="polite">{done ? copy.copied : copy.share}</span>
      </button>
    </div>
  );
}
