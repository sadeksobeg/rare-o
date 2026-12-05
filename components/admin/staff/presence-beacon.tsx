"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { toast } from "sonner";

/** Everyone reports presence every 45 s; support also polls for alerts every 20 s. */
const BEAT_MS = 45_000;
const SUPPORT_BEAT_MS = 20_000;

type PresenceEvent = { id: string; kind: "login" | "online"; at: number; name: string; role: string };
type Labels = {
  cameOnline: string; // "{name} متصل الآن"
  signedIn: string; // "{name} سجّل الدخول"
  roles: Record<string, string>;
  open: string;
};

/**
 * Invisible heartbeat for every admin tab. For the support role it also
 * turns presence events into in-app toasts and, when the tab is in the
 * background and permission was granted, a system notification.
 */
export function PresenceBeacon({ isSupport, labels }: { isSupport: boolean; labels: Labels }) {
  const pathname = usePathname();
  const since = useRef<number>(Date.now());
  const seen = useRef<Set<string>>(new Set());
  const path = useRef(pathname);
  path.current = pathname;

  useEffect(() => {
    let stopped = false;

    async function beat() {
      if (document.visibilityState !== "visible" && !isSupport) return;
      try {
        const res = await fetch("/api/admin/presence", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ path: path.current, since: since.current }),
          cache: "no-store",
          keepalive: true,
        });
        if (!res.ok || stopped || !isSupport) return;
        const data = (await res.json()) as { now?: number; events?: PresenceEvent[] };
        if (typeof data.now === "number") since.current = data.now;
        for (const ev of data.events ?? []) {
          if (seen.current.has(ev.id)) continue;
          seen.current.add(ev.id);
          const who = `${ev.name} (${labels.roles[ev.role] ?? ev.role})`;
          const text = (ev.kind === "login" ? labels.signedIn : labels.cameOnline).replace("{name}", who);
          toast(text, {
            duration: 12_000,
            action: { label: labels.open, onClick: () => window.location.assign("/admin/support#presence") },
          });
          if (
            document.visibilityState !== "visible" &&
            "Notification" in window &&
            Notification.permission === "granted"
          ) {
            try {
              new Notification("RARE OUD", { body: text, tag: ev.id });
            } catch {
              /* some browsers only allow notifications from a service worker */
            }
          }
        }
      } catch {
        /* offline or navigating — next beat retries */
      }
    }

    void beat();
    const id = window.setInterval(beat, isSupport ? SUPPORT_BEAT_MS : BEAT_MS);
    const onVis = () => {
      if (document.visibilityState === "visible") void beat();
    };
    document.addEventListener("visibilitychange", onVis);
    return () => {
      stopped = true;
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [isSupport, labels]);

  // Page changes update "where" without waiting for the next beat.
  useEffect(() => {
    const t = window.setTimeout(() => {
      void fetch("/api/admin/presence", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ path: pathname, since: since.current }),
        keepalive: true,
      }).catch(() => {});
    }, 1500);
    return () => window.clearTimeout(t);
  }, [pathname]);

  return null;
}
