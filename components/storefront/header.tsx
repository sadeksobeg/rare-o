"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import type { Locale } from "@/lib/i18n/config";
import { useCart } from "@/components/storefront/cart-provider";
import { BrandMark } from "@/components/storefront/brand-mark";
import { cn } from "@/lib/utils";
import { href, stripLocalePrefix } from "@/lib/href";
import Link from "next/link";

/** Scroll distance (px) after which the over-hero header turns solid. */
const SCROLL_THRESHOLD = 80;

/** Routes whose first screen is a dark band (story home, PageStage heads). */
function opensOnDarkBand(path: string) {
  return (
    path === "/" ||
    ["/cart", "/catalog", "/contact", "/offers", "/request", "/shipping", "/privacy", "/terms"].some(
      (p) => path === p || path.startsWith(`${p}/`)
    )
  );
}

export function StorefrontHeader({
  dict,
  locale,
}: {
  dict: Dictionary;
  locale: Locale;
}) {
  const nextLocale: Locale = locale === "ar" ? "en" : "ar";
  const { items } = useCart();
  const cartCount = items.reduce((n, i) => n + i.quantity, 0);
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  // Start in the right mode on the server: no dark→light flash before hydration.
  const [overDark, setOverDark] = useState(() =>
    opensOnDarkBand(stripLocalePrefix(pathname || "/").path)
  );
  const [cartPulse, setCartPulse] = useState(false);
  const prevCount = useRef(cartCount);
  const { path: barePath } = stripLocalePrefix(pathname || "/");
  const isHome = barePath === "/";
  const localeSwitchHref = href(barePath, nextLocale);

  // Storytelling home: the browser reports which chapter crosses a 1px line
  // under the header (no layout reads on scroll).
  useEffect(() => {
    if (!isHome) return;
    const chapters = Array.from(document.querySelectorAll(".ro-story-dark, .ro-story-light"));
    if (chapters.length === 0) return;
    let io: IntersectionObserver | null = null;
    const watch = () => {
      io?.disconnect();
      const below = Math.max(0, window.innerHeight - 74);
      io = new IntersectionObserver(
        (entries) => {
          for (const e of entries) {
            if (e.isIntersecting) setOverDark(e.target.classList.contains("ro-story-dark"));
          }
        },
        { rootMargin: `-72px 0px -${below}px 0px`, threshold: 0 }
      );
      chapters.forEach((c) => io!.observe(c));
    };
    watch();
    window.addEventListener("resize", watch);
    return () => {
      window.removeEventListener("resize", watch);
      io?.disconnect();
    };
  }, [isHome, pathname]);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > SCROLL_THRESHOLD);
      if (isHome) return;
      const band = document.querySelector("[data-folio-band]");
      setOverDark(band ? band.getBoundingClientRect().bottom > 64 : false);
    };
    let queued = false;
    const onScrollThrottled = () => {
      if (queued) return;
      queued = true;
      requestAnimationFrame(() => {
        queued = false;
        onScroll();
      });
    };
    onScroll();
    window.addEventListener("scroll", onScrollThrottled, { passive: true });
    return () => window.removeEventListener("scroll", onScrollThrottled);
  }, [isHome, pathname]);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  useEffect(() => {
    if (cartCount > prevCount.current) {
      setCartPulse(true);
      const t = window.setTimeout(() => setCartPulse(false), 700);
      prevCount.current = cartCount;
      return () => window.clearTimeout(t);
    }
    prevCount.current = cartCount;
  }, [cartCount]);

  const isAr = locale === "ar";
  /** Arabic must never be letter-spaced or uppercased (breaks joining). */
  const navType = isAr
    ? "text-[0.9rem] tracking-normal normal-case"
    : "text-[0.68rem] tracking-[0.22em] uppercase";
  const chipType = isAr
    ? "text-[0.8rem] tracking-normal normal-case"
    : "text-[0.65rem] tracking-[0.2em] uppercase";

  const nav = [
    { key: "catalog", href: href("/catalog", locale), label: dict.nav.catalog },
    { key: "offers", href: href("/offers", locale), label: dict.nav.offers },
    {
      key: "shipping",
      href: href("/shipping", locale),
      label: dict.nav.shipping,
    },
    {
      key: "story",
      href: isHome ? "#story" : `${href("/", locale)}#story`,
      label: dict.nav.story,
    },
    {
      key: "traders",
      href: href("/trader/login", locale),
      label: dict.nav.traders,
    },
    { key: "contact", href: href("/contact", locale), label: dict.nav.contact },
  ];
  const cartAria = dict.nav.cartAria.replace("{n}", String(cartCount));

  const onInk = overDark;

  /** GlobalSearchMount listens for this on every storefront page (layout). */
  const openSearch = () => {
    window.dispatchEvent(new Event("ro:open-search"));
  };

  return (
    <header
      data-over-hero={onInk ? "true" : "false"}
      className={cn(
        "z-50 transition-[background-color,border-color,color,backdrop-filter] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none",
        /* Home: transparent only at the top. Solid ink while the dark story is underneath, cream once the light catalogue begins. */
        isHome
          ? cn(
              "fixed inset-x-0 top-0",
              onInk
                ? scrolled
                  ? "border-b border-[color-mix(in_srgb,var(--sand-200)_10%,transparent)] bg-[color-mix(in_srgb,var(--ink-950)_86%,transparent)] text-ro-cream"
                  : "border-b border-transparent bg-transparent text-ro-cream"
                : "border-b border-ro-line bg-[color-mix(in_srgb,var(--sand-100)_94%,transparent)] text-ro-black"
            )
          : cn(
              "sticky top-0",
              onInk
                ? "border-b border-transparent bg-[#0B080D] text-ro-cream"
                : scrolled
                  ? "border-b border-ro-line bg-[var(--ro-sand-100)] text-ro-black"
                  : "border-b border-transparent bg-ro-cream text-ro-black"
            )
      )}
    >
      <div
        className={cn(
          "mx-auto flex max-w-[1440px] items-center justify-between gap-4 px-5 transition-[padding] duration-500 md:gap-7 md:px-8 lg:px-12",
          scrolled || !isHome ? "py-3 md:py-3.5" : "py-4 md:py-5"
        )}
      >
        <Link
          href={href("/", locale)}
          className="group flex items-center gap-3"
          onClick={() => setOpen(false)}
        >
          <BrandMark
            variant="small"
            tone={onInk ? "on-dark" : "on-light"}
            size="md"
            priority
            className="transition-transform duration-500 group-hover:scale-[1.04]"
          />
          <span
            className={cn(
              "font-display text-[1.15rem] transition-colors duration-500 motion-reduce:transition-none md:text-[1.4rem]",
              isAr ? "tracking-normal" : "tracking-[0.28em]"
            )}
          >
            {dict.brand}
          </span>
        </Link>

        <nav
          className={cn(
            "hidden items-center gap-8 lg:flex xl:gap-10",
            navType,
            /* Solid sand (not ivory-muted rgba) so over-hero contrast stays ≥ 4.5 on ink. */
            onInk
              ? "text-[color-mix(in_srgb,var(--ro-sand-100)_88%,transparent)]"
              : "text-ro-muted"
          )}
          aria-label={dict.nav.primaryAria}
        >
          {nav.map((item) => (
            <Link
              key={item.key}
              href={item.href}
              className={cn(
                "relative py-1 transition-colors duration-300 after:absolute after:inset-x-0 after:-bottom-0.5 after:h-px after:origin-center after:scale-x-0 after:transition-transform after:duration-300 hover:after:scale-x-100",
                onInk
                  ? "hover:text-ro-cream after:bg-ro-cream"
                  : "hover:text-ro-black after:bg-ro-purple"
              )}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2.5 md:gap-4">
          <button
            type="button"
            onClick={openSearch}
            className={cn(
              "hidden border px-2.5 py-1.5 transition-all duration-300 sm:inline-flex",
              chipType,
              onInk
                ? "border-ro-line-on-dark text-ro-cream hover:border-ro-cream"
                : "border-ro-line text-ro-muted hover:border-ro-black hover:text-ro-black"
            )}
            aria-label={dict.home.search}
          >
            {dict.home.search}
          </button>

          <Link
            href={localeSwitchHref}
            className={cn(
              "min-w-[2.5rem] border px-2.5 py-1.5 text-center text-[0.65rem] tracking-[0.22em] transition-all duration-300",
              onInk
                ? "border-ro-line-on-dark text-ro-cream hover:border-ro-cream hover:bg-ro-cream hover:text-ro-black"
                : "border-ro-line text-ro-black hover:border-ro-black hover:bg-ro-black hover:text-ro-cream"
            )}
            aria-label={dict.nav.languageAria}
            hrefLang={nextLocale}
            lang={nextLocale}
          >
            {dict.common.language}
          </Link>

          <Link
            href={href("/cart", locale)}
            aria-label={cartAria}
            className={cn(
              "group relative inline-flex items-center gap-2 border border-transparent px-2.5 py-1.5 transition-all duration-300",
              chipType,
              onInk
                ? "text-ro-ivory-muted hover:border-ro-line-on-dark hover:text-ro-cream"
                : "text-ro-muted hover:border-ro-line hover:text-ro-black"
            )}
          >
            <span className="hidden transition-transform duration-300 group-hover:-translate-y-px sm:inline">
              {dict.nav.cart}
            </span>
            <span
              aria-hidden
              className={cn(
                "flex h-5 min-w-5 items-center justify-center px-1 text-[0.6rem] transition-transform duration-300",
                cartPulse && "scale-125",
                cartCount > 0
                  ? "bg-ro-purple text-ro-cream"
                  : onInk
                    ? "bg-ro-line-on-dark text-ro-cream"
                    : "bg-ro-surface text-ro-muted"
              )}
            >
              {cartCount > 99 ? "99+" : cartCount}
            </span>
          </Link>

          <button
            type="button"
            className={cn(
              "flex h-10 w-10 items-center justify-center border transition-colors lg:hidden",
              onInk
                ? "border-ro-line-on-dark text-ro-cream"
                : "border-ro-line text-ro-black hover:border-ro-black"
            )}
            aria-expanded={open}
            aria-controls="mobile-nav"
            aria-label={open ? dict.common.close : dict.common.menu}
            onClick={() => setOpen((v) => !v)}
          >
            <span className="sr-only">
              {open ? dict.common.close : dict.common.menu}
            </span>
            <span className="flex w-4 flex-col gap-1.5" aria-hidden>
              <span
                className={cn(
                  "h-px w-full bg-current transition-transform duration-300",
                  open && "translate-y-[3.5px] rotate-45"
                )}
              />
              <span
                className={cn(
                  "h-px w-full bg-current transition-opacity duration-300",
                  open && "opacity-0"
                )}
              />
              <span
                className={cn(
                  "h-px w-full bg-current transition-transform duration-300",
                  open && "-translate-y-[3.5px] -rotate-45"
                )}
              />
            </span>
          </button>
        </div>
      </div>

      <div
        id="mobile-nav"
        inert={!open ? true : undefined}
        className={cn(
          "fixed inset-0 top-[57px] z-40 bg-ro-cream text-ro-black transition-[opacity,transform] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] lg:hidden",
          open
            ? "pointer-events-auto translate-y-0 opacity-100"
            : "pointer-events-none invisible -translate-y-2 opacity-0"
        )}
        aria-hidden={!open}
      >
        <nav
          className="mx-auto flex h-full max-w-[1440px] flex-col justify-between px-5 py-8 md:px-8"
          aria-label={dict.nav.mobileAria}
        >
          <div className="flex flex-col">
            <button
              type="button"
              className="border-b border-ro-line py-6 text-start font-display text-3xl tracking-wide"
              onClick={() => {
                setOpen(false);
                openSearch();
              }}
            >
              {dict.home.search}
            </button>
            <Link
              href={href("/", locale)}
              className="font-display border-b border-ro-line py-6 text-3xl tracking-wide"
              onClick={() => setOpen(false)}
            >
              {dict.nav.home}
            </Link>
            {nav.map((item) => (
              <Link
                key={item.key}
                href={item.href}
                className="font-display border-b border-ro-line py-6 text-3xl tracking-wide"
                onClick={() => setOpen(false)}
              >
                {item.label}
              </Link>
            ))}
            <Link
              href={href("/cart", locale)}
              className="font-display border-b border-ro-line py-6 text-3xl tracking-wide text-ro-muted"
              onClick={() => setOpen(false)}
            >
              {dict.nav.cart}
              {cartCount > 0 ? ` (${cartCount})` : ""}
            </Link>
          </div>
          <div className="flex items-end justify-between gap-4 pb-8">
            <BrandMark variant="master" tone="on-light" size="lg" />
            <p
              className={cn(
                "max-w-[11rem] text-end leading-relaxed text-ro-muted",
                isAr
                  ? "text-xs tracking-normal normal-case"
                  : "text-[0.65rem] tracking-[0.14em] uppercase"
              )}
            >
              {dict.home.footerTagline}
            </p>
          </div>
        </nav>
      </div>
    </header>
  );
}
