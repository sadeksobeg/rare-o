import "../globals.css";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "RARE OUD Lab — A WORLD IN MOTION",
  robots: { index: false, follow: false, nocache: true },
};

/**
 * Isolated lab shell — outside (storefront), no header/footer/cart.
 * Fonts come from root layout CSS variables; no global token edits.
 */
export default function LabLayout({ children }: { children: React.ReactNode }) {
  return (
    <div data-lab="world-in-motion-root" className="min-h-screen bg-[var(--ink-950,#08060a)]">
      <main id="main-content">{children}</main>
    </div>
  );
}
