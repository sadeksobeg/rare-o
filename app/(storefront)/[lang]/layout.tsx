import "../../storefront.css";
import { notFound } from "next/navigation";
import { StorefrontShell } from "@/components/storefront/storefront-shell";
import { isLocale } from "@/lib/i18n/config";

/**
 * The language is a route segment so that changing it re-renders everything
 * below, header and footer included. Public URLs are unchanged: Arabic stays
 * unprefixed (middleware rewrites it to /ar), English stays under /en.
 */
export default async function StorefrontLangLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  return <StorefrontShell>{children}</StorefrontShell>;
}
