import { DeferredBrandWallpaper } from "@/components/brand/deferred-wallpaper";
import { StorefrontHeader } from "@/components/storefront/header";
import { StorefrontFooter } from "@/components/storefront/footer";
import { StorefrontProviders } from "@/components/storefront/providers";
import { StorefrontMotionRoot } from "@/components/storefront/motion/storefront-motion-root";
import { StorefrontViewTransition } from "@/components/storefront/motion/storefront-view-transition";
import { GlobalSearchMount } from "@/components/storefront/discovery/global-search-mount";
import { NavPing } from "@/components/storefront/nav-ping";
import { LocaleSync } from "@/components/storefront/locale-switch";
import { fontClass } from "@/app/fonts";
import { dirForLocale } from "@/lib/i18n/config";
import { OfflineBanner } from "@/components/system/offline-banner";
import { getRequestDictionary } from "@/lib/i18n/server";
import { getDiscoveryProducts } from "@/lib/catalog/homepage";
import "lenis/dist/lenis.css";

/** Header, footer and providers around every public page. */
export async function StorefrontShell({
  children,
}: {
  children: React.ReactNode;
}) {
  const { locale, dict } = await getRequestDictionary();
  const discoveryProducts = await getDiscoveryProducts();

  return (
    <StorefrontProviders toastDismissLabel={dict.common.toastDismiss}>
      <StorefrontMotionRoot>
        <GlobalSearchMount dict={dict} locale={locale} products={discoveryProducts} />
        {/* No overflow-x-clip here: it forces y-clip and crops hero instruments */}
        <div className="relative flex min-h-screen flex-col bg-[var(--ro-sand-100)] text-ro-ink">
          {/* Music-note wallpaper only behind the home page (see globals.css) */}
          <div className="ro-sf-wallpaper">
            <DeferredBrandWallpaper
              tone="cream"
              patternId="ro-sf-wallpaper"
              className="z-0 opacity-[0.85]"
            />
          </div>
          <div className="relative z-10 flex min-h-screen flex-col">
            <OfflineBanner />
            <NavPing />
            <LocaleSync
              locale={locale}
              dir={dirForLocale(locale)}
              fonts={fontClass(locale)}
              skipLabel={dict.common.skipLink}
            />
            <StorefrontHeader dict={dict} locale={locale} />
            <main
              id="main-content"
              className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 has-[[data-page=home]]:max-w-none has-[[data-page=home]]:px-0 has-[[data-page=home]]:py-0"
            >
              <StorefrontViewTransition>{children}</StorefrontViewTransition>
            </main>
            <StorefrontFooter dict={dict} locale={locale} />
          </div>
        </div>
      </StorefrontMotionRoot>
    </StorefrontProviders>
  );
}
