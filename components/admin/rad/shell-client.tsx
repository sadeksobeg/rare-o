"use client";

import { useEffect, useState, type ReactNode } from "react";
import dynamic from "next/dynamic";
import { usePathname, useRouter } from "next/navigation";
import { toast } from "sonner";
import { useInboxEvents } from "@/components/admin/rad/inbox/use-inbox-events";
import { playInboxChime } from "@/components/admin/rad/inbox/inbox-sound";
import { RadSidebar, useRadSidebarCollapsed, type RadNavGroup } from "@/components/admin/rad/sidebar";
import { RadTopbar } from "@/components/admin/rad/topbar";
import type { RadPaletteAction } from "@/components/admin/rad/command-palette";
import { RadMobileTabBar } from "@/components/admin/rad/mobile-tabbar";
import type { Locale } from "@/lib/i18n/config";

const RadCommandPalette = dynamic(
  () =>
    import("@/components/admin/rad/command-palette").then((m) => m.RadCommandPalette),
  { ssr: false }
);

export function RadShellClient({
  groups,
  brand,
  brandSub,
  userName,
  userRole,
  navLabel,
  collapseLabel,
  expandLabel,
  breadcrumbRoot,
  pageTitle,
  searchPlaceholder,
  searchLabel,
  notificationsLabel,
  notificationsCount,
  inboxLabel,
  inboxCount,
  themeLabel,
  languageLabel,
  locale,
  menuLabel,
  paletteProps,
  mobileTabLabels,
  mobileRequestsCount,
  announcementBanner = null,
  children,
}: {
  groups: RadNavGroup[];
  brand: string;
  brandSub: string;
  userName: string;
  userRole: string;
  navLabel: string;
  collapseLabel: string;
  expandLabel: string;
  breadcrumbRoot: string;
  pageTitle: string;
  searchPlaceholder: string;
  searchLabel: string;
  notificationsLabel: string;
  notificationsCount: number;
  inboxLabel: string;
  inboxCount: number;
  themeLabel: string;
  languageLabel: string;
  locale: Locale;
  menuLabel: string;
  paletteProps: {
    placeholder: string;
    emptyTemplate: string;
    navGroupLabel: string;
    actionsGroupLabel: string;
    navHint: string;
    openHint: string;
    closeHint: string;
    pageLabels: Record<string, string>;
    actions: RadPaletteAction[];
  };
  mobileTabLabels: { dashboard: string; inbox: string; requests: string; deals: string; more: string };
  mobileRequestsCount: number;
  announcementBanner?: ReactNode;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [collapsed, setCollapsed] = useRadSidebarCollapsed();

  // Admin-wide live notifications (the inbox page has its own handler for chime/refresh).
  useInboxEvents({
    onMessageNew: (p) => {
      const ageMs = p.createdAt ? Date.now() - new Date(p.createdAt).getTime() : 0;
      if (p.direction !== "inbound" || ageMs > 30_000) return;
      if (pathname.startsWith("/admin/inbox")) return;
      playInboxChime();
      router.refresh(); // updates the sidebar unread badge
      toast("رسالة واتساب جديدة", {
        id: p.eventId,
        description: p.preview || undefined,
        action: {
          label: "فتح",
          onClick: () =>
            router.push(p.conversationId ? `/admin/inbox/${p.conversationId}` : "/admin/inbox"),
        },
      });
    },
    onConversationUpdated: (p) => {
      const ageMs = p.createdAt ? Date.now() - new Date(p.createdAt).getTime() : 0;
      if (!p.kind || !p.requestId || ageMs > 60_000) return;
      const text: Record<string, string> = {
        customer_confirmed: "العميل أكّد صحة بياناته",
        customer_changes_requested: "العميل طلب تعديلاً على طلبه",
        customer_paid_claim: "العميل أفاد بأنه أرسل الدفعة",
        wholesale_submitted: "طلب جملة جديد من تاجر",
        wholesale_quote_accepted: "التاجر قبل عرض السعر",
        wholesale_quote_declined: "التاجر رفض عرض السعر",
        wholesale_trader_confirmed: "التاجر أكّد طلب الجملة عبر المنصة",
        wholesale_trader_confirmed_wa: "التاجر أكّد طلب الجملة عبر واتساب",
        wholesale_paid_claim: "التاجر أفاد بأنه دفع طلب الجملة",
        stock_low: "تنبيه: مخزون التجزئة يوشك على النفاد",
        stock_out: "نفد مخزون التجزئة — أصبح المنتج غير متاح في المتجر",
        offer_stock_low: "تنبيه: كمية عروض الجملة توشك على النفاد",
        offer_stock_out: "نفدت كمية عروض الجملة",
        deal_proposed: "صفقة جديدة من تاجر",
        deal_trader_reply: "ردّ التاجر على الصفقة",
        deal_trader_accepted: "التاجر قبل شروط الصفقة",
        deal_trader_rejected: "التاجر رفض الصفقة",
        deal_trader_closed: "التاجر أغلق الصفقة",
        brokerage_submitted: "طلب وساطة جديد",
        brokerage_approved: "التاجر وافق على نتيجة المعاينة",
        brokerage_approved_wa: "التاجر وافق على المعاينة عبر واتساب",
        brokerage_photos: "وصلت صور جديدة من التاجر",
        brokerage_resubmitted: "التاجر أعاد تقديم طلب الوساطة",
        brokerage_cancelled: "التاجر ألغى طلب الوساطة",
        brokerage_paid_claim: "التاجر يريد مناقشة دفع الوساطة (عبر المنصة)",
        brokerage_paid_claim_wa: "التاجر يريد مناقشة دفع الوساطة (عبر واتساب)",
        brokerage_received: "التاجر أكّد استلام القطعة",
        wholesale_cancelled: "التاجر ألغى طلب الجملة",
        wholesale_received: "التاجر أكّد استلام طلب الجملة",
        deal_payment_discuss: "التاجر يريد مناقشة دفع الصفقة (عبر المنصة)",
        deal_payment_discuss_wa: "التاجر يريد مناقشة دفع الصفقة (عبر واتساب)",
        deal_payment_confirmed_trader: "التاجر أفاد بأنه أرسل دفعة الصفقة",
        deal_paid_claim: "التاجر أفاد بأنه دفع الصفقة (عبر المنصة)",
        deal_paid_claim_wa: "التاجر أبلغ بالدفع عبر واتساب",
      };
        const stockKind =
        p.kind === "stock_low" ||
        p.kind === "stock_out" ||
        p.kind === "offer_stock_low" ||
        p.kind === "offer_stock_out";
      const base = stockKind
        ? "/admin/inventory"
        : p.domain === "wholesale" ? "/admin/wholesale" : p.domain === "deal" ? "/admin/deals" : p.domain === "product" ? "/admin/products" : p.domain === "brokerage" ? "/admin/brokerage" : "/admin/requests";
      if (!text[p.kind]) return;
      playInboxChime();
      toast(text[p.kind], {
        id: p.eventId,
        description: p.title || undefined,
        action: {
          label: stockKind ? "فتح المخزون" : p.domain === "product" ? "فتح المنتج" : "فتح الطلب",
          onClick: () => router.push(stockKind ? "/admin/inventory" : `${base}/${p.requestId}`),
        },
      });
    },
  });
  const [mobileOpen, setMobileOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [paletteMounted, setPaletteMounted] = useState(false);
  useEffect(() => {
    if (paletteOpen) setPaletteMounted(true);
  }, [paletteOpen]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div className={`rad-root rad-app${collapsed ? " rad-col" : ""}${mobileOpen ? " rad-open" : ""}`}>
      <RadSidebar
        groups={groups}
        brand={brand}
        brandSub={brandSub}
        userName={userName}
        userRole={userRole}
        navLabel={navLabel}
        collapseLabel={collapseLabel}
        expandLabel={expandLabel}
        collapsed={collapsed}
        onCollapsedChange={setCollapsed}
        mobileOpen={mobileOpen}
      />
      <div
        className="rad-scrim"
        onClick={() => setMobileOpen(false)}
        role="presentation"
      />
      <div className="rad-main">
        {announcementBanner}
        <RadTopbar
          breadcrumbRoot={breadcrumbRoot}
          pageTitle={
            Object.entries(paletteProps.pageLabels)
              .filter(([path]) => pathname === path || (path !== "/admin" && pathname.startsWith(`${path}/`)))
              .sort((x, y) => y[0].length - x[0].length)[0]?.[1] ?? pageTitle
          }
          searchPlaceholder={searchPlaceholder}
          searchLabel={searchLabel}
          notificationsLabel={notificationsLabel}
          notificationsCount={notificationsCount}
          inboxLabel={inboxLabel}
          inboxCount={inboxCount}
          themeLabel={themeLabel}
          languageLabel={languageLabel}
          locale={locale}
          menuLabel={menuLabel}
          onOpenPalette={() => setPaletteOpen(true)}
          onOpenMobileMenu={() => setMobileOpen(true)}
        />
        <main id="main-content" className="rad-page">
          {children}
        </main>
      </div>
      <RadMobileTabBar
        labels={mobileTabLabels}
        inboxCount={inboxCount}
        requestsCount={mobileRequestsCount}
        onMore={() => setMobileOpen(true)}
      />
      {paletteMounted ? (
        <RadCommandPalette
          open={paletteOpen}
          onOpenChange={setPaletteOpen}
          placeholder={paletteProps.placeholder}
          emptyTemplate={paletteProps.emptyTemplate}
          navGroupLabel={paletteProps.navGroupLabel}
          actionsGroupLabel={paletteProps.actionsGroupLabel}
          navHint={paletteProps.navHint}
          openHint={paletteProps.openHint}
          closeHint={paletteProps.closeHint}
          pageLabels={paletteProps.pageLabels}
          actions={paletteProps.actions}
        />
      ) : null}
    </div>
  );
}
