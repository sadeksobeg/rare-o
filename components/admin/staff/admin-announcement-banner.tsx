import Link from "next/link";
import type { AdminBannerCms } from "@/lib/staff/plan-cms";
import { bannerText } from "@/lib/staff/plan-cms";
import type { Locale } from "@/lib/i18n/config";

const SPEED_S: Record<AdminBannerCms["speed"], string> = {
  slow: "48s",
  normal: "28s",
  fast: "16s",
};

export function AdminAnnouncementBannerBar({
  banner,
  locale,
}: {
  banner: AdminBannerCms;
  locale: Locale;
}) {
  const text = bannerText(locale, banner);
  if (!banner.enabled || !text) return null;
  const duration = SPEED_S[banner.speed] ?? SPEED_S.normal;
  const inner = (
    <span className="rad-announce__track" style={{ ["--rad-announce-dur" as string]: duration }}>
      <span className="rad-announce__item">{text}</span>
      <span className="rad-announce__item" aria-hidden>
        {text}
      </span>
    </span>
  );

  return (
    <div className="rad-announce" data-tone={banner.tone} role="status">
      <div className="rad-announce__viewport">
        {banner.href.trim() ? (
          <Link href={banner.href.trim()} className="rad-announce__link" prefetch={false}>
            {inner}
          </Link>
        ) : (
          inner
        )}
      </div>
    </div>
  );
}
