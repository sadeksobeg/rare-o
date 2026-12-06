import Link from "next/link";
import { Compass, Handshake, Package, Plus, ShoppingBag } from "lucide-react";
import { RadExportRequests } from "@/components/admin/rad/export-requests";
import { RadKpiCard, type RadKpiTone } from "@/components/admin/rad/kpi-card";
import {
  RadActionQueue,
  type RadQueueRow,
  type RadQueueStatus,
} from "@/components/admin/rad/action-queue";
import { RadOrdersChart, type RadChartRange } from "@/components/admin/rad/orders-chart";
import { RadWhatsAppCard } from "@/components/admin/rad/whatsapp-card";
import { RadActivityTimeline } from "@/components/admin/rad/activity-timeline";
import type { getAdminHomeData, ActionQueueDomain, KpiSeries } from "@/lib/admin/dashboard";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import type { Locale } from "@/lib/i18n/config";
import { formatDate, lastCalendarDayKeys } from "@/lib/i18n/format";
import { plural } from "@/lib/i18n/plural";

export type AdminHomeData = Awaited<ReturnType<typeof getAdminHomeData>>;

function waStatus(dict: Dictionary, state: string) {
  switch (state) {
    case "CONNECTED":
      return { label: dict.inbox.healthConnected, connected: true };
    case "CONNECTING":
      return { label: dict.inbox.healthConnecting, connected: false };
    case "RECONNECTING":
      return { label: dict.inbox.healthReconnecting, connected: false };
    case "AUTHENTICATION_REQUIRED":
      return { label: dict.inbox.healthAuthRequired, connected: false };
    case "ERROR":
      return { label: dict.inbox.healthError, connected: false };
    case "DISCONNECTED":
    default:
      return { label: dict.inbox.healthDisconnected, connected: false };
  }
}

const QUEUE_STATUS: Record<ActionQueueDomain, RadQueueStatus> = {
  retail: "new",
  deal: "warn",
  wholesale: "info",
};

/**
 * AD-02 dashboard content — pure presentation over an already-fetched
 * AdminHomeData. Shared by the real page (real data) and /dev/pilot (a
 * synthetic rich-data fixture), so the two can never visually drift.
 */
export function AdminDashboardContent({
  locale,
  dict,
  greeting,
  data,
}: {
  locale: Locale;
  dict: Dictionary;
  greeting: string;
  data: AdminHomeData;
}) {
  const ad2 = dict.ad2;
  const a = dict.admin;
  const today = formatDate(new Date(), locale, {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
  const waiting =
    data.kpis.retailAwaitingAdmin +
    data.kpis.dealsAwaitingAdmin +
    data.kpis.wholesaleAwaitingAdmin;
  const pendingPhrase = plural(waiting, locale, {
    zero: ad2.pendingZero,
    one: ad2.pendingOne,
    two: ad2.pendingTwo,
    few: ad2.pendingFew,
    many: ad2.pendingMany,
    other: ad2.pendingOther,
  });

  const wa = waStatus(dict, data.health.state);
  const waUnreadPhrase = plural(data.manageHub.unreadConversations, locale, {
    zero: ad2.waUnreadZero,
    one: ad2.waUnreadOne,
    two: ad2.waUnreadTwo,
    few: ad2.waUnreadFew,
    many: ad2.waUnreadMany,
    other: ad2.waUnreadOther,
  });
  const waDescription = wa.connected
    ? waUnreadPhrase
    : `${ad2.waDescriptionZero} ${waUnreadPhrase}`;

  const queueRows: RadQueueRow[] = data.actionQueue.map((row) => ({
    id: row.id,
    domain: row.domain,
    title: row.domain === "retail" ? row.reference : row.title,
    // the customer first, then how many pieces
    subtitle:
      row.domain === "retail" && row.lineCount != null
        ? (row.subtitle ? `${row.subtitle} · ` : "") + plural(row.lineCount, locale, {
            zero: ad2.rowRequestZero,
            one: ad2.rowRequestOne,
            two: ad2.rowRequestTwo,
            few: ad2.rowRequestFew,
            many: ad2.rowRequestMany,
            other: ad2.rowRequestOther,
          })
        : row.subtitle,
    href: row.href,
    ageAt: row.ageAt,
    status: QUEUE_STATUS[row.domain],
  }));

  const dateLabels = data.requestsTrend.days ?? lastCalendarDayKeys(30);
  const kindLabels = { retail: a.filterRetail, deal: a.filterDeals, wholesale: a.filterWholesale };
  // the seven days behind each card's bars, written out for the tooltip
  const sparkDays = data.series.days.map((d) =>
    formatDate(new Date(`${d}T12:00:00`), locale, { weekday: "long", day: "numeric", month: "short" })
  );
  // this week's new ones, and how that compares with the week before
  const weekLine = (s: KpiSeries) => {
    const diff = s.week - s.prevWeek;
    return {
      text: s.week ? ad2.kpiWeek.replace("{n}", String(s.week)) : ad2.kpiWeekNone,
      delta: diff
        ? { direction: diff > 0 ? ("up" as const) : ("down" as const), label: `${diff > 0 ? "+" : ""}${diff}` }
        : null,
    };
  };
  const kpis: {
    key: string;
    icon: React.ReactNode;
    tone: RadKpiTone;
    label: string;
    value: number;
    href: string;
    series: KpiSeries;
  }[] = [
    {
      key: "retail",
      icon: <ShoppingBag width={17} height={17} strokeWidth={1.5} aria-hidden />,
      tone: "ac",
      label: ad2.kpiRetailNew,
      value: data.kpis.retailAwaitingAdmin,
      href: "/admin/requests?tab=waiting",
      series: data.series.retail,
    },
    {
      key: "deals",
      icon: <Handshake width={17} height={17} strokeWidth={1.5} aria-hidden />,
      tone: "warn",
      label: a.kpiDeals,
      value: data.kpis.dealsAwaitingAdmin,
      href: "/admin/deals?tab=waiting",
      series: data.series.deals,
    },
    {
      key: "wholesale",
      icon: <Package width={17} height={17} strokeWidth={1.5} aria-hidden />,
      tone: "info",
      label: ad2.kpiWholesale,
      value: data.kpis.wholesaleAwaitingAdmin,
      href: "/admin/wholesale?tab=waiting",
      series: data.series.wholesale,
    },
    {
      key: "brokerage",
      icon: <Compass width={17} height={17} strokeWidth={1.5} aria-hidden />,
      tone: "ok",
      label: a.kpiBrokerage,
      value: data.kpis.activeBrokerage,
      href: "/admin/brokerage",
      series: data.series.brokerage,
    },
  ];
  const statusLabels: Record<RadQueueStatus, string> = {
    new: ad2.statusNew,
    warn: ad2.statusAwaitingReply,
    info: ad2.statusInProgress,
    ok: ad2.statusReady,
  };

  return (
    <>
      <svg className="rad-rings" viewBox="0 0 400 400" aria-hidden="true">
        <g fill="none" stroke="currentColor" strokeWidth={1}>
          <circle cx={200} cy={200} r={60} />
          <circle cx={200} cy={200} r={100} />
          <circle cx={200} cy={200} r={140} />
          <circle cx={200} cy={200} r={180} />
        </g>
      </svg>
      <div className="rad-phead rad-rise" style={{ "--rad-s": 0 } as React.CSSProperties}>
        <div>
          <h1>{greeting}</h1>
          <p>
            {today} · <b className="rad-num">{pendingPhrase}</b> {ad2.awaitingYouSuffix}
          </p>
        </div>
        <div className="rad-pact">
          <RadExportRequests
            items={data.requestsTrend.items}
            label={ad2.export}
            fileName={ad2.exportName}
            emptyLabel={ad2.exportEmpty}
            kinds={kindLabels}
            origin={
              locale === "ar"
                ? { date: "التاريخ", kind: "النوع", reference: "المرجع", who: "الاسم", link: "الرابط" }
                : { date: "Date", kind: "Kind", reference: "Reference", who: "Name", link: "Link" }
            }
          />
          <Link href="/admin/products/new" prefetch={false} className="rad-btn rad-pri">
            <Plus width={16} height={16} strokeWidth={1.5} aria-hidden />
            {ad2.create}
          </Link>
        </div>
      </div>

      <section className="rad-kpis" aria-label={ad2.chartTitle}>
        {kpis.map((k, i) => (
          <RadKpiCard
            key={k.key}
            icon={k.icon}
            tone={k.tone}
            label={k.label}
            value={k.value}
            href={k.href}
            openLabel={ad2.kpiOpen}
            week={weekLine(k.series)}
            idleLabel={a.kpiIdle}
            sparkline={k.series.points}
            sparkDays={sparkDays}
            style={{ "--rad-s": i + 1 } as React.CSSProperties}
          />
        ))}
      </section>

      <div className="rad-grid">
        <RadActionQueue
          rows={queueRows}
          counts={{
            retail: data.kpis.retailAwaitingAdmin,
            deal: data.kpis.dealsAwaitingAdmin,
            wholesale: data.kpis.wholesaleAwaitingAdmin,
          }}
          title={ad2.needsAction}
          tabAllLabel={ad2.tabAll}
          tabLabels={{ retail: a.filterRetail, deal: a.filterDeals, wholesale: a.filterWholesale }}
          footerTemplate={ad2.listFooter}
          viewAllLabel={ad2.viewAll}
          viewAllHref="/admin/requests"
          emptyTitle={ad2.emptyQueueTitle}
          emptyBody={ad2.emptyQueueBody}
          openLabel={ad2.openRow}
          statusLabels={statusLabels}
          locale={locale}
        />

        <div className="rad-rail">
          <RadOrdersChart
            title={ad2.chartTitle}
            byDomain={data.requestsTrend.byDomain}
            items={data.requestsTrend.items}
            legend={kindLabels}
            legendLabel={ad2.chartLegend}
            hint={ad2.chartHint}
            emptyDay={ad2.chartDayEmpty}
            dateLabels={dateLabels}
            defaultRange={14 as RadChartRange}
            rangeDaysTemplate={ad2.rangeDays}
            captionForms={{
              zero: ad2.chartCaptionZero,
              one: ad2.chartCaptionOne,
              two: ad2.chartCaptionTwo,
              few: ad2.chartCaptionFew,
              many: ad2.chartCaptionMany,
              other: ad2.chartCaptionOther,
            }}
            locale={locale}
            tableCaption={ad2.chartTitle}
          />

          <RadWhatsAppCard
            title={ad2.waTitle}
            connected={wa.connected}
            statusLabel={wa.label}
            description={waDescription}
            openLabel={ad2.waOpenInbox}
            openHref="/admin/inbox"
          />

          <RadActivityTimeline
            title={ad2.activityTitle}
            items={data.activityFeed}
            dict={dict}
            locale={locale}
            emptyLabel={ad2.emptyQueueTitle}
          />
        </div>
      </div>
    </>
  );
}

export function AdminDashboardSkeleton() {
  return (
    <div aria-busy="true">
      <div className="rad-phead">
        <div>
          <div
            style={{
              height: 28,
              width: 180,
              borderRadius: 8,
              background: "var(--rad-surface3)",
            }}
          />
        </div>
      </div>
      <section className="rad-kpis">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="rad-card rad-kpi" style={{ background: "var(--rad-surface)" }} />
        ))}
      </section>
      <div className="rad-grid">
        <div className="rad-card" style={{ minHeight: 420 }} />
        <div className="rad-rail">
          <div className="rad-card" style={{ height: 240 }} />
          <div className="rad-card" style={{ height: 160 }} />
          <div className="rad-card" style={{ height: 200 }} />
        </div>
      </div>
    </div>
  );
}
