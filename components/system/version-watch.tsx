"use client";

import { useEffect, useState } from "react";
import { RefreshCw } from "lucide-react";
import { isStaleBuild } from "@/lib/ui/build-watch";

/** Portals stay open for days: say so when a newer version is live, before anything is lost. */
export function VersionWatch({ locale }: { locale: string }) {
  const [stale, setStale] = useState(false);
  useEffect(() => {
    let last = Date.now();
    const look = async () => {
      if (document.visibilityState !== "visible" || Date.now() - last < 60_000) return;
      last = Date.now();
      if (await isStaleBuild()) setStale(true);
    };
    const t = window.setInterval(look, 180_000);
    document.addEventListener("visibilitychange", look);
    window.addEventListener("focus", look);
    return () => {
      window.clearInterval(t);
      document.removeEventListener("visibilitychange", look);
      window.removeEventListener("focus", look);
    };
  }, []);
  if (!stale) return null;
  const ar = locale === "ar";
  return (
    <div role="status" className="ro-newver">
      <span>{ar ? "نسخة أحدث جاهزة. احفظ عملك ثم حدّث الصفحة." : "A newer version is ready. Save, then reload."}</span>
      <button type="button" onClick={() => window.location.reload()}>
        <RefreshCw className="size-4" strokeWidth={1.75} aria-hidden /> {ar ? "تحديث" : "Reload"}
      </button>
    </div>
  );
}
