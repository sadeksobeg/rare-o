"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

/** Everyday shipping work first; the detailed tables behind "Advanced". */
const MAIN = [
  { href: "/admin/shipping", labelAr: "الوجهات والأسعار", labelEn: "Destinations & prices", exact: true },
  { href: "/admin/shipping/shipments", labelAr: "الشحنات", labelEn: "Shipments" },
  { href: "/admin/shipping/inquiries", labelAr: "الاستفسارات", labelEn: "Inquiries" },
] as const;
const ADVANCED = [
  { href: "/admin/shipping/rates", labelAr: "جدول الأسعار", labelEn: "Rate table" },
  { href: "/admin/shipping/methods", labelAr: "طرق الشحن", labelEn: "Methods" },
  { href: "/admin/shipping/countries", labelAr: "الدول", labelEn: "Countries" },
  { href: "/admin/shipping/simulator", labelAr: "جرّب السعر", labelEn: "Simulator" },
  { href: "/admin/shipping/import", labelAr: "استيراد", labelEn: "Import" },
  { href: "/admin/shipping/config", labelAr: "الإعدادات", labelEn: "Settings" },
] as const;

export function ShippingSubnav({ locale }: { locale: string }) {
  const ar = locale === "ar";
  const pathname = usePathname() || "/admin/shipping";
  const isOn = (href: string, exact?: boolean) => (exact ? pathname === href : pathname === href || pathname.startsWith(`${href}/`));
  const inAdvanced = ADVANCED.some((l) => isOn(l.href));
  return (
    <nav className="rad-shipnav" aria-label={ar ? "أقسام الشحن" : "Shipping sections"}>
      <div className="rad-subnav">
        {MAIN.map((l) => (
          <Link key={l.href} href={l.href} prefetch={false} aria-current={isOn(l.href, "exact" in l && l.exact) ? "page" : undefined}>
            {ar ? l.labelAr : l.labelEn}
          </Link>
        ))}
      </div>
      <details className="rad-shipnav__adv" open={inAdvanced || undefined}>
        <summary>{ar ? "خيارات متقدمة" : "Advanced options"}</summary>
        <div>
          {ADVANCED.map((l) => (
            <Link key={l.href} href={l.href} prefetch={false} className={cn(isOn(l.href) && "is-on")} aria-current={isOn(l.href) ? "page" : undefined}>
              {ar ? l.labelAr : l.labelEn}
            </Link>
          ))}
        </div>
      </details>
    </nav>
  );
}
