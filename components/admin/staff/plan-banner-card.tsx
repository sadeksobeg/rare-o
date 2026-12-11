import Link from "next/link";
import { AlertTriangle, ArrowUpLeft, ArrowUpRight, BadgeCheck, Crown, Moon, Sparkles, Sun } from "lucide-react";
import type { Locale } from "@/lib/i18n/config";
import { pick, type PlanBanner, type PlanBannerTemplate } from "@/lib/staff/plan-layout";

const ICONS: Record<PlanBannerTemplate, typeof Sparkles> = {
  aurora: Sparkles,
  gold: Crown,
  ink: Moon,
  sand: Sun,
  success: BadgeCheck,
  alert: AlertTriangle,
};

type BannerCopy = Pick<
  PlanBanner,
  "template" | "eyebrowAr" | "eyebrowEn" | "titleAr" | "titleEn" | "bodyAr" | "bodyEn" | "ctaAr" | "ctaEn" | "href"
>;

/**
 * One support-authored banner on the support-plan page. Pure markup so the
 * owner view and the studio's live preview render the very same thing.
 */
export function PlanBannerCard({
  banner,
  locale,
  preview = false,
}: {
  banner: BannerCopy;
  locale: Locale;
  preview?: boolean;
}) {
  const Icon = ICONS[banner.template];
  const eyebrow = pick(locale, banner.eyebrowAr, banner.eyebrowEn);
  const title = pick(locale, banner.titleAr, banner.titleEn);
  const body = pick(locale, banner.bodyAr, banner.bodyEn);
  const cta = pick(locale, banner.ctaAr, banner.ctaEn);
  const Arrow = locale === "ar" ? ArrowUpLeft : ArrowUpRight;
  return (
    <article className="spb" data-tpl={banner.template}>
      <span className="spb__glow" aria-hidden />
      <span className="spb__icon" aria-hidden>
        <Icon width={20} height={20} strokeWidth={1.5} />
      </span>
      <div className="spb__copy">
        {eyebrow ? <p className="spb__eyebrow">{eyebrow}</p> : null}
        {title ? <h3 className="spb__title">{title}</h3> : null}
        {body ? <p className="spb__body">{body}</p> : null}
      </div>
      {cta && banner.href ? (
        preview ? (
          <span className="spb__cta">
            {cta}
            <Arrow width={16} height={16} strokeWidth={1.5} aria-hidden />
          </span>
        ) : (
          <Link href={banner.href} prefetch={false} className="spb__cta">
            {cta}
            <Arrow width={16} height={16} strokeWidth={1.5} aria-hidden />
          </Link>
        )
      ) : null}
    </article>
  );
}
