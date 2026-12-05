"use client";

import Link from "next/link";
import {
  ChevronLeft,
  ChevronRight,
  CircleCheck,
  Compass,
  Handshake,
  Package,
  ShoppingBag,
  UserPlus,
  type LucideIcon,
} from "lucide-react";
import type { ActivityFeedItem } from "@/lib/admin/dashboard";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { formatRelative } from "@/lib/i18n/format";
import type { Locale } from "@/lib/i18n/config";
import { cn } from "@/lib/utils";

const DOMAIN_ICON: Record<ActivityFeedItem["domain"], LucideIcon> = {
  retail: ShoppingBag,
  deal: Handshake,
  wholesale: Package,
  brokerage: Compass,
  trader: UserPlus,
};

const DOMAIN_TONE: Record<ActivityFeedItem["domain"], string> = {
  retail: "ac",
  deal: "warn",
  wholesale: "info",
  brokerage: "ok",
  trader: "ac",
};

function eventLabel(dict: Dictionary, item: ActivityFeedItem): string {
  const ad2 = dict.ad2;
  if (item.label) return item.label;
  if (item.eventKey === "created") {
    if (item.domain === "retail") return ad2.actCreatedRetail;
    if (item.domain === "deal") return ad2.actCreatedDeal;
    if (item.domain === "wholesale") return ad2.actCreatedWholesale;
    if (item.domain === "trader") return ad2.actCreatedTrader;
  }
  if (item.domain === "retail") {
    return dict.adminUi.detail.retailEvent[item.eventKey] ?? item.eventKey;
  }
  if (item.domain === "deal") {
    return dict.trader.dealAction[item.eventKey] ?? item.eventKey;
  }
  if (item.domain === "wholesale") {
    return dict.trader.wholesaleEvent[item.eventKey] ?? item.eventKey;
  }
  return item.eventKey;
}

/** What happened lately. Each line opens its record; a run of the same action is one line. */
export function RadActivityTimeline({
  title,
  items,
  dict,
  locale,
  emptyLabel,
}: {
  title: string;
  items: ActivityFeedItem[];
  dict: Dictionary;
  locale: Locale;
  emptyLabel: string;
}) {
  const visible = items.slice(0, 8);
  const actors = dict.adminUi.detail.actor as Record<string, string>;
  const Go = locale === "ar" ? ChevronLeft : ChevronRight;
  return (
    <section className="rad-card rad-act rad-rise" style={{ "--rad-s": 8 } as React.CSSProperties}>
      <div className="rad-ch" style={{ padding: 0 }}>
        <h2>{title}</h2>
      </div>
      {visible.length === 0 ? (
        <div className="rad-empty">
          <CircleCheck width={28} height={28} strokeWidth={1.5} aria-hidden />
          <b>{emptyLabel}</b>
        </div>
      ) : null}
      <ol className="rad-tl">
        {visible.map((item, i) => {
          const Icon = DOMAIN_ICON[item.domain];
          const who = actors[item.actor];
          const detail = item.detail?.trim();
          return (
            <li key={item.id} style={{ "--rad-i": i } as React.CSSProperties}>
              <Link href={item.href} prefetch={false} className="rad-ev rad-ev--link">
                <span className={cn("rad-chip", `rad-c-${DOMAIN_TONE[item.domain]}`)}>
                  <Icon width={15} height={15} strokeWidth={1.5} aria-hidden />
                </span>
                <div>
                  <b>
                    {eventLabel(dict, item)}
                    {item.count && item.count > 1 ? (
                      <small className="rad-ev__times">{dict.ad2.actTimes.replace("{n}", String(item.count))}</small>
                    ) : null}
                  </b>
                  <span className="rad-ev__ref">
                    <bdi dir="ltr">{item.reference}</bdi>
                    {detail ? <> · {detail}</> : null}
                  </span>
                  <span>
                    {formatRelative(item.at, locale)}
                    {who ? <> · {who}</> : null}
                  </span>
                </div>
                <Go className="rad-ev__go" width={16} height={16} strokeWidth={1.5} aria-hidden />
              </Link>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
