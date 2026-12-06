"use client";

import { useEffect, useLayoutEffect, useTransition, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { Locale } from "@/lib/i18n/config";
import { href, stripLocalePrefix } from "@/lib/href";

const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

/** The same page in the other language, made ready ahead of the tap. */
export function LocaleSwitch({
  to,
  locale,
  className,
  children,
  ...rest
}: {
  to: Locale;
  locale: Locale;
  className?: string;
  children: ReactNode;
  "aria-label"?: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const query = useSearchParams().toString();
  const [pending, start] = useTransition();
  const target = href(stripLocalePrefix(pathname || "/").path, to) + (query ? `?${query}` : "");

  useEffect(() => {
    if (!pending) return;
    const root = document.documentElement;
    root.dataset.localeSwitching = "1";
    return () => {
      delete root.dataset.localeSwitching;
    };
  }, [pending]);

  return (
    <Link
      href={target}
      hrefLang={to}
      lang={to}
      // The whole page, not just its loading frame: the tap then answers at once.
      prefetch={to !== locale}
      aria-current={to === locale ? "true" : undefined}
      aria-busy={pending || undefined}
      className={className}
      {...rest}
      onClick={(e) => {
        if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        if (to === locale || pending) return;
        const secure = window.location.protocol === "https:" ? "; secure" : "";
        document.cookie = `ro_locale=${to}; path=/; samesite=lax${secure}`;
        start(() => router.push(target, { scroll: false }));
      }}
    >
      {children}
    </Link>
  );
}

/** Keeps <html> and the remembered language in step when the language changes without a reload. */
export function LocaleSync({
  locale,
  dir,
  fonts,
  skipLabel,
}: {
  locale: Locale;
  dir: string;
  fonts: string;
  skipLabel: string;
}) {
  useIsoLayoutEffect(() => {
    const root = document.documentElement;
    if (root.lang === locale && root.dir === dir) return;
    root.lang = locale;
    root.dir = dir;
    for (const c of Array.from(root.classList)) if (c.startsWith("__variable_")) root.classList.remove(c);
    root.classList.add(...fonts.split(" "));
    const skip = document.querySelector(".ro-skip-link");
    if (skip) skip.textContent = skipLabel;
    // e.g. Back across languages
    const secure = window.location.protocol === "https:" ? "; secure" : "";
    document.cookie = `ro_locale=${locale}; path=/; samesite=lax${secure}`;
  }, [locale, dir, fonts, skipLabel]);
  return null;
}
