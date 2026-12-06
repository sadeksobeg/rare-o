"use client";

import { useEffect, useState, useTransition } from "react";
import { Copy, MessageCircle, Link2, Tag } from "lucide-react";

import {
  auditReturnTrackLinkCopyAction,
  auditReturnTrackWaOpenAction,
  ensureReturnTrackTokenAction,
} from "@/app/returns-actions";
import { RETURNS_WA_TAG } from "@/lib/returns/wa-handoff";
import { formErrorClass } from "@/lib/ui/form-classes";

export function ReturnTrackShareTools({
  returnId,
  locale,
  customerPhone,
}: {
  returnId: string;
  locale: string;
  customerPhone?: string;
}) {
  const ar = locale === "ar";
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [trackUrl, setTrackUrl] = useState<string | null>(null);
  const [trackPath, setTrackPath] = useState<string | null>(null);
  const [deepLink, setDeepLink] = useState<string | null>(null);
  const [copied, setCopied] = useState<"link" | "tag" | null>(null);

  useEffect(() => {
    const fd = new FormData();
    fd.set("id", returnId);
    start(async () => {
      const res = await ensureReturnTrackTokenAction(fd);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setTrackUrl(res.trackUrl);
      setTrackPath(res.trackPath);
      setDeepLink(res.deepLink);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- load once per return id
  }, [returnId]);

  return (
    <section
      className="rad-card space-y-3 border-[color:var(--rad-ac)]/25 p-4 ring-1 ring-[color:var(--rad-ac)]/15"
      aria-labelledby="track-share-tools"
      data-returns-track-tools
    >
      <header className="space-y-1">
        <h3
          id="track-share-tools"
          className="inline-flex items-center gap-2 text-base font-medium"
        >
          <Link2 className="size-4" strokeWidth={1.5} aria-hidden />
          {ar ? "رابط التتبع للعميل" : "Customer track link"}
        </h3>
        <p className="text-xs text-[color:var(--rad-tx2)]">
          {ar
            ? "نسخ الرابط أو فتح واتساب يدوياً برسالة جاهزة — بدون إرسال من الخادم."
            : "Copy the link or open WhatsApp manually with a prefilled message — no server send."}
        </p>
      </header>

      {trackPath ? (
        <p className="text-sm break-all">
          <bdi dir="ltr">{trackUrl || trackPath}</bdi>
        </p>
      ) : (
        <p className="text-sm text-[color:var(--rad-tx2)]">
          {pending
            ? ar
              ? "جارٍ تجهيز الرمز…"
              : "Preparing token…"
            : ar
              ? "لا رمز بعد"
              : "No token yet"}
        </p>
      )}

      {error ? (
        <p role="alert" className={formErrorClass}>
          {error}
        </p>
      ) : null}

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          className="rad-btn rad-ghost rad-sm min-h-11 inline-flex items-center gap-1.5"
          disabled={!trackUrl || pending}
          onClick={() => {
            if (!trackUrl) return;
            setError(null);
            start(async () => {
              try {
                await navigator.clipboard.writeText(trackUrl);
                setCopied("link");
                const fd = new FormData();
                fd.set("id", returnId);
                await auditReturnTrackLinkCopyAction(fd);
                setTimeout(() => setCopied(null), 2000);
              } catch {
                setError(ar ? "تعذّر النسخ" : "Copy failed");
              }
            });
          }}
        >
          <Copy className="size-3.5" strokeWidth={1.5} aria-hidden />
          {copied === "link"
            ? ar
              ? "تم النسخ"
              : "Copied"
            : ar
              ? "نسخ رابط التتبع"
              : "Copy track link"}
        </button>

        <button
          type="button"
          className="rad-btn rad-pri rad-sm min-h-11 inline-flex items-center gap-1.5"
          disabled={!deepLink || pending}
          onClick={() => {
            if (!deepLink) return;
            setError(null);
            start(async () => {
              const fd = new FormData();
              fd.set("id", returnId);
              await auditReturnTrackWaOpenAction(fd);
              window.open(deepLink, "_blank", "noopener,noreferrer");
            });
          }}
        >
          <MessageCircle className="size-3.5" strokeWidth={1.5} aria-hidden />
          {ar ? "افتح واتساب بالرابط" : "Open WhatsApp with link"}
        </button>

        <button
          type="button"
          className="rad-btn rad-ghost rad-sm min-h-11 inline-flex items-center gap-1.5"
          onClick={() => {
            setError(null);
            start(async () => {
              try {
                await navigator.clipboard.writeText(RETURNS_WA_TAG);
                setCopied("tag");
                setTimeout(() => setCopied(null), 2000);
              } catch {
                setError(ar ? "تعذّر النسخ" : "Copy failed");
              }
            });
          }}
        >
          <Tag className="size-3.5" strokeWidth={1.5} aria-hidden />
          {copied === "tag"
            ? ar
              ? "تم نسخ الوسم"
              : "Tag copied"
            : ar
              ? "نسخ وسم الدردشة"
              : "Copy chat tag"}
        </button>
      </div>

      <p className="text-xs text-[color:var(--rad-tx2)]">
        {ar ? "وسم المطابقة:" : "Match tag:"}{" "}
        <bdi dir="ltr">{RETURNS_WA_TAG}</bdi>
        {customerPhone ? (
          <>
            {" · "}
            {ar ? "هاتف العميل:" : "Customer phone:"}{" "}
            <bdi dir="ltr">{customerPhone}</bdi>
          </>
        ) : null}
      </p>
    </section>
  );
}
