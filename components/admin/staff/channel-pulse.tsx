"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { toast } from "sonner";
import { publishChannelUnread } from "@/components/admin/staff/channel-unread";

const VISIBLE_MS = 15_000;
const HIDDEN_MS = 45_000;

type Fresh = { id: string; author: string; kind: string; priority: string; preview: string };

/**
 * Runs on every admin page: keeps the team-channel badge live and tells you
 * when a teammate writes — a toast in the app and, with permission, a system
 * notification when the tab is in the background. The open channel page
 * syncs itself faster, so the pulse stays quiet there.
 */
export function ChannelPulse({
  labels,
}: {
  labels: { newFrom: string; issueFrom: string; urgentFrom: string; open: string };
}) {
  const pathname = usePathname();
  const onChannel = useRef(false);
  onChannel.current = pathname.startsWith("/admin/channel");
  const since = useRef<number>(Date.now());
  const seen = useRef<Set<string>>(new Set());

  useEffect(() => {
    let stopped = false;
    let timer: number | undefined;
    let busy = false;

    async function tick() {
      // One loop only: a visibility wake-up during a request lets that request reschedule.
      if (busy) return;
      busy = true;
      window.clearTimeout(timer);
      try {
        const res = await fetch(`/api/admin/channel/sync?lite=1&after=${since.current}`, { cache: "no-store" });
        if (res.ok && !stopped) {
          const data = (await res.json()) as { now?: number; unread?: number; fresh?: Fresh[] };
          if (typeof data.now === "number") since.current = data.now;
          if (typeof data.unread === "number") publishChannelUnread(data.unread);
          if (!onChannel.current) {
            for (const m of data.fresh ?? []) {
              if (seen.current.has(m.id)) continue;
              seen.current.add(m.id);
              const head = (m.priority === "urgent" ? labels.urgentFrom : m.kind === "issue" ? labels.issueFrom : labels.newFrom).replace("{name}", m.author);
              toast(head, {
                description: m.preview || undefined,
                duration: m.priority === "urgent" ? 30_000 : 10_000,
                action: { label: labels.open, onClick: () => window.location.assign(`/admin/channel#m-${m.id}`) },
              });
              if (document.visibilityState !== "visible" && "Notification" in window && Notification.permission === "granted") {
                try {
                  new Notification(head, { body: m.preview, tag: `ch-${m.id}` });
                } catch {
                  /* some browsers only allow notifications from a service worker */
                }
              }
            }
          }
        }
      } catch {
        /* offline — next tick retries */
      }
      busy = false;
      if (!stopped) timer = window.setTimeout(tick, document.visibilityState === "visible" ? VISIBLE_MS : HIDDEN_MS);
    }

    timer = window.setTimeout(tick, 1200);
    const onVis = () => {
      if (document.visibilityState === "visible") void tick();
    };
    document.addEventListener("visibilitychange", onVis);
    return () => {
      stopped = true;
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [labels]);

  return null;
}
