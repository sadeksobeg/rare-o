"use client";

import { BellRing } from "lucide-react";
import { useEffect, useState } from "react";

/** Asks for browser-notification permission (used by the presence alerts). */
export function NotifyToggle({
  labels,
}: {
  labels: { on: string; hint: string; granted: string; denied: string };
}) {
  const [perm, setPerm] = useState<NotificationPermission | "unsupported" | null>(null);
  useEffect(() => {
    setPerm("Notification" in window ? Notification.permission : "unsupported");
  }, []);
  if (perm === null || perm === "unsupported") return null;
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
