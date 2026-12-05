"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

export function ReturnsSubnav({ locale }: { locale: string }) {
  const pathname = usePathname();
  const ar = locale === "ar";
  const items = [
    { href: "/admin/returns", label: ar ? "لوحة الطلبات" : "Request board" },
    {
      href: "/admin/returns/config",
      label: ar ? "ختم العناية والطبقات" : "Care seal & tiers",
    },
  ];
  return (
    <nav className="mb-6 flex flex-wrap gap-2" aria-label={ar ? "أقسام الإرجاع" : "Returns sections"}>
      {items.map((item) => {
        const active =
          item.href === "/admin/returns"
            ? pathname === "/admin/returns" || /^\/admin\/returns\/[^/]+$/.test(pathname)
            : pathname.startsWith(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            prefetch={false}
            className={cn(
              "rounded-full border px-3 py-2 text-sm min-h-11 inline-flex items-center",
              active
                ? "border-[color:var(--rad-accent)] bg-[color:var(--rad-accent)]/15 text-[color:var(--rad-tx)]"
                : "border-[color:var(--rad-bd)] text-[color:var(--rad-tx2)] hover:text-[color:var(--rad-tx)]"
            )}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
