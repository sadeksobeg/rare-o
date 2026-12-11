"use client";

import { BellOff, BellRing, Smartphone } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";

type PushLabels = {
  /** Subscribe this device to notifications that arrive with the app closed. */
  enable: string;
  enabled: string;
  disable: string;
  failed: string;
  /** iPhone/iPad: push needs the admin added to the home screen first. */
  iosHint: string;
};

const SW_URL = "/admin-push-sw.js";
const SW_SCOPE = "/admin/";

function keyBytes(b64url: string): Uint8Array<ArrayBuffer> {
  const raw = atob(b64url.replace(/-/g, "+").replace(/_/g, "/"));
  const out = new Uint8Array(new ArrayBuffer(raw.length));
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

async function currentSubscription(): Promise<PushSubscription | null> {
  const reg = await navigator.serviceWorker.getRegistration(SW_SCOPE);
  return reg ? reg.pushManager.getSubscription() : null;
}

/**
 * Notification permission + (when the server has push keys) a subscription
 * for this device, so team-channel messages reach the phone or computer even
 * when no admin tab is open.
 */
export function NotifyToggle({
  labels,
  push,
}: {
  labels: { on: string; hint: string; granted: string; denied: string };
  push?: PushLabels;
}) {
  const [perm, setPerm] = useState<NotificationPermission | "unsupported" | null>(null);
  const [pushKey, setPushKey] = useState<string | null>(null);
  const [subscribed, setSubscribed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [iosNeedsInstall, setIosNeedsInstall] = useState(false);

  useEffect(() => {
    setPerm("Notification" in window ? Notification.permission : "unsupported");
    if (!push) return;
    const ios = /iPad|iPhone|iPod/.test(navigator.userAgent);
    const standalone = window.matchMedia("(display-mode: standalone)").matches;
    if (!("serviceWorker" in navigator) || !("PushManager" in window)) {
      setIosNeedsInstall(ios && !standalone);
      return;
    }
    void (async () => {
      try {
        const sub = await currentSubscription();
        const q = sub ? `?endpoint=${encodeURIComponent(sub.endpoint)}` : "";
        const res = await fetch(`/api/admin/push${q}`, { cache: "no-store" });
        if (!res.ok) return;
        const data = (await res.json()) as { publicKey: string | null; subscribed: boolean };
        setPushKey(data.publicKey);
        setSubscribed(Boolean(sub && data.subscribed));
      } catch {
        /* offline — the plain permission button still works */
      }
    })();
  }, [push]);

  const subscribe = useCallback(async () => {
    if (!pushKey || !push) return;
    setBusy(true);
    try {
      const p = Notification.permission === "granted" ? "granted" : await Notification.requestPermission();
      setPerm(p);
      if (p !== "granted") return;
      const reg = await navigator.serviceWorker.register(SW_URL, { scope: SW_SCOPE });
      await navigator.serviceWorker.ready;
      const sub =
        (await reg.pushManager.getSubscription()) ??
        (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(pushKey) }));
      const res = await fetch("/api/admin/push", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(sub.toJSON()),
      });
      if (!res.ok) throw new Error("save");
      setSubscribed(true);
      toast.success(push.enabled);
    } catch {
      toast.error(push.failed);
    } finally {
      setBusy(false);
    }
  }, [push, pushKey]);

  const unsubscribe = useCallback(async () => {
    setBusy(true);
    try {
      const sub = await currentSubscription();
      if (sub) {
        await fetch("/api/admin/push", {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ endpoint: sub.endpoint }),
        });
        await sub.unsubscribe();
      }
      setSubscribed(false);
    } finally {
      setBusy(false);
    }
  }, []);

  if (perm === null || perm === "unsupported") {
    return iosNeedsInstall && push ? (
      <p className="inline-flex items-center gap-2 text-sm" style={{ color: "var(--rad-tx3)" }}>
        <Smartphone className="size-4" strokeWidth={1.5} aria-hidden />
        {push.iosHint}
      </p>
    ) : null;
  }

  if (push && pushKey && perm !== "denied") {
    return subscribed ? (
      <span className="inline-flex flex-wrap items-center gap-2 text-sm" style={{ color: "var(--rad-tx3)" }}>
        <Smartphone className="size-4" strokeWidth={1.5} aria-hidden />
        {push.enabled}
        <button type="button" className="rad-btn rad-gh rad-sm" disabled={busy} onClick={unsubscribe}>
          <BellOff className="size-4" strokeWidth={1.5} aria-hidden />
          {push.disable}
        </button>
      </span>
    ) : (
      <button type="button" className="rad-btn rad-gh rad-sm" disabled={busy} onClick={subscribe} title={labels.hint}>
        <Smartphone className="size-4" strokeWidth={1.5} aria-hidden />
        {push.enable}
      </button>
    );
  }

  if (perm !== "default") {
    return (
      <p className="inline-flex items-center gap-2 text-sm" style={{ color: "var(--rad-tx3)" }}>
        <BellRing className="size-4" strokeWidth={1.5} aria-hidden />
        {perm === "granted" ? labels.granted : labels.denied}
      </p>
    );
  }
  return (
    <button
      type="button"
      className="rad-btn rad-gh rad-sm"
      title={labels.hint}
      onClick={async () => setPerm(await Notification.requestPermission())}
    >
      <BellRing className="size-4" strokeWidth={1.5} aria-hidden />
      {labels.on}
    </button>
  );
}
