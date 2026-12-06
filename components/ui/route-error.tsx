"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { isStaleBuild, reloadOnce } from "@/lib/ui/build-watch";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { defaultLocale, isLocale } from "@/lib/i18n/config";
import { Button } from "@/components/ui/button";

export function RouteError({
  error,
  reset,
  homeHref,
}: {
  error: Error & { digest?: string };
  reset: () => void;
  homeHref?: string;
}) {
  const dict = useMemo(() => {
    const lang =
      typeof document !== "undefined" ? document.documentElement.lang : "ar";
    return getDictionary(isLocale(lang) ? lang : defaultLocale);
  }, []);

  // Tell support (the console's error log); a page older than the server is not reported.
  useEffect(() => {
    if (/Server Action|ChunkLoadError|Loading chunk|dynamically imported module/i.test(`${error.name} ${error.message}`)) return;
    try {
      void fetch("/api/client-error", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          message: `${error.name}: ${error.message}`.slice(0, 500),
          digest: error.digest ?? "",
          path: window.location.pathname,
          stack: (error.stack ?? "").split(/\r?\n/).slice(0, 10).join(" | "),
        }),
        keepalive: true,
      }).catch(() => {});
    } catch {
      // reporting must never get in the way
    }
  }, [error]);

  // Most errors after a release are only this: the page is older than the server.
  const [recovering, setRecovering] = useState(false);
  useEffect(() => {
    let gone = false;
    (async () => {
      const said = /Server Action|ChunkLoadError|Loading chunk|dynamically imported module/i.test(`${error.name} ${error.message}`);
      if (said || (await isStaleBuild())) {
        if (!gone && reloadOnce()) setRecovering(true);
      }
    })();
    return () => {
      gone = true;
    };
  }, [error]);

  const href = homeHref ?? "/contact";
  const homeLabel =
    href === "/admin" || href === "/trader"
      ? dict.common.goToPortal
      : dict.nav.contact;
  const isPortal = href === "/admin" || href === "/trader";

  return (
    <div
      data-portal={href === "/trader" ? "trader" : "admin"}
      data-theme="dark"
      aria-busy={recovering || undefined}
      className="ro-portal relative flex min-h-[70dvh] w-full rounded-3xl flex-col items-center justify-center bg-[color:var(--rad-c0,#0B080D)] px-6 py-16 text-center"
      style={{ color: "var(--rad-tx, #F4E7D8)" }}
    >
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse at top, color-mix(in srgb, var(--rad-ac, #C4A0EA) 14%, transparent), transparent 55%)",
        }}
        aria-hidden
      />
      <div className="relative z-10 mx-auto flex w-full max-w-lg flex-col items-center">
        <h1
          className="text-2xl font-semibold sm:text-3xl"
          style={{ fontFamily: "var(--rad-font, inherit)" }}
        >
          {dict.common.errorTitle}
        </h1>
        <p className="mt-3 text-sm" style={{ color: "var(--rad-tx2)" }}>
          {recovering ? (dict.nav.home === "Home" ? "Updating the page…" : "نحدّث الصفحة إلى آخر نسخة…") : dict.common.errorBody}
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Button type="button" variant="primary" onClick={reset}>
            {dict.common.errorRetry}
          </Button>
          <Link
            href={href}
            className="inline-flex min-h-11 items-center rounded-[11px] border px-4 text-sm font-medium"
            style={{
              borderColor: "var(--rad-bd2)",
              color: "var(--rad-tx)",
              background: "var(--rad-surface3)",
            }}
          >
            {homeLabel}
          </Link>
          {!isPortal ? (
            <Link
              href="/"
              className="inline-flex min-h-11 items-center rounded-[11px] px-4 text-sm font-medium"
              style={{ color: "var(--rad-ac)" }}
            >
              {dict.nav.home}
            </Link>
          ) : null}
        </div>
      </div>
    </div>
  );
}
