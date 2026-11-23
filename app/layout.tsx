import type { Metadata } from "next";
import { fontClass } from "@/app/fonts";
import "./globals.css";
import { getRequestLocale } from "@/lib/i18n/server";
import { dirForLocale } from "@/lib/i18n/config";
import { MotionProvider } from "@/components/motion/provider";

export const metadata: Metadata = {
  title: "RARE OUD",
  description: "RARE OUD — curated string instruments and accessories",
  // app/favicon.ico removed — it triggered Next 15 "no direct app page entry
  // found for /favicon.ico" during production build. Static public/favicon.ico
  // covers /favicon.ico; app/icon.png is still auto-discovered by Next.
  icons: {
    icon: [{ url: "/favicon.ico", sizes: "any" }],
  },
  // Search Console / Bing ownership tags — set the env values on the server,
  // never commit them. Absent values emit nothing.
  verification: {
    ...(process.env.GOOGLE_SITE_VERIFICATION
      ? { google: process.env.GOOGLE_SITE_VERIFICATION }
      : {}),
    ...(process.env.BING_SITE_VERIFICATION
      ? { other: { "msvalidate.01": process.env.BING_SITE_VERIFICATION } }
      : {}),
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const locale = await getRequestLocale();
  const dir = dirForLocale(locale);

  return (
    <html
      lang={locale}
      dir={dir}
      className={fontClass(locale)}
      style={{ fontVariantNumeric: "lining-nums" }}
    >
      <body className="min-h-screen antialiased">
        <a href="#main-content" className="ro-skip-link">
          {locale === "ar" ? "تخطَّ إلى المحتوى" : "Skip to content"}
        </a>
        {process.env.RO_SKIP_MOTION_PROVIDER === "1" ? (
          children
        ) : (
          <MotionProvider>{children}</MotionProvider>
        )}
      </body>
    </html>
  );
}
