import { prisma } from "@/lib/db/prisma";
import {
  isUiHiddenReference,
  uiVisibleCustomerWhere,
  uiVisibleDealWhere,
  uiVisibleRetailRequestWhere,
  uiVisibleTraderWhere,
  uiVisibleWholesaleWhere,
} from "@/lib/admin/ui-hidden";
import { formatDayKey, lastCalendarDayKeys } from "@/lib/i18n/format";
import {
  dealNextActor,
  retailNextActor,
  statusesAwaitingAdmin,
  wholesaleNextActor,
} from "@/lib/ui/status";
import { countActiveBrokerage } from "@/lib/brokerage/service";
import { getInboxHealthView } from "@/lib/whatsapp/messaging/inbox";

export type ActionQueueDomain = "retail" | "deal" | "wholesale";

export type ActionQueueRow = {
  id: string;
  domain: ActionQueueDomain;
  title: string;
  href: string;
  ageAt: Date;
  status: string;
  reference: string;
  subtitle: string;
  lineCount?: number;
};

export type KpiSeries = {
  /** last 7 days, oldest → newest (same days as `days`) */
  points: number[];
  today: number;
  yesterday: number;
  /** created in the last 7 days, and in the 7 before them */
  week: number;
  prevWeek: number;
};

export type AdminKpiSeriesMap = {
  /** day keys (YYYY-MM-DD) for `points`, oldest → newest */
  days: string[];
  retail: KpiSeries;
  deals: KpiSeries;
  wholesale: KpiSeries;
  brokerage: KpiSeries;
  inbox: KpiSeries;
};

export type CatalogHealth = {
  published: number;
  withPhoto: number;
  missingPhoto: number;
};

/** Real counts for the dashboard manage strip (products / traders / customers / inbox). */
export type ManageHubCounts = {
  publishedProducts: number;
  traders: number;
  customers: number;
  unreadConversations: number;
};

export type RetailPipeline = {
  ready_for_handoff: number;
  in_follow_up: number;
  handoff_opened: number;
  completed: number;
};

export type ActivityFeedDomain = "retail" | "deal" | "wholesale" | "brokerage" | "trader";

export type ActivityFeedItem = {
  id: string;
  domain: ActivityFeedDomain;
  /** Record reference shown in the feed title */
  reference: string;
  /** Raw event/action key — UI maps via dictionary (never render Latin in AR) */
  eventKey: string;
  href: string;
  at: Date;
  actor: string;
  detail?: string | null;
  /** ready-made label (brokerage events carry their own words); else the UI maps eventKey */
  label?: string | null;
  /** how many events in a row on the same record were folded into this one */
  count?: number;
};

/** Admin home metrics — KPI counts from approved status / nextActor table (D40). */
export async function getAdminHomeData() {
  const retailAdminStatuses = statusesAwaitingAdmin("retail");
  const dealStaticAdminStatuses = statusesAwaitingAdmin("deal").filter(
    (s) => s !== "negotiating"
  );
  const wholesaleAdminStatuses = statusesAwaitingAdmin("wholesale");

  const [
    retailAwaitingAdmin,
    dealCandidates,
    wholesaleAwaitingAdmin,
    unreadConversations,
    activeBrokerage,
    visibleTraders,
    visibleCustomers,
    health,
    actionQueue,
    activityFeed,
  ] = await Promise.all([
    prisma.retailRequest.count({
      where: {
        AND: [
          uiVisibleRetailRequestWhere(),
          { status: { in: retailAdminStatuses } },
        ],
      },
    }),
    prisma.dealProposal.findMany({
      where: {
        AND: [
          uiVisibleDealWhere(),
          { status: { in: [...dealStaticAdminStatuses, "negotiating"] } },
        ],
      },
      select: {
        status: true,
        entries: {
          orderBy: { createdAt: "desc" },
          take: 1,
          select: { actorRole: true },
        },
      },
    }),
    prisma.wholesaleRequest.count({
      where: {
        AND: [
          uiVisibleWholesaleWhere(),
          { status: { in: wholesaleAdminStatuses } },
        ],
      },
    }),
    prisma.whatsAppConversation.count({
      where: { unreadCount: { gt: 0 } },
    }),
    countActiveBrokerage(),
    prisma.traderAccount.count({
      where: uiVisibleTraderWhere(),
    }),
    prisma.customer.count({
      where: uiVisibleCustomerWhere(),
    }),
    getInboxHealthView(),
    getActionQueueRows(24),
    getActivityFeedItems(),
  ]);

  const [series, requestsTrend, catalogHealth, pipeline, lastWhatsAppAt] =
    await Promise.all([
      getKpiSeries(sevenDaysAgo()),
      getRequestsTrend(30),
      getCatalogHealth(),
      getRetailPipeline(),
      latestWhatsAppAt(),
    ]);

  const dealsAwaitingAdmin = dealCandidates.filter((d) => {
    const last = d.entries[0]?.actorRole;
    const lastRole =
      last === "admin" || last === "trader" ? last : null;
    return dealNextActor(d.status, lastRole) === "admin";
  }).length;

  return {
    kpis: {
      retailAwaitingAdmin,
      dealsAwaitingAdmin,
      wholesaleAwaitingAdmin,
      unreadConversations,
      activeBrokerage,
    },
    series,
    requestsTrend,
    catalogHealth,
    manageHub: {
      publishedProducts: catalogHealth.published,
      traders: visibleTraders,
      customers: visibleCustomers,
      unreadConversations,
    } satisfies ManageHubCounts,
    pipeline,
    lastWhatsAppAt,
    health,
    actionQueue,
    activityFeed,
  };
}

/**
 * D31b — merged retail / deal / wholesale where nextActor === admin,
 * newest first.
 */
export async function getActionQueueRows(
  limit = 8
): Promise<ActionQueueRow[]> {
  const retailAdminStatuses = statusesAwaitingAdmin("retail");
  const dealStaticAdminStatuses = statusesAwaitingAdmin("deal").filter(
    (s) => s !== "negotiating"
  );
  const wholesaleAdminStatuses = statusesAwaitingAdmin("wholesale");

  const [retail, deals, wholesale] = await Promise.all([
    prisma.retailRequest.findMany({
      where: {
        AND: [
          uiVisibleRetailRequestWhere(),
          { status: { in: retailAdminStatuses } },
        ],
      },
      select: {
        id: true,
        reference: true,
        customerName: true,
        status: true,
        updatedAt: true,
        createdAt: true,
        _count: { select: { lines: true } },
      },
      orderBy: { updatedAt: "desc" },
      take: 40,
    }),
    prisma.dealProposal.findMany({
      where: {
        AND: [
          uiVisibleDealWhere(),
          { status: { in: [...dealStaticAdminStatuses, "negotiating"] } },
        ],
      },
      select: {
        id: true,
        reference: true,
        title: true,
        status: true,
        updatedAt: true,
        createdAt: true,
        trader: { select: { displayName: true } },
        entries: {
          orderBy: { createdAt: "desc" },
          take: 1,
          select: { actorRole: true },
        },
      },
      orderBy: { updatedAt: "desc" },
      take: 40,
    }),
    prisma.wholesaleRequest.findMany({
      where: {
        AND: [
          uiVisibleWholesaleWhere(),
          { status: { in: wholesaleAdminStatuses } },
        ],
      },
      select: {
        id: true,
        reference: true,
        status: true,
        updatedAt: true,
        createdAt: true,
        trader: { select: { displayName: true } },
      },
      orderBy: { updatedAt: "desc" },
      take: 40,
    }),
  ]);

  const rows: ActionQueueRow[] = [];

  for (const r of retail) {
    if (retailNextActor(r.status) !== "admin") continue;
    rows.push({
      id: r.id,
      domain: "retail",
      title: `${r.reference} · ${r.customerName}`,
      href: `/admin/requests/${r.id}`,
      ageAt: r.updatedAt ?? r.createdAt,
      status: r.status,
      reference: r.reference,
      subtitle: r.customerName,
      lineCount: r._count.lines,
    });
  }

  for (const d of deals) {
    const last = d.entries[0]?.actorRole;
    const lastRole =
      last === "admin" || last === "trader" ? last : null;
    if (dealNextActor(d.status, lastRole) !== "admin") continue;
    rows.push({
      id: d.id,
      domain: "deal",
      title: `${d.reference} · ${d.title}`,
      href: `/admin/deals/${d.id}`,
      ageAt: d.updatedAt ?? d.createdAt,
      status: d.status,
      reference: d.reference,
      subtitle: d.trader.displayName,
    });
  }

  for (const w of wholesale) {
    if (wholesaleNextActor(w.status) !== "admin") continue;
    rows.push({
      id: w.id,
      domain: "wholesale",
      title: `${w.reference} · ${w.trader.displayName}`,
      href: `/admin/wholesale/${w.id}`,
      ageAt: w.updatedAt ?? w.createdAt,
      status: w.status,
      reference: w.reference,
      subtitle: w.trader.displayName,
    });
  }

  // newest first: what just came in is what the admin looks for
  rows.sort((a, b) => b.ageAt.getTime() - a.ageAt.getTime());
  return rows.slice(0, limit);
}

/**
 * D31 — what happened lately, newest first: request, deal, wholesale and
 * brokerage events, new requests and new traders. Runs of events on the same
 * record are folded into one line ("× 4"). Every item opens its record.
 */
export async function getActivityFeedItems(
  limit = 10
): Promise<ActivityFeedItem[]> {
  const take = limit * 3;
  const [handoffs, negotiations, wholesaleEvents, brokerageEvents, newRetail, newDeals, newWholesale, newTraders] =
    await Promise.all([
      prisma.retailHandoffEvent.findMany({
        where: { request: uiVisibleRetailRequestWhere() },
        orderBy: { createdAt: "desc" },
        take,
        select: {
          id: true,
          eventType: true,
          actor: true,
          note: true,
          createdAt: true,
          request: { select: { id: true, reference: true } },
        },
      }),
      prisma.negotiationEntry.findMany({
        where: { deal: uiVisibleDealWhere() },
        orderBy: { createdAt: "desc" },
        take,
        select: {
          id: true,
          action: true,
          actorRole: true,
          message: true,
          createdAt: true,
          deal: { select: { id: true, reference: true } },
        },
      }),
      prisma.wholesaleRequestEvent.findMany({
        where: { request: uiVisibleWholesaleWhere() },
        orderBy: { createdAt: "desc" },
        take,
        select: {
          id: true,
          eventType: true,
          actorRole: true,
          note: true,
          createdAt: true,
          request: { select: { id: true, reference: true } },
        },
      }),
      prisma.brokerageEvent.findMany({
        orderBy: { createdAt: "desc" },
        take,
        select: {
          id: true,
          kind: true,
          actor: true,
          toStatus: true,
          messageAr: true,
          messageEn: true,
          createdAt: true,
          request: { select: { id: true, reference: true } },
        },
      }),
      prisma.retailRequest.findMany({
        where: uiVisibleRetailRequestWhere(),
        orderBy: { createdAt: "desc" },
        take: limit,
        select: { id: true, reference: true, customerName: true, createdAt: true },
      }),
      prisma.dealProposal.findMany({
        where: uiVisibleDealWhere(),
        orderBy: { createdAt: "desc" },
        take: limit,
        select: { id: true, reference: true, title: true, createdAt: true },
      }),
      prisma.wholesaleRequest.findMany({
        where: uiVisibleWholesaleWhere(),
        orderBy: { createdAt: "desc" },
        take: limit,
        select: { id: true, reference: true, createdAt: true, trader: { select: { displayName: true } } },
      }),
      prisma.traderAccount.findMany({
        where: uiVisibleTraderWhere(),
        orderBy: { createdAt: "desc" },
        take: limit,
        select: { id: true, displayName: true, email: true, createdAt: true },
      }),
    ]);

  const items: ActivityFeedItem[] = [
    ...newRetail.map((r) => ({
      id: `retail-new-${r.id}`,
      domain: "retail" as const,
      reference: r.reference,
      eventKey: "created",
      href: `/admin/requests/${r.id}`,
      at: r.createdAt,
      actor: "customer",
      detail: r.customerName,
    })),
    ...newDeals
      .filter((d) => !isUiHiddenReference(d.reference))
      .map((d) => ({
        id: `deal-new-${d.id}`,
        domain: "deal" as const,
        reference: d.reference,
        eventKey: "created",
        href: `/admin/deals/${d.id}`,
        at: d.createdAt,
        actor: "trader",
        detail: d.title,
      })),
    ...newWholesale
      .filter((w) => !isUiHiddenReference(w.reference))
      .map((w) => ({
        id: `wholesale-new-${w.id}`,
        domain: "wholesale" as const,
        reference: w.reference,
        eventKey: "created",
        href: `/admin/wholesale/${w.id}`,
        at: w.createdAt,
        actor: "trader",
        detail: w.trader.displayName,
      })),
    ...newTraders.map((tr) => ({
      id: `trader-new-${tr.id}`,
      domain: "trader" as const,
      reference: tr.displayName || tr.email,
      eventKey: "created",
      href: `/admin/traders/${tr.id}`,
      at: tr.createdAt,
      actor: "trader",
      detail: null,
    })),
    ...handoffs.map((e) => ({
      id: `retail-${e.id}`,
      domain: "retail" as const,
      reference: e.request.reference,
      eventKey: e.eventType,
      href: `/admin/requests/${e.request.id}`,
      at: e.createdAt,
      actor: e.actor,
      detail: e.note,
    })),
    ...negotiations
      .filter((e) => !isUiHiddenReference(e.deal.reference))
      .map((e) => ({
        id: `deal-${e.id}`,
        domain: "deal" as const,
        reference: e.deal.reference,
        eventKey: e.action,
        href: `/admin/deals/${e.deal.id}`,
        at: e.createdAt,
        actor: e.actorRole,
        detail: e.message || null,
      })),
    ...wholesaleEvents
      .filter((e) => !isUiHiddenReference(e.request.reference))
      .map((e) => ({
        id: `wholesale-${e.id}`,
        domain: "wholesale" as const,
        reference: e.request.reference,
        eventKey: e.eventType,
        href: `/admin/wholesale/${e.request.id}`,
        at: e.createdAt,
        actor: e.actorRole,
        detail: e.note,
      })),
    ...brokerageEvents
      .filter((e) => !isUiHiddenReference(e.request.reference))
      .map((e) => ({
        id: `brokerage-${e.id}`,
        domain: "brokerage" as const,
        reference: e.request.reference,
        eventKey: e.toStatus ?? e.kind,
        href: `/admin/brokerage/${e.request.id}`,
        at: e.createdAt,
        actor: e.actor,
        detail: null,
        label: e.messageAr || e.messageEn || null,
      })),
  ];

  items.sort((a, b) => b.at.getTime() - a.at.getTime());
  // a run of events on the same record is one line: its latest event, "× n"
  const folded: ActivityFeedItem[] = [];
  for (const it of items) {
    const last = folded[folded.length - 1];
    if (last && last.domain === it.domain && last.reference === it.reference) {
      last.count = (last.count ?? 1) + 1;
      continue;
    }
    folded.push({ ...it, count: 1 });
  }
  return folded.slice(0, limit);
}

/** Retail KPI only — used by Slice A regression (new storefront request). */
export async function countRetailAwaitingAdmin(): Promise<number> {
  return prisma.retailRequest.count({
    where: {
      AND: [
        uiVisibleRetailRequestWhere(),
        { status: { in: statusesAwaitingAdmin("retail") } },
      ],
    },
  });
}

function sevenDaysAgo(): Date {
  // 14 days back (+1 for the time zone edge): this week against the one before
  return new Date(Date.now() - 15 * 24 * 60 * 60 * 1000);
}

function toSeries(dates: readonly Date[], keys14: readonly string[]): KpiSeries {
  const counts: Record<string, number> = Object.fromEntries(keys14.map((key) => [key, 0]));
  for (const date of dates) {
    const key = formatDayKey(date);
    if (key in counts) counts[key] += 1;
  }
  const all = keys14.map((key) => counts[key] ?? 0);
  const points = all.slice(-7);
  const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
  return {
    points,
    today: points[points.length - 1] ?? 0,
    yesterday: points[points.length - 2] ?? 0,
    week: sum(points),
    prevWeek: sum(all.slice(0, -7)),
  };
}

async function getKpiSeries(since: Date): Promise<AdminKpiSeriesMap> {
  const keys14 = lastCalendarDayKeys(14);
  const [retail, deals, wholesale, brokerage, inbound] = await Promise.all([
    prisma.retailRequest.findMany({
      where: { AND: [uiVisibleRetailRequestWhere(), { createdAt: { gte: since } }] },
      select: { createdAt: true },
    }),
    prisma.dealProposal.findMany({
      where: { AND: [uiVisibleDealWhere(), { createdAt: { gte: since } }] },
      select: { createdAt: true },
    }),
    prisma.wholesaleRequest.findMany({
      where: { AND: [uiVisibleWholesaleWhere(), { createdAt: { gte: since } }] },
      select: { createdAt: true },
    }),
    prisma.brokerageRequest.findMany({
      where: { createdAt: { gte: since } },
      select: { createdAt: true, reference: true },
    }),
    prisma.whatsAppMessage.findMany({
      where: { direction: "inbound", createdAt: { gte: since } },
      select: { createdAt: true },
    }),
  ]);
  return {
    days: keys14.slice(-7),
    retail: toSeries(retail.map((row) => row.createdAt), keys14),
    deals: toSeries(deals.map((row) => row.createdAt), keys14),
    wholesale: toSeries(wholesale.map((row) => row.createdAt), keys14),
    brokerage: toSeries(
      brokerage.filter((row) => !isUiHiddenReference(row.reference)).map((row) => row.createdAt),
      keys14
    ),
    inbox: toSeries(inbound.map((row) => row.createdAt), keys14),
  };
}

export type TrendItem = {
  id: string;
  domain: "retail" | "deal" | "wholesale";
  reference: string;
  who: string;
  href: string;
  day: string;
};

export type RequestsTrend = {
  /** day keys, oldest → newest */
  days: string[];
  /** Oldest → newest daily totals (retail + deals + wholesale created). */
  points: number[];
  byDomain: { retail: number[]; deal: number[]; wholesale: number[] };
  total: number;
  /** every request behind the bars, newest first, for the day list and the export */
  items: TrendItem[];
};

async function getRequestsTrend(days: number): Promise<RequestsTrend> {
  const since = new Date(Date.now() - (days + 1) * 24 * 60 * 60 * 1000);
  const keys = lastCalendarDayKeys(days);
  const [retail, deals, wholesale] = await Promise.all([
    prisma.retailRequest.findMany({
      where: { AND: [uiVisibleRetailRequestWhere(), { createdAt: { gte: since } }] },
      orderBy: { createdAt: "desc" },
      select: { id: true, reference: true, customerName: true, createdAt: true },
    }),
    prisma.dealProposal.findMany({
      where: { AND: [uiVisibleDealWhere(), { createdAt: { gte: since } }] },
      orderBy: { createdAt: "desc" },
      select: { id: true, reference: true, title: true, createdAt: true },
    }),
    prisma.wholesaleRequest.findMany({
      where: { AND: [uiVisibleWholesaleWhere(), { createdAt: { gte: since } }] },
      orderBy: { createdAt: "desc" },
      select: { id: true, reference: true, createdAt: true, trader: { select: { displayName: true } } },
    }),
  ]);
  const inRange = new Set(keys);
  const all: (TrendItem & { at: number })[] = [
    ...retail.map((r) => ({ id: r.id, domain: "retail" as const, reference: r.reference, who: r.customerName, href: `/admin/requests/${r.id}`, day: formatDayKey(r.createdAt), at: r.createdAt.getTime() })),
    ...deals.map((d) => ({ id: d.id, domain: "deal" as const, reference: d.reference, who: d.title, href: `/admin/deals/${d.id}`, day: formatDayKey(d.createdAt), at: d.createdAt.getTime() })),
    ...wholesale.map((w) => ({ id: w.id, domain: "wholesale" as const, reference: w.reference, who: w.trader.displayName, href: `/admin/wholesale/${w.id}`, day: formatDayKey(w.createdAt), at: w.createdAt.getTime() })),
  ];
  const items = all.filter((i) => inRange.has(i.day));
  items.sort((a, b) => b.at - a.at);
  const per = (domain: TrendItem["domain"]) =>
    keys.map((k) => items.filter((i) => i.domain === domain && i.day === k).length);
  const byDomain = { retail: per("retail"), deal: per("deal"), wholesale: per("wholesale") };
  const points = keys.map((_, i) => byDomain.retail[i]! + byDomain.deal[i]! + byDomain.wholesale[i]!);
  return {
    days: keys,
    points,
    byDomain,
    total: points.reduce((a, b) => a + b, 0),
    items: items.slice(0, 400).map((i) => ({ id: i.id, domain: i.domain, reference: i.reference, who: i.who, href: i.href, day: i.day })),
  };
}

async function getCatalogHealth(): Promise<CatalogHealth> {
  const published = await prisma.product.count({
    where: { status: "published" },
  });
  const withPhoto = await prisma.product.count({
    where: {
      status: "published",
      images: { some: { kind: "image" } },
    },
  });
  return {
    published,
    withPhoto,
    missingPhoto: Math.max(0, published - withPhoto),
  };
}

async function getRetailPipeline(): Promise<RetailPipeline> {
  const groups = await prisma.retailRequest.groupBy({
    by: ["status"],
    where: uiVisibleRetailRequestWhere(),
    _count: { _all: true },
  });
  const countOf = (status: string) =>
    groups.find((row) => row.status === status)?._count._all ?? 0;
  return {
    ready_for_handoff: countOf("ready_for_handoff"),
    in_follow_up: countOf("in_follow_up"),
    handoff_opened: countOf("handoff_opened"),
    completed: countOf("completed"),
  };
}

async function latestWhatsAppAt(): Promise<Date | null> {
  const row = await prisma.whatsAppConversation.findFirst({
    where: { lastMessageAt: { not: null } },
    orderBy: { lastMessageAt: "desc" },
    select: { lastMessageAt: true },
  });
  return row?.lastMessageAt ?? null;
}
