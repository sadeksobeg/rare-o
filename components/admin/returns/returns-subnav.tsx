"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

export function ReturnsSubnav({ locale, title }: { locale: string; title: string }) {
  const pathname = usePathname();
  const ar = locale === "ar";
  const sectionRoots = new Set([
    "/admin/returns/config",
    "/admin/returns/reports",
    "/admin/returns/audit",
  ]);
  const items = [
    { href: "/admin/returns", label: ar ? "نظرة عامة" : "Overview", overview: true },
    {
      href: "/admin/returns/config",
      label: ar ? "مركز التحكم" : "Control Center",
    },
    {
      href: "/admin/returns/reports",
      label: ar ? "التقارير" : "Reports",
    },
    {
      href: "/admin/returns/audit",
      label: ar ? "سجل التدقيق" : "Audit",
    },
  ];
  const isFile =
    /^\/admin\/returns\/[^/]+$/.test(pathname) && !sectionRoots.has(pathname);
  if (isFile) return null;
  return (
    <>
    <header className="rad-phead !mb-2">
      <div className="min-w-0">
        <h1>{title}</h1>
        <p>
          {ar
            ? "طلبات الإرجاع والاستبدال بعد التسليم: من رسالة العميل على واتساب حتى إغلاق الملف."
            : "Returns and exchanges after delivery: from the customer's WhatsApp message to a closed file."}
        </p>
      </div>
    </header>
    <nav className="mb-6 flex flex-wrap gap-2" aria-label={ar ? "أقسام الإرجاع" : "Returns sections"}>
      {items.map((item) => {
        const active = item.overview
          ? pathname === "/admin/returns" ||
            (/^\/admin\/returns\/[^/]+$/.test(pathname) &&
              !sectionRoots.has(pathname))
          : pathname.startsWith(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            prefetch={false}
            className={cn(
              "rounded-full border px-3 py-2 text-sm min-h-11 inline-flex items-center",
              active
                ? "border-[color:var(--rad-ac)] bg-[color:var(--rad-ac)]/15 text-[color:var(--rad-tx)]"
                : "border-[color:var(--rad-bd)] text-[color:var(--rad-tx2)] hover:text-[color:var(--rad-tx)]"
            )}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
    </>
  );
}
