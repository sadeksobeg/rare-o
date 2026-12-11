import type { Prisma } from "@prisma/client";

/** Action prefixes shown as "areas" in the security-log filter. */
export const AUDIT_AREAS: { id: string; ar: string; en: string }[] = [
  { id: "admin.", ar: "الدخول والأمان", en: "Sign-in & security" },
  { id: "staff.", ar: "الحسابات والفريق", en: "Accounts & team" },
  { id: "support.", ar: "أدوات الدعم", en: "Support tools" },
  { id: "product.", ar: "المنتجات والصور", en: "Products & images" },
  { id: "category.", ar: "الفئات", en: "Categories" },
  { id: "inventory.", ar: "المخزون", en: "Inventory" },
  { id: "retail.", ar: "طلبات التجزئة", en: "Retail orders" },
  { id: "wholesale.", ar: "الجملة", en: "Wholesale" },
  { id: "deal.", ar: "صفقات التجّار", en: "Trader deals" },
  { id: "brokerage.", ar: "الوساطة", en: "Brokerage" },
  { id: "offer", ar: "العروض", en: "Offers" },
  { id: "promo.", ar: "شرائط العروض", en: "Promo bands" },
  { id: "trader.", ar: "التجّار", en: "Traders" },
  { id: "customer.", ar: "العملاء", en: "Customers" },
  { id: "whatsapp.", ar: "واتساب", en: "WhatsApp" },
  { id: "returns.", ar: "الإرجاع", en: "Returns" },
  { id: "invoice.", ar: "الفواتير", en: "Invoices" },
  { id: "refund.", ar: "الاسترداد", en: "Refunds" },
  { id: "atelier.", ar: "الأتيليه", en: "Atelier" },
  { id: "restore.", ar: "الاستعادة", en: "Restores" },
];

export type AuditFilters = { who?: string; area?: string; q?: string; from?: string; to?: string; page?: string };

function dayStart(s?: string): Date | undefined {
  if (!s || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return undefined;
  const d = new Date(`${s}T00:00:00.000Z`);
  return Number.isNaN(d.getTime()) ? undefined : d;
}

/** Reads the filter fields from a URL's search params (page or export). */
export function auditFiltersFrom(sp: URLSearchParams | Record<string, string | string[] | undefined>): AuditFilters {
  const get = (k: string) => {
    const v = sp instanceof URLSearchParams ? sp.get(k) : sp[k];
    return typeof v === "string" && v.trim() ? v.trim().slice(0, 120) : undefined;
  };
  // `action` is the old single filter; it still works as a search.
  return { who: get("who"), area: get("area"), q: get("q") ?? get("action"), from: get("from"), to: get("to"), page: get("page") };
}

export function auditWhere(f: AuditFilters): Prisma.AdminAuditLogWhereInput {
  const and: Prisma.AdminAuditLogWhereInput[] = [];
  if (f.who) and.push({ adminId: f.who });
  if (f.area && AUDIT_AREAS.some((a) => a.id === f.area)) and.push({ action: { startsWith: f.area } });
  if (f.q) {
    and.push({
      OR: [
        { action: { contains: f.q, mode: "insensitive" } },
        { target: { contains: f.q, mode: "insensitive" } },
        { metaJson: { contains: f.q, mode: "insensitive" } },
        { ip: { contains: f.q } },
      ],
    });
  }
  const from = dayStart(f.from);
  const toStart = dayStart(f.to);
  if (from) and.push({ createdAt: { gte: from } });
  if (toStart) and.push({ createdAt: { lt: new Date(toStart.getTime() + 86_400_000) } });
  return and.length ? { AND: and } : {};
}
