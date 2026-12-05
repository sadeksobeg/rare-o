import {
  Amiri,
  Cormorant_Garamond,
  IBM_Plex_Sans_Arabic,
  Source_Sans_3,
} from "next/font/google";
import type { Locale } from "@/lib/i18n/config";

// Decorative display faces — no preload (swap lazily; UI fonts preload below).
const amiri = Amiri({
  subsets: ["arabic", "latin"],
  weight: ["400"],
  variable: "--font-amiri",
  display: "swap",
  preload: false,
});

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["500", "600"],
  variable: "--font-cormorant",
  display: "swap",
  preload: false,
});

const source = Source_Sans_3({
  subsets: ["latin"],
  weight: ["400", "600", "700"],
  variable: "--font-source",
  display: "swap",
  preload: true,
});

const plexAr = IBM_Plex_Sans_Arabic({
  subsets: ["arabic"],
  weight: ["400", "500", "600"],
  variable: "--font-plex-ar",
  display: "swap",
  preload: true,
});

/** Only the active language's faces are applied, so the other's files never load. */
export function fontClass(locale: Locale): string {
  return locale === "ar" ? `${amiri.variable} ${plexAr.variable}` : `${cormorant.variable} ${source.variable}`;
}
