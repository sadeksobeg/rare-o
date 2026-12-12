import { Fragment, type ReactNode } from "react";
import Link from "next/link";
import { readdirSync, statSync } from "node:fs";
import path from "node:path";
import {
  Activity,
  Banknote,
  BarChart3,
  Building2,
  CalendarClock,
  CheckCircle2,
  DatabaseBackup,
  Gauge,
  KeyRound,
  LayoutTemplate,
  MessagesSquare,
  Pause,
  Play,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  Trash2,
  Wrench,
} from "lucide-react";
import { RecordPaymentButton } from "@/components/admin/staff/record-payment-button";
import { SubscriptionForm } from "@/components/admin/staff/subscription-form";
import { PlanBannerCard } from "@/components/admin/staff/plan-banner-card";
import {
  deleteStaffSubscriptionAction,
  setStaffSubscriptionActiveAction,
  undoStaffPaymentAction,
} from "@/app/staff-actions";
import { requireAdminSessionOrRedirect } from "@/lib/auth/admin-session";
import { getBuildInfo } from "@/lib/build-info";
import { prisma } from "@/lib/db/prisma";
import { formatDate, formatRelative } from "@/lib/i18n/format";
import { getRequestDictionary } from "@/lib/i18n/server";
import { billedMonths, dueDateOf, monthKey, monthStatus, type MonthStatus } from "@/lib/staff/billing";
import { staffCopy } from "@/lib/staff/copy";
import { localizeCmsField } from "@/lib/staff/plan-cms";
import { getSupportPlanCms } from "@/lib/staff/plan-cms-db";
import { listPlanBanners } from "@/lib/staff/plan-banners-db";
import { bannerVisibility, type PlanSectionId } from "@/lib/staff/plan-layout";
import { getAdminRole } from "@/lib/staff/roles";

export const dynamic = "force-dynamic";

/** "125.00 USD", kept in one left-to-right piece inside Arabic text. */
function money(n: number, currency: string) {
  const v = n.toLocaleString("en", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return `⁦${v} ${currency}⁩`;
}

/** Daily backups made since `since` (folder names, read-only mount). */
function backupsSince(since: Date): { count: number; last: Date | null } {
  try {
    const dir = path.join(process.cwd(), "backups");
    let count = 0;
    let last: Date | null = null;
    for (const name of readdirSync(dir)) {
      if (!name.startsWith("daily-")) continue;
      const at = statSync(path.join(dir, name)).mtime;
      if (at >= since) count++;
      if (!last || at > last) last = at;
    }
    return { count, last };
  } catch {
    return { count: 0, last: null };
  }
}

/**
 * The support plan: for the client, what the plan is, where it stands and what
 * it did this month; for support, every control over it (edit, pause, delete,
 * each month paid or not).
 */
export default async function SupportPlanPage() {
  const session = await requireAdminSessionOrRedirect();
  const { locale } = await getRequestDictionary();
  const ar = locale === "ar";
  const L = (a: string, e: string) => (ar ? a : e);
  const c = staffCopy(locale);
  const canManage = (await getAdminRole(session.sub)) === "support";
  const now = new Date();
  const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  const today = now.toISOString().slice(0, 10);

  const staff = await prisma.adminUser.findMany({
    where: { role: "support" },
    orderBy: { createdAt: "asc" },
    select: { id: true, name: true, email: true },
  });
  const member = staff[0] ?? null;
  const sub = member
    ? await prisma.staffSubscription.findUnique({ where: { adminId: member.id }, include: { payments: { orderBy: { periodMonth: "desc" } } } })
    : null;
  const [fixedThisMonth, openErrors, supportMsgs, admins, names, cms, banners] = await Promise.all([
    prisma.appErrorLog.count({ where: { resolvedAt: { gte: monthStart } } }).catch(() => 0),
    prisma.appErrorLog.count({ where: { resolvedAt: null } }).catch(() => 0),
    prisma.staffMessage.count({ where: { authorId: { in: staff.map((s) => s.id) }, createdAt: { gte: monthStart } } }),
    prisma.adminUser.findMany({ select: { totpEnabledAt: true } }),
    prisma.adminUser.findMany({ select: { id: true, name: true } }),
    getSupportPlanCms(),
    listPlanBanners(),
  ]);
  const liveBanners = banners.filter((b) => bannerVisibility(b, now) === "live");
  const nameById = new Map(names.map((n) => [n.id, n.name]));
  const backups = backupsSince(monthStart);
  const build = getBuildInfo();
  const builtAt = build.builtAt && !Number.isNaN(Date.parse(build.builtAt)) ? new Date(build.builtAt) : null;
  const twoStep = admins.filter((a) => a.totpEnabledAt).length;
  const pageTitle = localizeCmsField(locale, cms.pageTitleAr, cms.pageTitleEn, c.payTitle, c.payTitle);
  const pageLead = localizeCmsField(
    locale,
    cms.pageLeadAr,
    cms.pageLeadEn,
    canManage ? c.payLead : c.payLeadClient,
    canManage ? c.payLead : c.payLeadClient
  );
  const coversTitle = localizeCmsField(
    locale,
    cms.coversTitleAr,
    cms.coversTitleEn,
    "ما تشمله الخطة",
    "What the plan covers"
  );
  const heroNote = localizeCmsField(locale, cms.heroNoteAr, cms.heroNoteEn, "", "");

  // ---- the plan's state, told straight
  const fee = sub ? Number(sub.monthlyFee) : 125;
  const currency = sub?.currency ?? "USD";
  const paid = new Set(sub?.payments.map((p) => p.periodMonth) ?? []);
  const ahead = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1));
  const until = sub && !sub.active && sub.endedAt ? sub.endedAt : ahead;
  const months = sub ? billedMonths(sub.startDate, until).map((m) => ({ m, s: monthStatus(m, paid.has(m), sub.dueDay, now) })) : [];
  const due = months.filter((x) => x.s === "due" || x.s === "overdue");
  const overdue = months.filter((x) => x.s === "overdue");
  const notStarted = sub ? sub.startDate.getTime() > now.getTime() : false;
  const paidTotal = sub?.payments.reduce((t, p) => t + Number(p.amount), 0) ?? 0;
  const nextOpen = months.find((x) => x.s !== "paid");
  const state: { key: "none" | "paused" | "starting" | "overdue" | "due" | "good"; label: string; line: string } = !sub
    ? { key: "none", label: L("غير مفعّلة", "Not set up"), line: L("لم تُفعَّل خطة الدعم بعد.", "The support plan is not set up yet.") }
    : !sub.active
      ? {
          key: "paused",
          label: L("متوقفة", "Paused"),
          line: L(`أُوقفت ${sub.endedAt ? formatDate(sub.endedAt, locale, { dateStyle: "medium" }) : ""}. لا فوترة بعد الإيقاف.`, `Paused ${sub.endedAt ? formatDate(sub.endedAt, locale, { dateStyle: "medium" }) : ""}. No billing after that.`),
        }
      : notStarted
        ? {
            key: "starting",
            label: L("تبدأ قريباً", "Starting soon"),
            line: L(`تبدأ ${formatDate(sub.startDate, locale, { day: "numeric", month: "long", year: "numeric" })}.`, `Starts ${formatDate(sub.startDate, locale, { day: "numeric", month: "long", year: "numeric" })}.`),
          }
        : overdue.length
          ? { key: "overdue", label: L("متأخرة", "Overdue"), line: L(`${overdue.length} شهر متأخر · المستحق ${money(due.length * fee, currency)}`, `${overdue.length} month(s) overdue · ${money(due.length * fee, currency)} due`) }
          : due.length
            ? {
                key: "due",
                label: L("مستحقة", "Due"),
                line: L(
                  `مستحق ${money(due.length * fee, currency)} · قبل ${formatDate(dueDateOf(due[0]!.m, sub.dueDay), locale, { day: "numeric", month: "long" })}`,
                  `${money(due.length * fee, currency)} due by ${formatDate(dueDateOf(due[0]!.m, sub.dueDay), locale, { day: "numeric", month: "long" })}`
                ),
              }
            : { key: "good", label: L("سارية ومدفوعة", "Active, paid"), line: L("كل الأشهر مدفوعة. شكراً لك.", "Every month is paid. Thank you.") };

  const featureIcons = [Activity, DatabaseBackup, Wrench, ShieldCheck, Gauge, Search, MessagesSquare, BarChart3] as const;
  const features = cms.features.map((f, i) => ({
    Icon: featureIcons[i % featureIcons.length]!,
    t: locale === "ar" ? f.arTitle || f.enTitle : f.enTitle || f.arTitle,
    d: locale === "ar" ? f.arBody || f.enBody : f.enBody || f.arBody,
  }));
  const thisMonth = [
    { Icon: DatabaseBackup, n: String(backups.count), t: L("نسخة احتياطية هذا الشهر", "backups this month"), s: backups.last ? L(`آخرها ${formatRelative(backups.last, locale)}`, `last ${formatRelative(backups.last, locale)}`) : "" },
    { Icon: Wrench, n: String(fixedThisMonth), t: L("خطأ عولج هذا الشهر", "errors fixed this month"), s: openErrors ? L(`${openErrors} قيد المعالجة`, `${openErrors} in hand`) : L("لا شيء مفتوح", "nothing open") },
    { Icon: Sparkles, n: builtAt ? formatRelative(builtAt, locale) : "—", t: L("آخر تحديث منشور", "last release"), s: "" },
    { Icon: KeyRound, n: `${twoStep}/${admins.length}`, t: L("حساب بتحقق بخطوتين", "accounts with two-step"), s: "" },
    { Icon: MessagesSquare, n: String(supportMsgs), t: L("رسالة من الدعم هذا الشهر", "support messages this month"), s: "" },
  ];
  const statusLabel: Record<MonthStatus, string> = { paid: L("مدفوع", "Paid"), due: L("مستحق", "Due"), overdue: L("متأخر", "Overdue"), upcoming: L("قادم", "Upcoming") };
  const methodLabel = (m: string | null | undefined) => {
    if (!m) return "—";
    if (m === "cash") return c.methodCash;
    if (m === "bank") return c.methodBank;
    if (m === "remittance") return c.methodRemittance;
    return m;
  };
  const MethodIcon = ({ m }: { m: string | null | undefined }) => {
    if (m === "bank") return <Building2 width={14} height={14} strokeWidth={1.5} aria-hidden />;
    if (m === "remittance") return <Send width={14} height={14} strokeWidth={1.5} aria-hidden />;
    return <Banknote width={14} height={14} strokeWidth={1.5} aria-hidden />;
  };
  const monthName = (m: string) => {
    const [y, mo] = m.split("-").map(Number) as [number, number];
    return formatDate(new Date(Date.UTC(y, mo - 1, 15)), locale, { month: "long", year: "numeric" });
  };
  const latestPay = sub?.payments[0] ?? null;
  const paidCount = months.filter((x) => x.s === "paid").length;
  const billedCount = months.filter((x) => x.s !== "upcoming").length;
  const ratio = billedCount ? paidCount / billedCount : sub ? 1 : 0;
  const ringC = 2 * Math.PI * 52;
  const ringLabel = billedCount
    ? L(`${paidCount} من ${billedCount} أشهر مدفوعة`, `${paidCount} of ${billedCount} months paid`)
    : L("لا أشهر مفوترة بعد", "No billed months yet");
  const sinceMonths = sub ? Math.max(0, billedMonths(sub.startDate, now).length) : 0;

  const sectionNodes: Record<PlanSectionId, ReactNode> = {
    banners: liveBanners.length ? (
      <section className="spx-banners" aria-label={L("لافتات", "Banners")} data-count={Math.min(liveBanners.length, 3)}>
        {liveBanners.map((b) => (
          <PlanBannerCard key={b.id} banner={b} locale={locale} />
        ))}
      </section>
    ) : null,

    receipt: latestPay ? (
      <section className="sp-receipt" aria-labelledby="sp-receipt" data-method={latestPay.method || "cash"}>
        <div className="sp-receipt__mark" aria-hidden>
          <CheckCircle2 width={28} height={28} strokeWidth={1.5} />
        </div>
        <div className="sp-receipt__body">
          <p className="sp-receipt__eyebrow">{c.receiptTitle}</p>
          <h2 id="sp-receipt">{c.receiptPaid}</h2>
          {canManage ? (
            <p className="rad-con__how">
              {L(
                "هذا الإيصال يراه العميل فوراً بعد تسجيل الدفعة. راجع الطريقة والمرجع قبل إغلاق المحادثة.",
                "The client sees this receipt as soon as you record the payment. Check method and reference before you close the chat."
              )}
            </p>
          ) : null}
          <p className="sp-receipt__thanks">{c.receiptThanks}</p>
          <dl className="sp-receipt__grid">
            <div>
              <dt>{c.month}</dt>
              <dd>{monthName(latestPay.periodMonth)}</dd>
            </div>
            <div>
              <dt>{c.amount}</dt>
              <dd dir="ltr">{money(Number(latestPay.amount), latestPay.currency)}</dd>
            </div>
            <div>
              <dt>{c.paidAt}</dt>
              <dd>{formatDate(latestPay.paidAt, locale, { dateStyle: "long" })}</dd>
            </div>
            <div>
              <dt>{c.method}</dt>
              <dd className="sp-receipt__method">
                <MethodIcon m={latestPay.method} />
                {methodLabel(latestPay.method)}
              </dd>
            </div>
            {latestPay.reference ? (
              <div>
                <dt>{c.reference}</dt>
                <dd dir="ltr">{latestPay.reference}</dd>
              </div>
            ) : null}
          </dl>
        </div>
      </section>
    ) : null,

    month: cms.showMonthStats ? (
      <section className="sp-sec" aria-labelledby="sp-month">
        <header className="spx-sechead">
          <p className="spx-kicker">{L("تقرير حي", "Live report")}</p>
          <h2 id="sp-month">{L("هذا الشهر من أجل منصتك", "This month, for your platform")}</h2>
          {canManage ? (
            <p className="rad-con__how">
              {L(
                "أرقام حقيقية من المنصة لهذا الشهر: نسخ، أخطاء عولجت، رسائل دعم، وتحقق بخطوتين. استخدمها في المتابعة الشهرية مع العميل.",
                "Real platform numbers for this month: backups, errors fixed, support messages and two-step coverage. Use them in the monthly follow-up with the client."
              )}
            </p>
          ) : null}
        </header>
        <ul className="spx-bento">
          {thisMonth.map(({ Icon, n, t, s }, i) => (
            <li key={t} data-big={i === 0 ? "1" : undefined}>
              <span className="spx-bento__icon" aria-hidden>
                <Icon width={18} height={18} strokeWidth={1.5} />
              </span>
              <b>{n}</b>
              <span>{t}</span>
              {s ? <small>{s}</small> : null}
            </li>
          ))}
        </ul>
      </section>
    ) : null,

    covers: (
      <section className="sp-sec" aria-labelledby="sp-covers">
        <header className="spx-sechead">
          <p className="spx-kicker">{L("الخطة", "The plan")}</p>
          <h2 id="sp-covers">{coversTitle}</h2>
        </header>
        <ul className="spx-feats">
          {features.map(({ Icon, t, d }, i) => (
            <li key={`${i}-${t}`}>
              <span className="spx-feats__n" aria-hidden>
                {String(i + 1).padStart(2, "0")}
              </span>
              <span className="spx-feats__icon" aria-hidden>
                <Icon width={20} height={20} strokeWidth={1.5} />
              </span>
              <b>{t}</b>
              <span>{d}</span>
            </li>
          ))}
        </ul>
      </section>
    ),

    months:
      sub && months.length ? (
        <section className="sp-sec" aria-labelledby="sp-months">
          <header className="spx-sechead">
            <p className="spx-kicker">{L("السجل", "The record")}</p>
            <h2 id="sp-months">{L("الأشهر", "Months")}</h2>
            {canManage ? (
              <p className="rad-con__how">
                {L(
                  "لكل شهر: سجّل الدفع بعد استلام النقد/التحويل، أو أعده غير مدفوع إن سُجّل بالخطأ. الإيصال يظهر أعلى الصفحة للعميل.",
                  "Per month: record payment after cash/transfer arrives, or mark unpaid if logged by mistake. The receipt appears at the top for the client."
                )}
              </p>
            ) : null}
          </header>
          <ol className="sp-months">
            {[...months].reverse().map(({ m, s }) => {
              const pay = sub.payments.find((p) => p.periodMonth === m);
              return (
                <li key={m} data-s={s}>
                  <span className="sp-months__name">{monthName(m)}</span>
                  <span className="sp-months__s">{statusLabel[s]}</span>
                  {pay ? (
                    <small className="sp-months__pay">
                      {formatDate(pay.paidAt, locale, { day: "numeric", month: "short" })}
                      {pay.method ? (
                        <span className="sp-method" data-m={pay.method}>
                          <MethodIcon m={pay.method} />
                          {methodLabel(pay.method)}
                        </span>
                      ) : null}
                    </small>
                  ) : (
                    <small>
                      {L("الاستحقاق", "Due")} {formatDate(dueDateOf(m, sub.dueDay), locale, { day: "numeric", month: "short" })}
                    </small>
                  )}
                  {canManage ? (
                    pay ? (
                      <form action={undoStaffPaymentAction}>
                        <input type="hidden" name="paymentId" value={pay.id} />
                        <button type="submit" className="rad-btn rad-gh rad-sm">{L("اجعله غير مدفوع", "Mark unpaid")}</button>
                      </form>
                    ) : (
                      <RecordPaymentButton subscriptionId={sub.id} unpaidMonths={[m]} defaultMonth={m} amount={fee.toFixed(2)} currency={currency} today={today} c={c} />
                    )
                  ) : null}
                </li>
              );
            })}
          </ol>
        </section>
      ) : null,

    history: sub?.payments.length ? (
      <section className="sp-sec" aria-labelledby="sp-hist">
        <header className="spx-sechead">
          <p className="spx-kicker">{L("الدفعات", "Payments")}</p>
          <h2 id="sp-hist">{L("سجل الدفعات", "Payment history")}</h2>
        </header>
        <div className="sp-table" tabIndex={0} role="region" aria-labelledby="sp-hist">
          <table>
            <thead>
              <tr>
                <th>{L("الشهر", "Month")}</th>
                <th>{L("المبلغ", "Amount")}</th>
                <th>{L("تاريخ الدفع", "Paid on")}</th>
                <th>{L("الطريقة", "Method")}</th>
                <th>{L("المرجع", "Reference")}</th>
                <th>{L("سجّلها", "Recorded by")}</th>
              </tr>
            </thead>
            <tbody>
              {sub.payments.map((p) => (
                <tr key={p.id}>
                  <td>{monthName(p.periodMonth)}</td>
                  <td>{money(Number(p.amount), p.currency)}</td>
                  <td>{formatDate(p.paidAt, locale, { dateStyle: "medium" })}</td>
                  <td>
                    <span className="sp-method" data-m={p.method || ""}>
                      {p.method ? <MethodIcon m={p.method} /> : null}
                      {methodLabel(p.method)}
                    </span>
                  </td>
                  <td dir="ltr">{p.reference || "—"}</td>
                  <td>{p.recordedByAdminId ? nameById.get(p.recordedByAdminId) ?? "—" : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    ) : null,
  };

  return (
    <section data-admin-support-plan="" className="sp spx" data-look={cms.theme}>
      {/* the stage: the plan's state, told at a glance */}
      <div className="spx-stage" data-state={state.key}>
        <span className="spx-stage__aurora" aria-hidden />
        <span className="spx-stage__grain" aria-hidden />
        <div className="spx-stage__top">
          <p className="spx-stage__brand">RARE OUD · CARE</p>
          {canManage ? (
            <Link href="/admin/support-plan/studio" prefetch={false} className="spx-stage__studio">
              <LayoutTemplate width={16} height={16} strokeWidth={1.5} aria-hidden />
              {L("استوديو الصفحة", "Page studio")}
            </Link>
          ) : null}
        </div>
        <div className="spx-stage__grid">
          <div className="spx-stage__copy">
            <span className="spx-pill">{state.label}</span>
            <h1 className="spx-stage__title">{pageTitle}</h1>
            <p className="spx-stage__lead">{pageLead}</p>
            <p className="spx-stage__price">
              <b>{money(fee, currency)}</b>
              <span>{L("شهرياً", "a month")}</span>
            </p>
            <p className="spx-stage__line">{state.line}</p>
            {heroNote ? <p className="spx-stage__note">{heroNote}</p> : null}
            {!canManage && (state.key === "due" || state.key === "overdue") ? (
              <Link href="/admin/channel" className="spx-stage__cta" prefetch={false}>
                {L("تواصل لإتمام الدفع", "Arrange the payment")}
              </Link>
            ) : null}
          </div>
          <div className="spx-stage__visual">
            {cms.showMembershipCard ? (
              <div className="spx-card" aria-hidden>
                <span className="spx-card__brand">RARE OUD · CARE</span>
                <span className="spx-card__title">{sub?.title || c.titleDefault}</span>
                <span className="spx-card__chip" />
                <span className="spx-card__foot">
                  <span>{member?.name ?? "Support"}</span>
                  <span dir="ltr">
                    {sub ? `${String(sub.startDate.getUTCMonth() + 1).padStart(2, "0")}/${String(sub.startDate.getUTCFullYear()).slice(-2)}` : "—"}
                  </span>
                </span>
              </div>
            ) : null}
            <figure className="spx-ring" aria-label={ringLabel}>
              <svg viewBox="0 0 120 120" aria-hidden>
                <circle className="spx-ring__track" cx="60" cy="60" r="52" />
                <circle
                  className="spx-ring__fill"
                  cx="60"
                  cy="60"
                  r="52"
                  strokeDasharray={`${(ringC * ratio).toFixed(1)} ${ringC.toFixed(1)}`}
                />
              </svg>
              <figcaption>
                <b dir="ltr">{Math.round(ratio * 100)}%</b>
                <span>{ringLabel}</span>
              </figcaption>
            </figure>
          </div>
        </div>
        <dl className="spx-facts">
          <div>
            <dt>{L("المدفوع حتى الآن", "Paid so far")}</dt>
            <dd>{money(paidTotal, currency)}</dd>
          </div>
          <div>
            <dt>{L("الاستحقاق التالي", "Next due")}</dt>
            <dd>{sub?.active && nextOpen ? formatDate(dueDateOf(nextOpen.m, sub.dueDay), locale, { day: "numeric", month: "long" }) : "—"}</dd>
          </div>
          <div>
            <dt>{L("بداية الخطة", "Started")}</dt>
            <dd>{sub ? formatDate(sub.startDate, locale, { month: "long", year: "numeric" }) : "—"}</dd>
          </div>
          <div>
            <dt>{L("أشهر الرعاية", "Months of care")}</dt>
            <dd>{sinceMonths || "—"}</dd>
          </div>
        </dl>
      </div>

      {!canManage ? <p className="sp-disclose">{c.presenceDisclosure}</p> : null}

      {cms.sections.filter((s) => s.visible).map((s) => (
        <Fragment key={s.id}>{sectionNodes[s.id]}</Fragment>
      ))}

      {/* support: every control over the plan */}
      {canManage && member ? (
        <section className="sp-sec sp-manage" aria-labelledby="sp-manage">
          <h2 id="sp-manage">{L("إدارة الخطة", "Manage the plan")}</h2>
          <p className="rad-con__how">
            {L(
              "ترتيب العمل: أنشئ أو عدّل الخطة → سجّل الدفع عند الاستلام → أوقف الفوترة إن انتهى الاتفاق → احذف نهائياً فقط إن طُلب إلغاء كامل مع فهم أن الدفعات تُحذف من الواجهة (تبقى في التدقيق).",
              "Workflow: create or edit the plan → record payment on receipt → pause billing if the agreement ends → delete only for a full cancel, knowing payments leave the UI (they stay in the audit)."
            )}
          </p>
          {sub ? (
            <div className="sp-actions">
              <form action={setStaffSubscriptionActiveAction}>
                <input type="hidden" name="subscriptionId" value={sub.id} />
                <input type="hidden" name="active" value={sub.active ? "0" : "1"} />
                <button type="submit" className="sp-act">
                  {sub.active ? <Pause width={18} height={18} strokeWidth={1.5} aria-hidden /> : <Play width={18} height={18} strokeWidth={1.5} aria-hidden />}
                  <span>
                    <b>{sub.active ? L("إيقاف / إلغاء الخطة", "Pause / cancel the plan") : L("استئناف الخطة", "Resume the plan")}</b>
                    <small>{sub.active ? L("تتوقف الفوترة من اليوم، والسجل يبقى.", "Billing stops today; the record stays.") : L("تعود الفوترة من هذا الشهر.", "Billing resumes from this month.")}</small>
                  </span>
                </button>
              </form>
              <details className="sp-act sp-act--edit">
                <summary>
                  <CalendarClock width={18} height={18} strokeWidth={1.5} aria-hidden />
                  <span>
                    <b>{L("تعديل الخطة", "Edit the plan")}</b>
                    <small>{L("الاسم، المبلغ، العملة، بداية الخطة، يوم الاستحقاق.", "Name, fee, currency, start, due day.")}</small>
                  </span>
                </summary>
                <div className="sp-form">
                  <SubscriptionForm
                    adminId={member.id}
                    c={c}
                    draft={{ title: sub.title || c.titleDefault, monthlyFee: fee.toFixed(2), currency, startMonth: monthKey(sub.startDate), dueDay: sub.dueDay, active: sub.active, note: sub.note }}
                  />
                </div>
              </details>
              <details className="sp-act sp-act--danger">
                <summary>
                  <Trash2 width={18} height={18} strokeWidth={1.5} aria-hidden />
                  <span>
                    <b>{L("حذف الخطة نهائياً", "Delete the plan for good")}</b>
                    <small>{L("تُحذف الخطة وكل دفعاتها. تبقى نسخة في سجل التدقيق.", "The plan and all its payments go. A copy stays in the audit log.")}</small>
                  </span>
                </summary>
                <form action={deleteStaffSubscriptionAction} className="sp-del">
                  <input type="hidden" name="subscriptionId" value={sub.id} />
                  <input type="hidden" name="confirm" value="DELETE" />
                  <label>
                    <input type="checkbox" required />
                    {L("أفهم أن الحذف نهائي ولا يمكن التراجع عنه من هنا.", "I understand this is final and cannot be undone here.")}
                  </label>
                  <button type="submit" className="rad-btn rad-sm sp-del__btn">{L("احذف الخطة", "Delete the plan")}</button>
                </form>
              </details>
            </div>
          ) : (
            <div className="sp-form sp-form--setup">
              <p>{L("أنشئ الخطة: الاسم، المبلغ الشهري، وأول شهر يُفوتر (مثلاً 2026-12). بعد استلام المبلغ نقداً سجّل الدفعة ليظهر الإيصال للعميل فوراً.", "Set the plan up: name, monthly fee and the first billed month (e.g. 2026-12). After cash arrives, record the payment so the client sees a receipt at once.")}</p>
              <SubscriptionForm
                adminId={member.id}
                c={c}
                draft={{ title: c.titleDefault, monthlyFee: "125.00", currency: "USD", startMonth: monthKey(monthStart), dueDay: 1, active: true, note: "" }}
              />
            </div>
          )}
        </section>
      ) : null}

      {canManage && !member ? (
        <section className="sp-sec">
          <p className="sp-empty" role="status">
            {c.needSupportAccount}{" "}
            <Link href="/admin/team" prefetch={false} className="rad-link">
              {c.teamBack}
            </Link>
          </p>
        </section>
      ) : null}

      <p className="sp-foot">{c.noOnlinePay}</p>
    </section>
  );
}
