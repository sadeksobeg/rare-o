"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { FileText, Handshake, Package, ShoppingBag, Truck } from "lucide-react";
import { previewPlatformLink, type PlatformLinkPreview } from "@/app/chat-link-actions";
import { classifyPlatformHref, type PlatformLinkKind } from "@/lib/chat/platform-link";

const URL_RE = /\b((?:https?:\/\/|www\.)[^\s<>"'،؛]+)/gi;
const TRAILING = /[.,;:!?)\]}»”’،؛؟]+$/;

const previewCache = new Map<string, Promise<PlatformLinkPreview | null>>();

function loadPreview(href: string, surface: "admin" | "trader") {
  const key = `${surface}:${href}`;
  let pending = previewCache.get(key);
  if (!pending) {
    pending = previewPlatformLink(href, surface).catch(() => null);
    previewCache.set(key, pending);
  }
  return pending;
}

const KIND_ICON = {
  deal: Handshake,
  wholesale: Package,
  brokerage: ShoppingBag,
  request: ShoppingBag,
  invoice: FileText,
  shipment: Truck,
} as const;

function kindFallback(kind: PlatformLinkKind) {
  const label: Record<PlatformLinkKind, string> = {
    deal: "صفقة",
    wholesale: "طلب جملة",
    brokerage: "طلب فحص جودة",
    request: "طلب",
    invoice: "فاتورة",
    shipment: "شحنة",
  };
  return label[kind];
}

function PlatformLinkCard({ href }: { href: string }) {
  const classified = classifyPlatformHref(href);
  const pathname = usePathname() || "";
  const onAdmin = pathname.startsWith("/admin");
  const surface = onAdmin ? "admin" : "trader";
  const [preview, setPreview] = useState<PlatformLinkPreview | null>(null);

  useEffect(() => {
    let alive = true;
    loadPreview(href, surface).then((row) => {
      if (alive && row) setPreview(row);
    });
    return () => {
      alive = false;
    };
  }, [href, surface]);

  if (!classified) return null;

  const kind = preview?.kind ?? classified.kind;
  const Icon = KIND_ICON[kind];
  const title = preview?.title ?? kindFallback(kind);
  const detail = preview?.detail ?? "يفتح في هذه الصفحة";
  const localHref =
    kind === "deal"
      ? `${onAdmin ? "/admin" : "/trader"}/deals/${classified.id}`
      : kind === "wholesale"
        ? `${onAdmin ? "/admin" : "/trader"}/wholesale/${classified.id}`
        : kind === "brokerage"
          ? `${onAdmin ? "/admin" : "/trader"}/brokerage/${classified.id}`
          : kind === "request"
            ? onAdmin
              ? `/admin/requests/${classified.id}`
              : null
            : classified.path;
  const to = preview?.href ?? localHref;
  const body = (
    <>
      <span className="grid size-9 shrink-0 place-items-center rounded-full bg-[color:color-mix(in_srgb,currentColor_12%,transparent)]">
        <Icon className="size-4" strokeWidth={1.5} aria-hidden />
      </span>
      <span className="min-w-0 text-start">
        <span className="block text-[13px] font-semibold leading-snug">{title}</span>
        <span className="block truncate text-[12px] leading-snug opacity-80">{detail}</span>
      </span>
    </>
  );
  const cls =
    "my-1.5 flex min-h-11 items-center gap-3 rounded-2xl border border-[color:color-mix(in_srgb,currentColor_22%,transparent)] bg-[color:color-mix(in_srgb,currentColor_8%,transparent)] px-3 py-2 text-inherit no-underline";

  if (!to) return <span className={cls}>{body}</span>;
  return (
    <Link href={to} className={cls}>
      {body}
    </Link>
  );
}

/**
 * Renders plain text with links. Platform records become a same-tab card
 * (reference, place, status) instead of a raw URL. Other links stay in this tab.
 */
export function LinkifiedText({
  text,
  linkClassName,
}: {
  text: string;
  linkClassName?: string;
}) {
  const nodes: ReactNode[] = [];
  let last = 0;
  let key = 0;
  for (const m of text.matchAll(URL_RE)) {
    const start = m.index ?? 0;
    let url = m[1] ?? "";
    const trail = url.match(TRAILING)?.[0] ?? "";
    if (trail) url = url.slice(0, url.length - trail.length);
    if (!url) continue;
    if (start > last) nodes.push(text.slice(last, start));
    const href = /^https?:\/\//i.test(url) ? url : `https://${url}`;
    if (classifyPlatformHref(href)) {
      nodes.push(<PlatformLinkCard key={`c${key++}`} href={href} />);
    } else {
      nodes.push(
        <a
          key={`l${key++}`}
          href={href}
          rel="nofollow"
          className={
            linkClassName ??
            "font-medium underline decoration-[1.5px] underline-offset-[3px] hover:opacity-80"
          }
        >
          <bdi dir="ltr">{url.replace(/^https?:\/\/(?:www\.)?/, "")}</bdi>
        </a>
      );
    }
    last = start + url.length;
  }
  if (last < text.length) nodes.push(text.slice(last));
  return <>{nodes}</>;
}
