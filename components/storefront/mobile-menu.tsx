"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Search, ShoppingBag, X } from "lucide-react";
import { BrandMark } from "@/components/storefront/brand-mark";
import { LocaleSwitch } from "@/components/storefront/locale-switch";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import type { Locale } from "@/lib/i18n/config";
import { formatNumber } from "@/lib/i18n/format";
import { href } from "@/lib/href";
import { cn } from "@/lib/utils";

export type MenuItem = { key: string; href: string; label: string };

/**
 * Phone menu. The three lines are strings: they tighten into a cross, and every
 * destination hangs on a string of its own that is drawn as the menu opens and
 * plucked when touched. Native dialog: focus stays inside, Esc and Back close it.
 */
export function MobileMenu({
  dict,
  locale,
  items,
  cartCount,
  cartAria,
  onInk,
  onSearch,
}: {
  dict: Dictionary;
  locale: Locale;
  items: MenuItem[];
  cartCount: number;
  cartAria: string;
  onInk: boolean;
  onSearch: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const all: MenuItem[] = [{ key: "home", href: href("/", locale), label: dict.nav.home }, ...items];

  useEffect(() => {
    const el = dialog.current;
    if (!el) return;
    if (open && !el.open) {
      el.showModal();
      document.documentElement.classList.add("ro-scroll-lock");
    } else if (!open && el.open) {
      el.close();
    }
    return () => document.documentElement.classList.remove("ro-scroll-lock");
  }, [open]);

  // The page has changed underneath: the menu has done its job.
  useEffect(() => {
    setOpen(false);
    setLeaving(false);
  }, [pathname, locale]);

  const close = () => {
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (calm) return setOpen(false);
    setLeaving(true);
    window.setTimeout(() => {
      setOpen(false);
      setLeaving(false);
    }, 260);
  };

  return (
    <>
      <button
        type="button"
        className={cn("ro-burger lg:hidden", onInk ? "is-ink" : "is-light")}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={dict.common.menu}
        onClick={() => setOpen(true)}
      >
        <span aria-hidden />
        <span aria-hidden />
        <span aria-hidden />
      </button>

      <dialog
        ref={dialog}
        className="ro-menu"
        aria-label={dict.nav.mobileAria}
        data-leaving={leaving || undefined}
        data-lenis-prevent
        onCancel={(e) => {
          e.preventDefault();
          close();
        }}
        onClose={() => setOpen(false)}
      >
        <div className="ro-menu__scene" aria-hidden>
          {open ? (
            <Image src="/story/photos/oud-dark-wall.webp" alt="" fill sizes="100vw" className="object-cover" />
          ) : null}
          <span className="ro-menu__veil" />
        </div>

        <div className="ro-menu__inner">
          <div className="ro-menu__top">
            <span className="ro-menu__brand">
              <BrandMark variant="small" tone="on-dark" size="md" />
              <span className="font-display">{dict.brand}</span>
            </span>
            <button type="button" className="ro-menu__x" onClick={close} aria-label={dict.common.close}>
              <X className="size-6" strokeWidth={1.25} aria-hidden />
            </button>
          </div>

          <nav aria-label={dict.nav.mobileAria}>
            <ul className="ro-menu__list">
              {all.map((it, i) => {
                const here = !it.href.includes("#") && it.href === pathname;
                return (
                  <li key={it.key} style={{ "--i": i } as CSSProperties}>
                    <Link
                      href={it.href}
                      className="ro-menu__link"
                      aria-current={here ? "page" : undefined}
                      onClick={() => {
                        if (here || it.href.includes("#")) close();
                      }}
                    >
                      <span className="ro-menu__n" aria-hidden>
                        <bdi dir="ltr">{String(i + 1).padStart(2, "0")}</bdi>
                      </span>
                      <span className="ro-menu__t">{it.label}</span>
                    </Link>
                    <span className="ro-menu__string" aria-hidden />
                  </li>
                );
              })}
            </ul>
          </nav>

          <div className="ro-menu__foot">
            <button
              type="button"
              className="ro-menu__act"
              onClick={() => {
                setOpen(false);
                onSearch();
              }}
            >
              <Search className="size-5" strokeWidth={1.5} aria-hidden />
              {dict.home.search}
            </button>
            <Link href={href("/cart", locale)} className="ro-menu__act" aria-label={cartAria}>
              <ShoppingBag className="size-5" strokeWidth={1.5} aria-hidden />
              {dict.nav.cart}
              {cartCount > 0 ? <b>{formatNumber(cartCount, locale)}</b> : null}
            </Link>
            <div className="ro-menu__lang" role="group" aria-label={dict.nav.languageAria}>
              <LocaleSwitch to="ar" locale={locale}>
                ع
              </LocaleSwitch>
              <LocaleSwitch to="en" locale={locale}>
                EN
              </LocaleSwitch>
            </div>
          </div>
        </div>
      </dialog>
    </>
  );
}
