import Link from "next/link";
import { AlertTriangle, CheckCircle2, Megaphone, Minus, Sparkles } from "lucide-react";
import type { AdminBannerCms } from "@/lib/staff/plan-cms";
import {
  bannerCta,
  bannerText,
  bannerTitle,
  isBannerVisibleNow,
} from "@/lib/staff/plan-cms";
import { templateById } from "@/lib/staff/banner-templates";
import type { Locale } from "@/lib/i18n/config";

const SPEED_S = {
  slow: "48s",
  normal: "28s",
  fast: "16s",
} as const;

function BannerIcon({ name }: { name: string }) {
  const props = { width: 16, height: 16, strokeWidth: 1.5, "aria-hidden": true as const };
  switch (name) {
    case "sparkles":
      return <Sparkles {...props} />;
    case "check":
      return <CheckCircle2 {...props} />;
    case "alert":
      return <AlertTriangle {...props} />;
    case "minus":
      return <Minus {...props} />;
    default:
      return <Megaphone {...props} />;
  }
}

export function AdminAnnouncementBannerBar({
  banner,
  locale,
  /** When true, ignore schedule/enabled for studio live preview. */
  forceShow = false,
}: {
  banner: AdminBannerCms;
  locale: Locale;
  forceShow?: boolean;
}) {
  if (!forceShow && !isBannerVisibleNow(banner)) return null;
  const text = bannerText(locale, banner);
  const title = bannerTitle(locale, banner);
  const cta = bannerCta(locale, banner);
  if (!forceShow && !text && !title) return null;

  const tpl = templateById(banner.template);
  const duration = SPEED_S[banner.speed] ?? SPEED_S.normal;
  const reducedStatic = banner.mode === "static";
  const body = text || title;
  const showTitle = Boolean(title && text);

  const copy = (
    <span className="rad-announce__copy">
      <span className="rad-announce__icon">
        <BannerIcon name={tpl.icon} />
      </span>
      {showTitle ? <strong className="rad-announce__title">{title}</strong> : null}
      <span className="rad-announce__text">{showTitle ? text : body}</span>
    </span>
  );

  const track = reducedStatic ? (
    <span className="rad-announce__static">{copy}</span>
  ) : (
    <span className="rad-announce__track" style={{ ["--rad-announce-dur" as string]: duration }}>
      <span className="rad-announce__item">{copy}</span>
      <span className="rad-announce__item" aria-hidden>
        {copy}
      </span>
    </span>
  );

  const ctaEl =
    cta && banner.href.trim() ? (
      <Link href={banner.href.trim()} className="rad-announce__cta" prefetch={false}>
        {cta}
      </Link>
    ) : null;

  const main =
    banner.href.trim() && !cta ? (
      <Link href={banner.href.trim()} className="rad-announce__link" prefetch={false}>
        {track}
      </Link>
    ) : (
      track
    );

  return (
    <div
      className="rad-announce"
      data-template={banner.template}
      data-tone={banner.tone || tpl.tone}
      data-mode={banner.mode}
      role="status"
    >
      <div className="rad-announce__viewport">{main}</div>
      {ctaEl}
    </div>
  );
}
