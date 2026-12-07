"use client";

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { InboxConversationListItem } from "@/lib/whatsapp/messaging/inbox";
import { InboxOverlayProvider } from "@/components/admin/rad/inbox/overlay-root";
import { useInboxEvents } from "@/components/admin/rad/inbox/use-inbox-events";
import {
  installInboxSoundUnlock,
  playInboxChime,
} from "@/components/admin/rad/inbox/inbox-sound";

type InboxUi = {
  ctxOpen: boolean;
  setCtxOpen: (v: boolean | ((prev: boolean) => boolean)) => void;
  searchRef: React.RefObject<HTMLInputElement | null>;
};

const InboxUiContext = createContext<InboxUi | null>(null);

/** Shared by RadConversationList (search input) and RadThread (ctx toggle button) — both render as descendants of RadInboxShell even though a Server Component (layout.tsx/[id]/page.tsx) is what actually instantiates them as props/children. */
export function useInboxUi() {
  const ctx = useContext(InboxUiContext);
  if (!ctx) throw new Error("useInboxUi must be used within RadInboxShell");
  return ctx;
}

/**
 * Three-column grid container (list / thread / context). Routing itself is
 * the selection state — no SELID client state like the static reference —
 * this just derives "is a conversation open" from the pathname for the
 * mobile list<->thread transform, owns the context-panel slide-out toggle,
 * and the j/k/`/`/Escape shortcuts the brief asked for.
 */
export function RadInboxShell({
  rows,
  list,
  children,
}: {
  rows: InboxConversationListItem[];
  list: ReactNode;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const ch = useSearchParams().get("ch");
  const suffix = ch === "platform" || ch === "whatsapp" ? `?ch=${ch}` : "";
  const router = useRouter();
  const [ctxOpen, setCtxOpen] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);
  const refreshTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastRefreshAt = useRef(0);

  useEffect(() => {
    installInboxSoundUnlock();
  }, []);

  // Live stream for the whole inbox (list view AND open chat): chime on every
  // incoming message and refresh at once. Leading-edge refresh = no waiting;
  // a burst collapses into one trailing refresh.
  // Also refresh on message.status — the thread paints ticks via local
  // overrides, but the conversation list reads lastMessageStatus from RSC
  // props. Without a refresh, outbound media stays on the pending spinner
  // next to «صورة» even after delivered/read checks appear in the thread.
  const scheduleRefresh = () => {
    const run = () => {
      lastRefreshAt.current = Date.now();
      router.refresh();
    };
    const since = Date.now() - lastRefreshAt.current;
    if (since > 350) {
      run();
    } else if (!refreshTimer.current) {
      refreshTimer.current = setTimeout(() => {
        refreshTimer.current = null;
        run();
      }, 350 - since);
    }
  };

  useInboxEvents({
    onMessageNew: (p) => {
      // Chime only for fresh messages (a resumed stream may replay older ones).
      const ageMs = p.createdAt ? Date.now() - new Date(p.createdAt).getTime() : 0;
      if (p.direction === "inbound" && ageMs < 30_000) playInboxChime();
      scheduleRefresh();
    },
    onMessageStatus: () => {
      scheduleRefresh();
    },
  });

  useEffect(
    () => () => {
      if (refreshTimer.current) clearTimeout(refreshTimer.current);
    },
    []
  );

  const activeId = pathname.match(/\/admin\/inbox\/([^/]+)/)?.[1] ?? null;
  const threadVisible = activeId !== null;

  useEffect(() => {
    setCtxOpen(false);
  }, [activeId]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      if (e.key === "/") {
        e.preventDefault();
        searchRef.current?.focus();
        return;
      }
      if (e.key === "Escape") {
        if (ctxOpen) {
          setCtxOpen(false);
          return;
        }
        if (threadVisible) {
          router.push(`/admin/inbox${suffix}`);
        }
        return;
      }
      if (e.key === "j" || e.key === "k") {
        if (rows.length === 0) return;
        const shown = rows.filter((r) => (ch === "platform" ? r.onPlatform : ch === "whatsapp" ? r.onWhatsApp : true));
        const i = shown.findIndex((r) => r.id === activeId);
        const nextIndex = Math.max(0, Math.min(shown.length - 1, i + (e.key === "j" ? 1 : -1)));
        const next = shown[nextIndex];
        if (next && next.id !== activeId) router.push(`/admin/inbox/${next.id}${suffix}`);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [rows, activeId, threadVisible, ctxOpen, router, ch, suffix]);

  return (
    <InboxOverlayProvider>
      <InboxUiContext.Provider value={{ ctxOpen, setCtxOpen, searchRef }}>
        <div className={`rad-ibx${threadVisible ? " rad-tv" : ""}${ctxOpen ? " rad-xo" : ""}`}>
          {/* Single keyed slots — page fragments used to pass 2 unkeyed siblings and trip the Next.js "1 Issue" badge */}
          <div key="inbox-list" className="rad-ib-list-slot">
            {list}
          </div>
          <div key="inbox-thread" className="rad-ib-thread-slot">
            {children}
          </div>
          {ctxOpen ? (
            <button
              type="button"
              className="rad-xp-scrim"
              aria-label="Close"
              onClick={() => setCtxOpen(false)}
            />
          ) : null}
        </div>
      </InboxUiContext.Provider>
    </InboxOverlayProvider>
  );
}
