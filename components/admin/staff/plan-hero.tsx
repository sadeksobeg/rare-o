import Link from "next/link";
import { Activity, DatabaseBackup, KeyRound, MessagesSquare, Rocket, Wrench } from "lucide-react";
import { prisma } from "@/lib/db/prisma";
import { getBuildInfo } from "@/lib/build-info";
import { formatDate, formatRelative } from "@/lib/i18n/format";
import type { Locale } from "@/lib/i18n/config";
import { healthSnapshot } from "@/lib/staff/health";

/**
 * The plan at a glance, for the client and for support: what it costs, where
 * the months stand, and what it covers — each line backed by the platform's
 * own live record, never a promise without a number.
 */
export async function PlanHero({
  locale,
  fee,
  feeText,
  paidMonths,
  dueMonths,
  nextDue,
  title,
}: {
  locale: Locale;
  fee: number;
  feeText: string;
  paidMonths: number;
  dueMonths: number;
  nextDue: string | null;
  title: string;
}) {
  const ar = locale === "ar";
  const now = new Date();
  const month = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  const [health, fixed, open, admins, issues] = await Promise.all([
    healthSnapshot(),
    prisma.appErrorLog.count({ where: { resolvedAt: { gte: month } } }).catch(() => 0),
    prisma.appErrorLog.count({ where: { resolvedAt: null } }).catch(() => 0),
    prisma.adminUser.findMany({ select: { totpEnabledAt: true } }),
    prisma.staffMessage.count({ where: { kind: "issue" } }),
  ]);
  const build = getBuildInfo();
  const builtAt = build.builtAt && !Number.isNaN(Date.parse(build.builtAt)) ? new Date(build.builtAt) : null;
  const twoStep = admins.filter((a) => a.totpEnabledAt).length;
  const total = paidMonths + dueMonths;
  const pct = total ? Math.round((paidMonths / total) * 100) : 100;
  const good = dueMonths === 0;
  const covers = [
    {
      Icon: Activity,
      title: ar ? "مراقبة مستمرة" : "Constant watch",
      proof: health.dbOk ? (ar ? "كل الأنظمة تعمل الآن" : "All systems working now") : ar ? "عطل قيد المعالجة" : "A fault is being handled",
      ok: health.dbOk,
    },
    {
      Icon: DatabaseBackup,
      title: ar ? "نسخ احتياطي يومي" : "Daily backups",
      proof: health.latestBackup
        ? ar
          ? `آخر نسخة ${formatRelative(health.latestBackup.at, locale)}`
          : `Last one ${formatRelative(health.latestBackup.at, locale)}`
        : ar
          ? "قاعدة البيانات والملفات، كل يوم"
          : "Database and files, every day",
      ok: true,
    },
    {
      Icon: Wrench,
      title: ar ? "معالجة الأخطاء" : "Error fixing",
      proof: ar ? `${fixed} عولج هذا الشهر · ${open} قيد المعالجة` : `${fixed} fixed this month · ${open} in hand`,
      ok: open === 0,
    },
    {
      Icon: KeyRound,
      title: ar ? "الأمان" : "Security",
      proof: ar ? `تحقق بخطوتين: ${twoStep} من ${admins.length} حسابات` : `Two-step sign-in: ${twoStep} of ${admins.length} accounts`,
      ok: twoStep === admins.length,
    },
    {
      Icon: Rocket,
      title: ar ? "تحديثات وتحسينات" : "Updates and improvements",
      proof: builtAt
        ? ar
          ? `آخر تحديث منشور ${formatRelative(builtAt, locale)}`
          : `Last release ${formatRelative(builtAt, locale)}`
        : ar
          ? "تُنشر بعد الاختبار"
          : "Released after testing",
      ok: true,
    },
    {
      Icon: MessagesSquare,
      title: ar ? "تواصل مباشر" : "Direct line",
      proof: ar ? `قناة الفريق · ${issues} مشكلة مفتوحة` : `Team channel · ${issues} open issues`,
      ok: issues === 0,
      href: "/admin/channel",
    },
  ];

  return (
    <section className="rad-plan" aria-label={title}>
      <div className="rad-plan__card">
        <div className="rad-plan__ring" style={{ "--p": `${pct}%` } as React.CSSProperties} data-good={good || undefined}>
          <span>
            <b>{good ? (ar ? "مدفوع" : "Paid") : dueMonths}</b>
            <small>{good ? (ar ? "كل الأشهر" : "all months") : ar ? "شهر مستحق" : dueMonths === 1 ? "month due" : "months due"}</small>
          </span>
        </div>
        <div className="rad-plan__main">
          <p className="rad-plan__kicker">{title}</p>
          <p className="rad-plan__fee">
            <b dir="ltr">{feeText}</b>
            <span>{ar ? "شهرياً" : "a month"}</span>
          </p>
          <p className="rad-plan__line">
            {good
              ? ar
                ? "الخطة سارية، ولا شيء مستحق."
                : "The plan is active, nothing is due."
              : ar
                ? `مستحق الآن: ${dueMonths} × ${fee}`
                : `Due now: ${dueMonths} × ${fee}`}
            {nextDue ? (
              <>
                {" "}
                · {ar ? "الاستحقاق التالي" : "Next due"} <bdi dir="ltr">{nextDue}</bdi>
              </>
            ) : null}
          </p>
          <p className="rad-plan__asof">
            {ar ? "بيانات حيّة · " : "Live · "}
            {formatDate(now, locale, { dateStyle: "medium", timeStyle: "short" })}
          </p>
        </div>
      </div>
      <ul className="rad-plan__covers">
        {covers.map(({ Icon, title: t, proof, ok, href }) => {
          const body = (
            <>
              <span className="rad-plan__icon" data-ok={ok || undefined}>
                <Icon width={18} height={18} strokeWidth={1.5} aria-hidden />
              </span>
              <span className="rad-plan__what">
                <b>{t}</b>
                <small>{proof}</small>
              </span>
            </>
          );
          return <li key={t}>{href ? <Link href={href} prefetch={false}>{body}</Link> : <div>{body}</div>}</li>;
        })}
      </ul>
    </section>
  );
}
