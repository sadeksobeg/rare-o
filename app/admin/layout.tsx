import type { Metadata } from "next";
import "../globals.css";

/** Lets the admin be added to a phone's home screen, which iPhone needs for notifications. */
export const metadata: Metadata = {
  manifest: "/admin.webmanifest",
  appleWebApp: { capable: true, title: "RARE OUD" },
};

/** Full stylesheet; the public pages have their own trimmed one (app/storefront.css). */
export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
