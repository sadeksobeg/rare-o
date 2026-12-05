import Link from "next/link";
import { BadgePercent, GalleryHorizontalEnd } from "lucide-react";

/** Offers has two parts: the curated piece offers and the occasion carousel. */
export function OffersNav({ current, ar, slides }: { current: "offers" | "carousel"; ar: boolean; slides?: number }) {
  const items = [
    { key: "offers", href: "/admin/offers", label: ar ? "عروض القطع" : "Piece offers", Icon: BadgePercent },
    { key: "carousel", href: "/admin/offers/carousel", label: ar ? "الكاروسيل الإعلاني" : "Promo carousel", Icon: GalleryHorizontalEnd },
  ] as const;
  return (
    <nav className="rad-subnav" aria-label={ar ? "أقسام العروض" : "Offer sections"}>
      {items.map(({ key, href, label, Icon }) => (
        <Link key={key} href={href} prefetch={false} aria-current={current === key ? "page" : undefined}>
          <Icon width={16} height={16} strokeWidth={1.5} aria-hidden />
          {label}
          {key === "carousel" && slides ? <em>{slides}</em> : null}
        </Link>
      ))}
    </nav>
  );
}
