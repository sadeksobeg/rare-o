"use client";

import { useEffect, useRef } from "react";
import { TraderMessageBubble, TraderMessageDaySeparator } from "@/components/trader/message-bubble";
import { TraderMessageComposer } from "@/components/trader/message-composer";
import { useTraderMessagesPoll } from "@/components/trader/use-trader-messages-poll";
import type { TraderDict } from "@/lib/ui/trader-labels";
import type { InboxMessageItem } from "@/lib/whatsapp/messaging/inbox";

function dayKey(iso: string, locale: string): string {
  try {
    return new Intl.DateTimeFormat(locale === "ar" ? "ar" : "en", {
      dateStyle: "medium",
    }).format(new Date(iso));
  } catch {
    return iso.slice(0, 10);
  }
}

function timeLabel(iso: string, locale: string): string {
  try {
    return new Intl.DateTimeFormat(locale === "ar" ? "ar" : "en", {
      timeStyle: "short",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function TraderMessageThread({
  messages,
  locale,
  t,
}: {
  messages: InboxMessageItem[];
  locale: string;
  t: TraderDict;
}) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const prevCount = useRef(messages.length);
  useTraderMessagesPoll(true);

  useEffect(() => {
    const el = scrollerRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, []);
  // Smooth-follow new messages like WhatsApp

  useEffect(() => {
    const el = scrollerRef.current;
    if (el && messages.length !== prevCount.current) {
      el.scrollTop = el.scrollHeight;
    }
    prevCount.current = messages.length;
  }, [messages]);

  const items: React.ReactNode[] = [];
  let lastDay: string | null = null;
  for (const m of messages) {
    const iso = m.waTimestamp ?? m.createdAt;
    const day = dayKey(iso, locale);
    if (day !== lastDay) {
      items.push(<TraderMessageDaySeparator key={`day-${day}-${m.id}`} label={day} />);
      lastDay = day;
    }
    items.push(
      <TraderMessageBubble key={m.id} message={m} timeLabel={timeLabel(iso, locale)} t={t} />
    );
  }

  return (
    <div className="rad-tmsg rad-card flex min-h-0 flex-1 flex-col overflow-hidden" data-tour="messages-thread">
      <div
        ref={scrollerRef}
        className="rad-tmsg-scroll min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain bg-[radial-gradient(ellipse_at_top,color-mix(in_srgb,#8a52c4_8%,transparent),transparent_62%)] px-3.5 py-4 sm:px-6 sm:py-5"
      >
        {messages.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center gap-2 px-4 text-center">
            <p className="font-semibold text-[color:var(--rad-tx)]">
              {t.messagesEmpty}
            </p>
            <p className="max-w-xs text-sm leading-relaxed text-[color:var(--rad-tx3)]">
              {t.messagesEmptyBody}
            </p>
          </div>
        ) : (
          items
        )}
      </div>
      <div className="rad-tmsg-composer shrink-0" data-tour="messages-composer">
        <TraderMessageComposer t={t} />
      </div>
    </div>
  );
}
