"use client";

import {
  useCallback,
  useEffect,
  type MouseEvent,
  type ReactNode,
} from "react";
import { usePathname, useRouter } from "next/navigation";
import { useStorefrontMotion } from "@/components/storefront/motion/storefront-motion-context";

type DocWithVT = Document & {
  startViewTransition?: (cb: () => void) => { finished: Promise<void> };
};

function isStorefrontPath(href: string) {
  if (
    href.startsWith("/admin") ||
    href.startsWith("/trader") ||
    href.startsWith("/api") ||
    href.startsWith("mailto:") ||
    href.startsWith("tel:") ||
    href.startsWith("#")
  ) {
    return false;
  }
  return href.startsWith("/") || href.startsWith("http://localhost");
}

/**
 * Soft View Transitions between storefront routes.
 * Intercepts same-origin navigations when the browser supports VT and motion is full.
 */
export function StorefrontViewTransition({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { cinematic } = useStorefrontMotion();

  const navigate = useCallback(
    (href: string) => {
      const doc = document as DocWithVT;
      if (!cinematic || typeof doc.startViewTransition !== "function") {
        router.push(href);
        return;
      }
      doc.startViewTransition(() => {
        router.push(href);
      });
    },
    [cinematic, router]
  );

  useEffect(() => {
    if (!cinematic) {
      delete document.documentElement.dataset.sfVt;
      return;
    }
    document.documentElement.dataset.sfVt = "1";

    const onClick = (e: MouseEvent | globalThis.MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0) return;
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const target = e.target as Element | null;
      const a = target?.closest?.("a") as HTMLAnchorElement | null;
      if (!a || a.target === "_blank" || a.hasAttribute("download")) return;
      const raw = a.getAttribute("href");
      if (!raw || !isStorefrontPath(raw)) return;

      let url: URL;
      try {
        url = new URL(raw, window.location.origin);
      } catch {
        return;
      }
      if (url.origin !== window.location.origin) return;
      if (url.pathname === pathname && url.search === window.location.search) {
        return;
      }

      e.preventDefault();
      navigate(`${url.pathname}${url.search}${url.hash}`);
    };

    document.addEventListener("click", onClick);
    return () => {
      document.removeEventListener("click", onClick);
      delete document.documentElement.dataset.sfVt;
    };
  }, [cinematic, navigate, pathname]);

  return (
    <div
      data-sf-page={pathname}
      className="sf-vt-root min-h-0 flex-1"
      style={
        cinematic
          ? ({ viewTransitionName: "sf-main" } as React.CSSProperties)
          : undefined
      }
    >
      {children}
    </div>
  );
}
