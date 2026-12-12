"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { AppWindow, Bell, BellOff, Check, CheckCheck, CircleAlert, LoaderCircle, Search } from "lucide-react";
import type { InboxConversationListItem } from "@/lib/whatsapp/messaging/inbox";
import type { InboxHealthView } from "@/lib/whatsapp/messaging/inbox";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import type { Locale } from "@/lib/i18n/config";
import { formatCompactChatTime } from "@/lib/i18n/format";
import { humanizeInboxPreview } from "@/lib/whatsapp/messaging/preview-label";
import { inboxPreviewLabels } from "@/lib/whatsapp/messaging/preview-labels-from-dict";
import { RadAvatar } from "@/components/admin/rad/inbox/rad-avatar";
import { RadConnectionSheet } from "@/components/admin/rad/inbox/connection-sheet";
import { useInboxUi } from "@/components/admin/rad/inbox/inbox-shell";
import {
  isInboxSoundMuted,
  playInboxChime,
  setInboxSoundMuted,
} from "@/components/admin/rad/inbox/inbox-sound";
import { cn } from "@/lib/utils";
import { inboxChatKindLabel, stripHandoffMarkerLine } from "@/lib/whatsapp/messaging/chat-kind";

type FilterKey = "all" | "un" | "rt" | "lk" | "nl";
type ChannelKey = "all" | "platform" | "whatsapp";

export function RadConversationList({
  rows,
  health,
  dict,
  locale,
  readOnly = false,
}: {
  /** Support: the connection panel shows state only (the server refuses changes). */
  readOnly?: boolean;
  rows: InboxConversationListItem[];
  health: InboxHealthView;
  dict: Dictionary;
  locale: Locale;
}) {
  const ib = dict.ib;
  const previewLabels = useMemo(() => inboxPreviewLabels(ib), [ib]);
  const { searchRef } = useInboxUi();
  const pathname = usePathname();
  const activeId = pathname.match(/\/admin\/inbox\/([^/]+)/)?.[1] ?? null;
  const router = useRouter();
  const chParam = useSearchParams().get("ch");
  const channel: ChannelKey = chParam === "platform" || chParam === "whatsapp" ? chParam : "all";
  const suffix = channel === "all" ? "" : `?ch=${channel}`;
  const ar = locale === "ar";
  const scoped = useMemo(
    () => rows.filter((r) => (channel === "platform" ? r.onPlatform : channel === "whatsapp" ? r.onWhatsApp : true)),
    [rows, channel]
  );
  const unreadOf = (list: InboxConversationListItem[]) => list.filter((r) => r.hasUnread).length;
  const channels: { key: ChannelKey; label: string; unread: number }[] = [
    { key: "all", label: ar ? "الكل" : "All", unread: unreadOf(rows) },
    { key: "platform", label: ar ? "المنصة" : "Platform", unread: unreadOf(rows.filter((r) => r.onPlatform)) },
    { key: "whatsapp", label: ar ? "واتساب" : "WhatsApp", unread: unreadOf(rows.filter((r) => r.onWhatsApp)) },
  ];
  const [filter, setFilter] = useState<FilterKey>("all");
  const [q, setQ] = useState("");
  const [muted, setMuted] = useState(false);
  useEffect(() => setMuted(isInboxSoundMuted()), []);

  const filters: { key: FilterKey; label: string; count: number }[] = [
    { key: "all", label: ib.filterAll, count: scoped.length },
    { key: "un", label: ib.filterUnread, count: scoped.filter((r) => r.hasUnread).length },
    { key: "rt", label: ar ? "إرجاع" : "Returns", count: scoped.filter((r) => r.kind === "returns").length },
    { key: "lk", label: ib.filterLinked, count: scoped.filter((r) => r.link.linked).length },
    { key: "nl", label: ib.filterUnlinked, count: scoped.filter((r) => !r.link.linked).length },
  ];

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const sorted = [...scoped].sort(
      (a, b) =>
        (b.lastMessageAt ? Date.parse(b.lastMessageAt) : 0) -
        (a.lastMessageAt ? Date.parse(a.lastMessageAt) : 0)
    );
    return sorted.filter((r) => {
      if (filter === "un" && !r.hasUnread) return false;
      if (filter === "rt" && r.kind !== "returns") return false;
      if (filter === "lk" && !r.link.linked) return false;
      if (filter === "nl" && r.link.linked) return false;
      if (needle) {
        const preview = humanizeInboxPreview(r.lastMessagePreview, previewLabels);
        const haystack = `${r.name ?? ""} ${r.displayLabel} ${preview}`.toLowerCase();
        if (!haystack.includes(needle)) return false;
      }
      return true;
    });
  }, [scoped, filter, q, previewLabels]);

  return (
    <section className="rad-lc" aria-label={ib.searchLabel}>
      <div className="rad-lc-h">
        <div className="rad-lc-t">
          <h1>{channel === "platform" ? (ar ? "محادثات المنصة" : "Platform chats") : dict.inbox.title}</h1>
          <button
            type="button"
            className="rad-sound-toggle"
            aria-pressed={!muted}
            aria-label={
              locale === "ar"
                ? muted
                  ? "تشغيل صوت الرسائل الواردة"
                  : "كتم صوت الرسائل الواردة"
                : muted
                  ? "Turn incoming message sound on"
                  : "Mute incoming message sound"
            }
            title={
              locale === "ar"
                ? muted
                  ? "الصوت مكتوم"
                  : "صوت الرسائل مفعّل"
                : muted
                  ? "Sound muted"
                  : "Sound on"
            }
            onClick={() => {
              const next = !muted;
              setMuted(next);
              setInboxSoundMuted(next);
              if (!next) playInboxChime();
            }}
          >
            {muted ? (
              <BellOff width={16} height={16} strokeWidth={1.5} aria-hidden />
            ) : (
              <Bell width={16} height={16} strokeWidth={1.5} aria-hidden />
            )}
          </button>
          <RadConnectionSheet health={health} ib={ib} locale={locale} readOnly={readOnly} />
        </div>
        <div className="rad-chtabs" role="group" aria-label={ar ? "قناة المحادثات" : "Conversation channel"}>
          {channels.map((c) => (
            <button
              key={c.key}
              type="button"
              aria-pressed={channel === c.key}
              onClick={() => router.replace(`${pathname}${c.key === "all" ? "" : `?ch=${c.key}`}`, { scroll: false })}
            >
              {c.label}
              {c.unread > 0 ? <em className="rad-num">{c.unread}</em> : null}
            </button>
          ))}
        </div>
        <label className="rad-sb2">
          <Search width={16} height={16} strokeWidth={1.5} aria-hidden />
          <input
            ref={searchRef}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={ib.searchPlaceholder}
            aria-label={ib.searchLabel}
            autoComplete="off"
            spellCheck={false}
          />
          <kbd>/</kbd>
        </label>
        <div className="rad-fl" role="tablist">
          {filters.map((f) => (
            <button
              key={f.key}
              type="button"
              role="tab"
              aria-selected={filter === f.key}
              className={cn(filter === f.key && "rad-on")}
              onClick={() => setFilter(f.key)}
            >
              {f.label}
              <em className="rad-num">{f.count}</em>
            </button>
          ))}
        </div>
      </div>

      <div className="rad-cl" role="listbox" aria-label={ib.searchLabel}>
        {filtered.length === 0 ? (
          <div className="rad-ept" style={{ padding: "50px 20px", minHeight: 260 }}>
            <div>
              <b>{scoped.length === 0 && rows.length > 0 ? (ar ? "لا محادثات في هذا التبويب" : "No conversations in this tab") : rows.length === 0 ? ib.emptyListTitle : ib.noResultsTitle}</b>
              <p>{rows.length === 0 ? ib.emptyListBody : ib.noResultsBody}</p>
            </div>
          </div>
        ) : (
          filtered.map((r, i) => {
            const title = r.name || r.participantE164 || r.displayLabel;
            const previewRaw = stripHandoffMarkerLine(
              humanizeInboxPreview(r.lastMessagePreview, previewLabels)
            );
            const kindLabel = inboxChatKindLabel(r.kind, ar);
            const hasPreview =
              Boolean(r.lastMessagePreview?.trim()) &&
              previewRaw !== previewLabels.empty;
            const preview = hasPreview ? previewRaw : ib.previewNoText;
            const timeLabel = r.lastMessageAt
              ? formatCompactChatTime(r.lastMessageAt, locale)
              : null;
            return (
              <Link
                key={r.id}
                href={`/admin/inbox/${r.id}${suffix}`}
                role="option"
                aria-selected={r.id === activeId}
                className={cn("rad-cv", r.id === activeId && "rad-sel", r.hasUnread && "rad-un")}
                style={{ "--rad-i": i } as React.CSSProperties}
              >
                <RadAvatar
                  id={r.id}
                  name={r.name}
                  linked={r.link.linked}
                  linkedLabel={ib.filterLinked}
                />
                <div className="rad-cb">
                  <div className="rad-cr">
                    <b>{r.name ? title : <bdi dir="ltr">{title}</bdi>}</b>
                    {kindLabel ? (
                      <span className="rad-ckind" data-kind={r.kind}>
                        {kindLabel}
                      </span>
                    ) : null}
                    {timeLabel ? (
                      <time dateTime={r.lastMessageAt ?? undefined}>{timeLabel}</time>
                    ) : null}
                  </div>
                  <div className="rad-cp">
                    {r.lastMessageDirection === "outbound" ? (
                      <span
                        className={cn(
                          "rad-cp-tick",
                          r.lastMessageStatus === "read" && "rad-rd",
                          r.lastMessageStatus === "failed" && "rad-cp-fail"
                        )}
                        aria-hidden
                      >
                        {r.lastMessageStatus === "failed" ? (
                          <CircleAlert width={14} height={14} strokeWidth={1.75} />
                        ) : r.lastMessageStatus === "read" ||
                          r.lastMessageStatus === "delivered" ? (
                          <CheckCheck width={14} height={14} strokeWidth={1.75} />
                        ) : r.lastMessageStatus === "sent" ? (
                          <Check width={14} height={14} strokeWidth={1.75} />
                        ) : (
                          <LoaderCircle width={14} height={14} strokeWidth={1.75} />
                        )}
                      </span>
                    ) : null}
                    {r.lastMessageChannel === "platform" ? (
                      <AppWindow width={13} height={13} strokeWidth={1.75} className="rad-cp-plat" aria-label={ar ? "عبر المنصة" : "Platform"} />
                    ) : null}
                    <span className={cn(!hasPreview && "rad-cp-empty")}>{preview}</span>
                    {r.muted ? (
                      <BellOff
                        className="rad-cp-muted"
                        width={13}
                        height={13}
                        strokeWidth={1.75}
                        aria-label={ib.mute8h}
                      />
                    ) : null}
                    {r.phoneConflict ? (
                      <i className="rad-ub rad-ub-conflict" aria-label={dict.inbox.phoneConflictChip}>
                        !
                      </i>
                    ) : null}
                    {r.hasUnread ? (
                      <i className="rad-ub" aria-label={`${r.unreadCount}`}>
                        {r.unreadCount}
                      </i>
                    ) : null}
                  </div>
                </div>
              </Link>
            );
          })
        )}
      </div>
    </section>
  );
}
