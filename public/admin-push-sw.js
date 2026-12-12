/* RARE OUD admin — team-channel notifications (Web Push).
 *
 * The push itself is empty: it only wakes this worker, which asks our own
 * server what is new using the signed-in cookie. Message text never travels
 * through the browser vendor's push service.
 * Registered with scope /admin/ by components/admin/staff/notify-toggle.tsx.
 */
const ICON = "/brand/mark-small.png";
const COPY = {
  ar: { new: "رسالة من {name}", issue: "مشكلة من {name}", urgent: "عاجل من {name}", many: "{n} رسائل جديدة في قناة الفريق", generic: "لديك رسائل جديدة في قناة الفريق", title: "قناة الفريق" },
  en: { new: "Message from {name}", issue: "Issue from {name}", urgent: "Urgent from {name}", many: "{n} new messages in the team channel", generic: "You have new messages in the team channel", title: "Team channel" },
};

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

async function anAdminTabIsInFront() {
  const wins = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
  return wins.some((w) => w.visibilityState === "visible" && w.focused && new URL(w.url).pathname.startsWith("/admin"));
}

async function handlePush() {
  // An open, focused admin tab already shows its own toast.
  if (await anAdminTabIsInFront()) return;
  const lang = (self.navigator.language || "ar").toLowerCase().startsWith("ar") ? "ar" : "en";
  const t = COPY[lang];
  let fresh = [];
  try {
    const res = await fetch(`/api/admin/channel/sync?lite=1&after=${Date.now() - 5 * 60_000}`, {
      credentials: "include",
      cache: "no-store",
    });
    if (res.ok) fresh = (await res.json()).fresh || [];
  } catch {
    /* offline or signed out: fall back to a content-free notice */
  }
  if (fresh.length === 0) {
    return self.registration.showNotification(t.title, { body: t.generic, icon: ICON, badge: ICON, tag: "ch-generic", data: { url: "/admin/channel" } });
  }
  const last = fresh[fresh.length - 1];
  const urgent = fresh.some((m) => m.priority === "urgent");
  const head =
    fresh.length > 1
      ? t.many.replace("{n}", String(fresh.length))
      : (last.priority === "urgent" ? t.urgent : last.kind === "issue" ? t.issue : t.new).replace("{name}", last.author);
  // Same tag as the in-page notification (channel-pulse.tsx), so a device never shows one message twice.
  return self.registration.showNotification(head, {
    body: fresh.length > 1 ? `${last.author}: ${last.preview}` : last.preview,
    icon: ICON,
    badge: ICON,
    tag: fresh.length > 1 ? "ch-many" : `ch-${last.id}`,
    renotify: urgent,
    requireInteraction: urgent,
    data: { url: `/admin/channel#m-${last.id}` },
  });
}

self.addEventListener("push", (event) => event.waitUntil(handlePush()));

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const raw = (event.notification.data && event.notification.data.url) || "/admin/channel";
  // Only ever open our own admin pages.
  const url = new URL(raw, self.location.origin);
  const target = url.origin === self.location.origin && url.pathname.startsWith("/admin") ? url.href : `${self.location.origin}/admin/channel`;
  event.waitUntil(
    (async () => {
      const wins = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      const admin = wins.find((w) => new URL(w.url).pathname.startsWith("/admin"));
      if (admin) {
        await admin.focus();
        return admin.navigate(target).catch(() => undefined);
      }
      return self.clients.openWindow(target);
    })()
  );
});

// The browser rotated this device's subscription: tell the server the new one.
self.addEventListener("pushsubscriptionchange", (event) => {
  event.waitUntil(
    (async () => {
      const keyRes = await fetch("/api/admin/push", { credentials: "include", cache: "no-store" }).catch(() => null);
      const key = keyRes && keyRes.ok ? (await keyRes.json()).publicKey : null;
      if (!key) return;
      const raw = atob(key.replace(/-/g, "+").replace(/_/g, "/"));
      const sub = await self.registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: Uint8Array.from(raw, (c) => c.charCodeAt(0)),
      });
      await fetch("/api/admin/push", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(sub.toJSON()),
      });
    })()
  );
});
