import { Suspense } from "react";
import { redirect } from "next/navigation";
import { VersionWatch } from "@/components/system/version-watch";
import { NavPing } from "@/components/storefront/nav-ping";
import { RadShellClient } from "@/components/admin/rad/shell-client";
import type { RadNavGroup } from "@/components/admin/rad/sidebar";
import { PortalThemeProvider } from "@/components/portal/portal-theme";
import { OfflineBanner } from "@/components/system/offline-banner";
import { SonnerToaster } from "@/components/ui/sonner-toaster";
import { getAdminSessionChrome } from "@/lib/auth/admin-session";
import { adminLoginPath } from "@/lib/auth/admin-gate";
import { isPromoFeaturesEnabled } from "@/lib/config/feature-flags";
import { prisma } from "@/lib/db/prisma";
import { getRequestDictionary } from "@/lib/i18n/server";
import { staffCopy } from "@/lib/staff/copy";
import { getAdminRole } from "@/lib/staff/roles";
import { PresenceBeacon } from "@/components/admin/staff/presence-beacon";
import { ChannelPulse } from "@/components/admin/staff/channel-pulse";
import { channelUnreadCount } from "@/lib/staff/channel";
import { AdminAnnouncementBannerBar } from "@/components/admin/staff/admin-announcement-banner";
import { ONLINE_WINDOW_MS } from "@/lib/staff/presence";
import { getAdminAnnouncementBanner } from "@/lib/staff/plan-cms-db";
import { countActiveBrokerage } from "@/lib/brokerage/service";
import { dealNextActor, statusesAwaitingAdmin } from "@/lib/ui/status";
import {
  uiVisibleDealWhere,
  uiVisibleRetailRequestWhere,
} from "@/lib/admin/ui-hidden";

export async function AdminShell({ children }: { children: React.ReactNode }) {
  const session = await getAdminSessionChrome();
  if (!session) redirect(adminLoginPath());

  const { locale, dict } = await getRequestDictionary();
  const a = dict.admin;
  const ad2 = dict.ad2;
  const promoFeatures = isPromoFeaturesEnabled();
  const sc = staffCopy(locale);
  const [role, channelUnread, announcement] = await Promise.all([
    getAdminRole(session.sub),
    channelUnreadCount(session.sub).catch(() => 0),
    getAdminAnnouncementBanner().catch(() => null),
  ]);
  const isSupport = role === "support";
  const onlineOthers = isSupport
    ? await prisma.adminUser.count({
        where: {
          id: { not: session.sub },
          lastSeenAt: { gt: new Date(Date.now() - ONLINE_WINDOW_MS) },
        },
      })
    : 0;
  const unreadPlatform = await prisma.whatsAppConversation.count({
    where: {
      unreadCount: { gt: 0 },
      archivedAt: null,
      OR: [{ traderId: { not: null } }, { waChatId: { endsWith: "@platform.local" } }],
    },
  });

  const [
    unreadInbox,
    retailAwaiting,
    dealCandidates,
    wholesaleAwaiting,
    activeBrokerage,
    opsAlerts,
    returnsBadge,
  ] = await Promise.all([
      prisma.whatsAppConversation.count({ where: { unreadCount: { gt: 0 } } }),
      prisma.retailRequest.count({
        where: {
          AND: [
            uiVisibleRetailRequestWhere(),
            { status: { in: statusesAwaitingAdmin("retail") } },
          ],
        },
      }),
      prisma.dealProposal.findMany({
        where: uiVisibleDealWhere(),
        select: {
          status: true,
          entries: {
            orderBy: { createdAt: "desc" },
            take: 1,
            select: { actorRole: true },
          },
        },
        take: 500,
      }),
      prisma.wholesaleRequest.count({
        where: { status: { in: statusesAwaitingAdmin("wholesale") } },
      }),
      countActiveBrokerage(),
      import("@/lib/whatsapp/messaging/ops-alerts")
        .then((m) => m.listOpsAlertItems())
        .catch(() => []),
      import("@/lib/returns/admin-service")
        .then((m) => m.getReturnsNavBadge())
        .catch(() => ({ count: 0, kind: "open" as const })),
    ]);
  const returnsAwaiting = returnsBadge.count;
  const returnsBadgeTone =
    returnsBadge.kind === "overdue"
      ? ("danger" as const)
      : returnsBadge.kind === "needs_reply"
        ? ("warn" as const)
        : ("default" as const);
  const returnsBadgeTitle =
    returnsBadge.kind === "overdue"
      ? locale === "ar"
        ? "متأخر عن مهلة الرد"
        : "Overdue response SLA"
      : returnsBadge.kind === "needs_reply"
        ? locale === "ar"
          ? "بانتظار معلومات من العميل"
          : "Awaiting customer info"
        : locale === "ar"
          ? "طلبات عناية تحتاج إجراء"
          : "Aftercare needing action";
  const dealsAwaiting = dealCandidates.filter((d) => {
    const last = d.entries[0]?.actorRole;
    const lastRole = last === "admin" || last === "trader" ? last : null;
    // Payment discussion is trader-led; badge admin when they must reply or confirm.
    if (d.status === "awaiting_payment") return true;
    return dealNextActor(d.status, lastRole) === "admin";
  }).length;
  const opsUnread = opsAlerts.filter((o) => o.unread).length;

  const groups: RadNavGroup[] = [
    {
      title: dict.common.navOps,
      items: [
        { href: "/admin", label: a.dashboard },
        { href: "/admin/inbox", label: a.inbox, badge: unreadInbox },
        {
          href: "/admin/inbox?ch=platform",
          label: locale === "ar" ? "محادثات المنصة" : "Platform chats",
          badge: unreadPlatform,
        },
        { href: "/admin/requests", label: a.requests, badge: retailAwaiting },
        { href: "/admin/deals", label: a.deals, badge: dealsAwaiting },
        { href: "/admin/wholesale", label: a.wholesale, badge: wholesaleAwaiting },
        { href: "/admin/brokerage", label: a.brokerage, badge: activeBrokerage },
      ],
    },
    {
      title: dict.common.navCatalog,
      items: [
        { href: "/admin/products", label: a.products },
        { href: "/admin/inventory", label: locale === "ar" ? "المخزون" : "Inventory" },
        { href: "/admin/categories", label: a.categories },
        { href: "/admin/offers", label: a.offers },
        ...(promoFeatures ? [{ href: "/admin/promos", label: a.promos }] : []),
      ],
    },
    {
      title: dict.common.navPeople,
      items: [
        { href: "/admin/customers", label: a.customers },
        { href: "/admin/traders", label: a.traders },
        { href: "/admin/team", label: a.team },
        { href: "/admin/channel", label: sc.channelTitle, badge: channelUnread },
        { href: "/admin/support-plan", label: sc.staffPayLink },
      ],
    },
    {
      title: dict.common.navSystem,
      items: [
        ...(isSupport
          ? [
              { href: "/admin/support", label: sc.consoleTitle, badge: onlineOthers },
              {
                href: "/admin/atelier",
                label: locale === "ar" ? "عرض الورشة" : "Atelier page",
              },
            ]
          : [
              {
                href: "/admin/atelier",
                label: locale === "ar" ? "عرض الورشة" : "Atelier page",
              },
            ]),
        { href: "/admin/shipping", label: a.shipping },
        {
          href: "/admin/returns",
          label: a.returns,
          badge: returnsAwaiting,
          badgeTone: returnsBadgeTone,
          badgeTitle: returnsBadgeTitle,
        },
        { href: "/admin/notifications", label: dict.adminUi.notificationsTitle },
        { href: "/admin/settings", label: dict.adminUi.settingsHubTitle },
      ],
    },
  ];

  const pageLabels: Record<string, string> = {
    "/admin": a.dashboard,
    "/admin/inbox": a.inbox,
    "/admin/invoices": locale === "ar" ? "الفواتير" : "Invoices",
    "/admin/requests": a.requests,
    "/admin/deals": a.deals,
    "/admin/wholesale": a.wholesale,
    "/admin/brokerage": a.brokerage,
    "/admin/products": a.products,
    "/admin/inventory": locale === "ar" ? "المخزون" : "Inventory",
    "/admin/categories": a.categories,
    "/admin/offers": a.offers,
    "/admin/customers": a.customers,
    "/admin/traders": a.traders,
    "/admin/team": a.team,
    "/admin/channel": sc.channelTitle,
    "/admin/support-plan": sc.staffPayLink,
    "/admin/support": sc.consoleTitle,
    "/admin/shipping": a.shipping,
    "/admin/returns": a.returns,
    "/admin/atelier": locale === "ar" ? "عرض الورشة" : "Atelier page",
    "/admin/settings": dict.adminUi.settingsHubTitle,
    "/admin/notifications": dict.adminUi.notificationsTitle,
  };

  const actions = [
    { href: "/admin/products/new", title: ad2.newProduct },
    { href: "/admin/offers/new", title: ad2.newOffer },
    { href: "/admin/traders", title: ad2.newTrader },
  ];

  return (
    <PortalThemeProvider defaultTheme="dark" dataPortal="admin" className="contents ro-portal">
      <SonnerToaster />
      <VersionWatch locale={locale} />
      <Suspense fallback={null}>
        <NavPing />
      </Suspense>
      <ChannelPulse
        labels={
          locale === "ar"
            ? { newFrom: "رسالة من {name}", issueFrom: "مشكلة جديدة من {name}", urgentFrom: "عاجل من {name}", open: "افتح" }
            : { newFrom: "Message from {name}", issueFrom: "New issue from {name}", urgentFrom: "Urgent from {name}", open: "Open" }
        }
      />
      <PresenceBeacon
        isSupport={isSupport}
        labels={{ cameOnline: sc.cameOnline, signedIn: sc.signedIn, roles: sc.roles, open: sc.openConsole }}
      />
      <RadShellClient
        groups={groups}
        brand="RARE OUD"
        brandSub={dict.common.adminBrandSub}
        userName={session.name}
        userRole={sc.roles[role]}
        navLabel={dict.common.navLabelAdmin}
        collapseLabel={ad2.collapseMenu}
        expandLabel={ad2.expandMenu}
        breadcrumbRoot={ad2.breadcrumbAdmin}
        pageTitle={a.dashboard}
        searchPlaceholder={ad2.searchPlaceholder}
        searchLabel={dict.admin.commandSearch}
        notificationsLabel={ad2.notifications}
        notificationsCount={opsUnread + (unreadInbox > 0 ? 1 : 0)}
        inboxLabel={a.inbox}
        inboxCount={unreadInbox}
        themeLabel={dict.common.themeLight}
        languageLabel={dict.common.language}
        locale={locale}
        menuLabel={ad2.menuLabel}
        paletteProps={{
          placeholder: ad2.paletteSearchPlaceholder,
          emptyTemplate: ad2.paletteEmpty,
          navGroupLabel: ad2.paletteNavGroup,
          actionsGroupLabel: ad2.paletteActionsGroup,
          navHint: ad2.paletteNav,
          openHint: ad2.paletteOpen,
          closeHint: ad2.paletteClose,
          pageLabels,
          actions,
        }}
        mobileTabLabels={{
          dashboard: a.dashboard,
          inbox: a.inbox,
          requests: a.requests,
          deals: a.deals,
          more: ad2.moreTab,
        }}
        mobileRequestsCount={retailAwaiting}
        announcementBanner={
          announcement ? (
            <AdminAnnouncementBannerBar banner={announcement} locale={locale} />
          ) : null
        }
      >
        <OfflineBanner />
        {children}
      </RadShellClient>
    </PortalThemeProvider>
  );
}
