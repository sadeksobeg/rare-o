import Link from "next/link";
import { Activity, Lock } from "lucide-react";
import { Avatar, Card, Pill } from "@/components/ui-kit";
import type { PillTone } from "@/components/ui-kit/pill";
import { NotifyToggle } from "@/components/admin/staff/notify-toggle";
import { ConfirmSubmit } from "@/components/admin/support/confirm-submit";
import { ConsoleLive } from "@/components/admin/support/console-live";
import { SupportQuickActions } from "@/components/admin/support/quick-actions";
import { refreshSiteCacheAction, resolveAppErrorAction, signOutEverywhereAction, unlockLoginAction } from "@/app/support-actions";
import { listLoginLocks } from "@/lib/auth/rate-limit";
import { listAppErrors } from "@/lib/ops/error-log";
import { bytes, storageSnapshot, whatsappState } from "@/lib/ops/system";
import { getBuildInfo } from "@/lib/build-info";
import { requireAdminSessionOrRedirect } from "@/lib/auth/admin-session";
import { countActiveBrokerage } from "@/lib/brokerage/service";
import { prisma } from "@/lib/db/prisma";
import { formatDate, formatRelative } from "@/lib/i18n/format";
import { getRequestDictionary } from "@/lib/i18n/server";
import { uiVisibleRetailRequestWhere } from "@/lib/admin/ui-hidden";
import { consoleCopy } from "@/lib/staff/console-copy";
import { staffCopy } from "@/lib/staff/copy";
import { healthSnapshot } from "@/lib/staff/health";
import { deviceLabel, isOnline } from "@/lib/staff/presence";
import { getAdminRole, isAdminRole } from "@/lib/staff/roles";
import { statusesAwaitingAdmin } from "@/lib/ui/status";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

const DAY = 86_400_000;

function Section({
  id,
  title,
  how,
  children,
}: {
  id: string;
  title: string;
  how?: string;
  children: React.ReactNode;
}) {
  return (
    <section id={id} aria-labelledby={`${id}-h`} className="scroll-mt-24 space-y-3">
      <header className="rad-con__sec-head">
        <h2 id={`${id}-h`} className="text-base font-semibold" style={{ color: "var(--rad-tx)" }}>
          {title}
        </h2>
        {how ? <p className="rad-con__how">{how}</p> : null}
      </header>
      {children}
    </section>
  );
}

function Row({ k, v, tone }: { k: React.ReactNode; v: React.ReactNode; tone?: PillTone }) {
  return (
    <div className="flex items-center justify-between gap-4 border-t px-4 py-3 text-sm first:border-t-0" style={{ borderColor: "var(--rad-bd)" }}>
      <dt style={{ color: "var(--rad-tx2)" }}>{k}</dt>
      <dd className="text-end tabular-nums" style={{ color: "var(--rad-tx)" }}>
        {tone ? <Pill tone={tone}>{v}</Pill> : v}
      </dd>
    </div>
  );
}

function Scroll({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="overflow-x-auto" tabIndex={0} role="region" aria-label={label}>
      {children}
    </div>
  );
}

/** Developer-company console: presence, health, security, operations, search readiness. */
export default async function SupportConsolePage({
  searchParams,
}: {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}) {
  const session = await requireAdminSessionOrRedirect();
  const { locale } = await getRequestDictionary();
  const t = consoleCopy(locale);
  const sc = staffCopy(locale);
  const sp = (await searchParams) ?? {};
  const errorQ = typeof sp.q === "string" ? sp.q.trim() : "";

  if ((await getAdminRole(session.sub)) !== "support") {
    return (
      <Card>
        <p className="flex items-center gap-2 text-sm" style={{ color: "var(--rad-tx2)" }}>
          <Lock className="size-4" strokeWidth={1.5} aria-hidden />
          {sc.errors.forbidden}
        </p>
      </Card>
    );
  }

  const now = new Date();
  const [
    admins,
    events,
    health,
    logins7,
    recovery30,
    sensitive,
    traderGroups,
    retailWaiting,
    retailStale,
    dealsOpen,
    wholesaleWaiting,
    brokerageActive,
    inboxUnread,
    issues,
    published,
    publishedNoImage,
    publishedForSeo,
    imagesNoAlt,
  ] = await Promise.all([
    prisma.adminUser.findMany({
      orderBy: { createdAt: "asc" },
      select: {
        id: true, name: true, email: true, role: true, totpEnabledAt: true,
        lastSeenAt: true, lastSeenPath: true, lastSeenIp: true, lastUserAgent: true, lastLoginAt: true,
      },
    }),
    prisma.adminPresenceEvent.findMany({ orderBy: { createdAt: "desc" }, take: 30 }),
    healthSnapshot(),
    prisma.adminAuditLog.count({ where: { action: "admin.login", createdAt: { gt: new Date(now.getTime() - 7 * DAY) } } }),
    prisma.adminAuditLog.count({ where: { action: "admin.login.recovery_code", createdAt: { gt: new Date(now.getTime() - 30 * DAY) } } }),
    prisma.adminAuditLog.findMany({
      where: { action: { notIn: ["admin.login"] } },
      orderBy: { createdAt: "desc" },
      take: 8,
    }),
    prisma.traderAccount.groupBy({ by: ["status"], _count: { _all: true } }),
    prisma.retailRequest.count({
      where: { AND: [uiVisibleRetailRequestWhere(), { status: { in: statusesAwaitingAdmin("retail") } }] },
    }),
    prisma.retailRequest.count({
      where: {
        AND: [
          uiVisibleRetailRequestWhere(),
          { status: { notIn: ["draft", "completed", "cancelled"] } },
          { updatedAt: { lt: new Date(now.getTime() - 7 * DAY) } },
        ],
      },
    }),
    prisma.dealProposal.count({ where: { status: { in: ["proposed", "negotiating", "accepted", "awaiting_payment"] } } }),
    prisma.wholesaleRequest.count({ where: { status: { in: statusesAwaitingAdmin("wholesale") } } }),
    countActiveBrokerage(),
    prisma.whatsAppConversation.count({ where: { unreadCount: { gt: 0 } } }),
    prisma.staffMessage.count({ where: { kind: "issue", createdAt: { gt: new Date(now.getTime() - 30 * DAY) } } }),
    prisma.product.count({ where: { status: "published" } }),
    prisma.product.count({ where: { status: "published", images: { none: {} } } }),
    prisma.product.findMany({
      where: { status: "published" },
      select: { descriptionAr: true, descriptionEn: true, nameEn: true },
    }),
    prisma.productImage.count({ where: { altAr: "", product: { status: "published" } } }),
  ]);

  const ar = locale === "ar";
  const [storage, wa, openErrors, fixedErrors, errors24] = await Promise.all([
    storageSnapshot(),
    whatsappState(),
    listAppErrors({ open: true, take: 40, q: errorQ || undefined }),
    listAppErrors({ open: false, take: 8 }),
    prisma.appErrorLog.count({ where: { resolvedAt: null, lastAt: { gt: new Date(now.getTime() - DAY) } } }),
  ]);
  const locks = listLoginLocks();
  const build = getBuildInfo();
  const byId = new Map(admins.map((a) => [a.id, a]));
  const onlineOthers = admins.filter((a) => a.id !== session.sub && isOnline(a.lastSeenAt, now));
  const clients = admins.filter((a) => a.role !== "support");
  const clientLastSeen = clients
    .map((a) => a.lastSeenAt)
    .filter((d): d is Date => !!d)
    .sort((a, b) => b.getTime() - a.getTime())[0];
  const clientOnline = clients.some((a) => isOnline(a.lastSeenAt, now));
  const no2fa = admins.filter((a) => !a.totpEnabledAt);
  const shortAr = publishedForSeo.filter((p) => p.descriptionAr.trim().length < 120).length;
  const noEn = publishedForSeo.filter((p) => !p.nameEn.trim() || !p.descriptionEn.trim()).length;
  const traders = Object.fromEntries(traderGroups.map((g) => [g.status, g._count._all]));
  const queue = retailWaiting + wholesaleWaiting + inboxUnread;
  const backupAgeH = health.latestBackup ? (now.getTime() - health.latestBackup.at.getTime()) / 3_600_000 : null;
  const diskTight = health.disk ? health.disk.usedPct >= 80 : false;
  const envMissing = health.env.some((e) => !e.set && !e.optional);
  const systemTone: PillTone = !health.dbOk ? "err" : diskTight || envMissing || (backupAgeH !== null && backupAgeH > 30) ? "warn" : "ok";
  const systemLabel = !health.dbOk ? t.down : systemTone === "ok" ? t.ok : t.degraded;
  const role = (r: string) => sc.roles[isAdminRole(r) ? r : "admin"];
  const hours = (s: number) => (s < 3600 ? `${Math.round(s / 60)}m` : s < 172800 ? `${Math.round(s / 3600)}h` : `${Math.round(s / 86400)}d`);

  const kpis = [
    { k: t.kpi.online, v: String(onlineOthers.length), tone: onlineOthers.length ? ("ok" as PillTone) : undefined },
    {
      k: t.kpi.clientSeen,
      v: clientOnline ? t.now : clientLastSeen ? formatRelative(clientLastSeen, locale) : t.never,
      tone: clientOnline ? ("ok" as PillTone) : undefined,
    },
    { k: t.kpi.system, v: systemLabel, tone: systemTone },
    { k: t.kpi.queue, v: String(queue), tone: queue ? ("warn" as PillTone) : undefined },
    { k: t.kpi.issues, v: String(issues), tone: issues ? ("warn" as PillTone) : undefined },
  ];

  type Tone = "ok" | "warn" | "err";
  const waOk = wa?.state === "CONNECTED" && (wa.heartbeatAgeSec ?? 9999) < 300;
  const checks: { id: string; label: string; value: string; detail: string; tone: Tone }[] = [
    {
      id: "site",
      label: ar ? "الموقع" : "Website",
      value: ar ? "يعمل" : "Up",
      detail: `${build.sha ?? "dev"} · ${ar ? "منذ" : "up"} ${hours(health.uptimeSec)}`,
      tone: "ok",
    },
    {
      id: "db",
      label: ar ? "قاعدة البيانات" : "Database",
      value: health.dbOk ? `${health.dbLatencyMs ?? "?"} ms` : ar ? "متوقفة" : "Down",
      detail: health.dbOk ? (ar ? "تستجيب" : "Responding") : ar ? "لا تستجيب" : "Not responding",
      tone: !health.dbOk ? "err" : (health.dbLatencyMs ?? 0) > 300 ? "warn" : "ok",
    },
    {
      id: "wa",
      label: ar ? "واتساب" : "WhatsApp",
      value: wa ? (waOk ? (ar ? "متصل" : "Connected") : wa.state) : "—",
      detail: wa?.heartbeatAgeSec != null ? (ar ? `آخر نبضة قبل ${hours(wa.heartbeatAgeSec)}` : `last beat ${hours(wa.heartbeatAgeSec)} ago`) : ar ? "لا بيانات" : "no data",
      tone: !wa ? "warn" : waOk ? "ok" : wa.state === "CONNECTED" ? "warn" : "err",
    },
    {
      id: "backup",
      label: ar ? "النسخ الاحتياطي" : "Backups",
      value: health.latestBackup ? formatRelative(health.latestBackup.at, locale) : ar ? "غير مرئي" : "Not visible",
      detail: ar ? "يومي: قاعدة البيانات والملفات" : "Daily: database and files",
      tone: backupAgeH === null ? "warn" : backupAgeH > 30 ? "err" : "ok",
    },
    {
      id: "disk",
      label: ar ? "القرص" : "Disk",
      value: health.disk ? `${health.disk.usedPct}%` : "—",
      detail: health.disk ? (ar ? `متاح ${health.disk.freeGb} غ.ب` : `${health.disk.freeGb} GB free`) : "",
      tone: !health.disk ? "warn" : health.disk.usedPct >= 85 ? "err" : health.disk.usedPct >= 75 ? "warn" : "ok",
    },
    {
      id: "errors",
      label: ar ? "الأخطاء (24 س)" : "Errors (24 h)",
      value: String(errors24),
      detail: openErrors.length ? (ar ? `${openErrors.length} مفتوح` : `${openErrors.length} open`) : ar ? "لا شيء مفتوح" : "nothing open",
      tone: errors24 > 0 ? "warn" : "ok",
    },
    {
      id: "security",
      label: ar ? "الأمان" : "Security",
      value: no2fa.length ? (ar ? `${no2fa.length} بلا خطوتين` : `${no2fa.length} without 2-step`) : ar ? "سليم" : "Good",
      detail: locks.length ? (ar ? `${locks.length} دخول مقفل` : `${locks.length} locked sign-ins`) : ar ? "لا دخول مقفل" : "no locked sign-ins",
      tone: no2fa.length || locks.length ? "warn" : "ok",
    },
  ];
  const bad = checks.filter((c) => c.tone === "err");
  const warn = checks.filter((c) => c.tone === "warn");
  const overall = bad.length
    ? { tone: "err" as Tone, title: ar ? "عطل يحتاج تدخلاً" : "Something is down", lead: bad.map((c) => c.label).join(" · ") }
    : warn.length
      ? { tone: "warn" as Tone, title: ar ? "يعمل، مع ما يحتاج انتباهاً" : "Running, with things to look at", lead: warn.map((c) => `${c.label}: ${c.value}`).join(" · ") }
      : { tone: "ok" as Tone, title: ar ? "كل الأنظمة تعمل" : "All systems working", lead: ar ? "لا شيء يحتاج تدخلاً الآن." : "Nothing needs you right now." };
  // states and numbers only: safe to paste anywhere
  const report = [
    `RARE OUD · ${now.toISOString()}`,
    `build ${build.sha ?? "dev"} · uptime ${hours(health.uptimeSec)} · node ${health.node} · rss ${health.rssMb} MB`,
    ...checks.map((c) => `${c.tone.toUpperCase().padEnd(4)} ${c.id}: ${c.value} (${c.detail})`),
    `db ${bytes(storage.dbBytes, false)} · files ${bytes(storage.uploads?.bytes, false)}`,
    ...openErrors.slice(0, 5).map((er) => `error ×${er.count} [${er.source}] ${er.path} — ${er.message.slice(0, 120)}`),
  ].join("\n");

  return (
    <div data-admin-support-console="" className="space-y-8 pb-16">
      <header className="rad-phead">
        <div className="flex min-w-0 flex-1 flex-wrap items-end justify-between gap-3">
          <div className="min-w-0">
            <h1>{t.title}</h1>
            <p>{t.lead}</p>
          </div>
          <NotifyToggle labels={{ on: t.notifyOn, hint: t.notifyOnHint, granted: t.notifyGranted, denied: t.notifyDenied }} />
        </div>
      </header>

      <nav aria-label={t.title} className="flex flex-wrap gap-2">
        {(
          [
            ["errors", ar ? "الأخطاء" : "Errors"],
            ["storage", ar ? "التخزين" : "Storage"],
            ["tools", ar ? "إصلاح سريع" : "Quick fixes"],
            ...(["presence", "health", "security", "ops", "seo", "links"] as const).map((id) => [id, t.nav[id]] as const),
          ] as const
        ).map(([id, label]) => (
          <a key={id} href={`#${id}`} className="rad-btn rad-gh rad-sm">
            {label}
          </a>
        ))}
        <Link href="/admin/support/diagnose" className="rad-btn rad-pri rad-sm" prefetch={false}>
          {ar ? "التشخيص: العالق، المخزون، الصور، النسخ" : "Diagnose: stuck, stock, media, backups"}
        </Link>
      </nav>

      {/* one line: is everything all right */}
      <section className="rad-con__hero" data-tone={overall.tone} aria-labelledby="con-status">
        <div className="rad-con__hero-main">
          <span className="rad-con__orb" aria-hidden />
          <div>
            <h2 id="con-status">{overall.title}</h2>
            <p>{overall.lead}</p>
            <p className="rad-con__how">{t.how.hero}</p>
          </div>
        </div>
        <ConsoleLive at={now.toISOString()} report={report} ar={ar} />
      </section>

      <ul className="rad-con__checks" aria-label={ar ? "فحوص الأنظمة" : "System checks"}>
        {checks.map((c) => (
          <li key={c.id} className="rad-con__check" data-tone={c.tone}>
            <span className="rad-con__dot" aria-hidden />
            <span className="rad-con__ck">{c.label}</span>
            <b>{c.value}</b>
            <small>{c.detail}</small>
          </li>
        ))}
      </ul>

      <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {kpis.map((x) => (
          <div key={x.k} className="rad-card p-4">
            <dt className="text-xs" style={{ color: "var(--rad-tx3)" }}>
              {x.k}
            </dt>
            <dd className="mt-2 text-xl font-semibold tabular-nums" style={{ color: "var(--rad-tx)" }}>
              {x.tone ? <Pill tone={x.tone}>{x.v}</Pill> : x.v}
            </dd>
          </div>
        ))}
      </dl>

      <SupportQuickActions
        ar={ar}
        howQuick={t.how.quick}
        howPlaybooks={t.how.playbooks}
        locks={locks.length}
        openErrors={openErrors.length}
        waOk={waOk}
        diskPct={health.disk?.usedPct ?? null}
        backupAgeH={backupAgeH}
        resolveAllConfirm={t.errors.resolveAllConfirm}
      />

      <Section id="errors" title={t.errors.title} how={t.how.errors}>
        <Card padded={false} className="rad-con__errors">
          <div className="rad-con__errhead">
            <p>
              {openErrors.length
                ? ar
                  ? `${openErrors.length} خطأ مفتوح · ${errors24} في آخر 24 ساعة`
                  : `${openErrors.length} open · ${errors24} in the last 24 h`
                : ar
                  ? "لا أخطاء مفتوحة. كل خطأ يقع على الخادم أو في متصفح زائر يظهر هنا تلقائياً."
                  : "No open errors. Any error on the server or in a visitor's browser shows here by itself."}
            </p>
            <div className="rad-con__errtools">
              <a href="/api/admin/errors-export" download className="rad-btn rad-gh rad-sm">
                {t.errors.export}
              </a>
              {openErrors.length > 1 ? (
                <form action={resolveAppErrorAction}>
                  <input type="hidden" name="all" value="1" />
                  <ConfirmSubmit className="rad-btn rad-gh rad-sm" message={t.errors.resolveAllConfirm}>
                    {t.errors.resolveAll}
                  </ConfirmSubmit>
                </form>
              ) : null}
            </div>
          </div>
          <form method="get" action="/admin/support#errors" className="rad-con__errsearch">
            <label className="sr-only" htmlFor="err-q">
              {t.errors.search}
            </label>
            <input id="err-q" name="q" defaultValue={errorQ} placeholder={t.errors.search} className="rad-inp" dir="ltr" />
            <button type="submit" className="rad-btn rad-gh rad-sm">
              {t.errors.searchGo}
            </button>
            {errorQ ? (
              <Link href="/admin/support#errors" className="rad-btn rad-gh rad-sm" prefetch={false}>
                {ar ? "مسح" : "Clear"}
              </Link>
            ) : null}
          </form>
          {openErrors.length ? (
            <ul>
              {openErrors.map((er) => {
                const channelBody = [
                  ar ? "مشكلة من سجل الأخطاء:" : "Issue from the error log:",
                  er.message,
                  er.path ? `path: ${er.path}` : "",
                  `source: ${er.source} · ×${er.count}`,
                ]
                  .filter(Boolean)
                  .join("\n");
                return (
                  <li key={er.id}>
                    <details>
                      <summary>
                        <span className="rad-con__src" data-src={er.source}>
                          {er.source === "server" ? (ar ? "الخادم" : "Server") : ar ? "المتصفح" : "Browser"}
                        </span>
                        <b dir="ltr">{er.message}</b>
                        <span className="rad-con__count">× {er.count}</span>
                        <time dateTime={er.lastAt.toISOString()}>{formatRelative(er.lastAt, locale)}</time>
                      </summary>
                      <div className="rad-con__errbody">
                        <p>
                          <span>{ar ? "الصفحة" : "Page"}</span> <bdi dir="ltr">{er.path || "—"}</bdi>
                        </p>
                        <p>
                          <span>{ar ? "أول مرة" : "First seen"}</span>{" "}
                          {formatDate(er.firstAt, locale, { dateStyle: "medium", timeStyle: "short" })}
                        </p>
                        {er.digest ? (
                          <p>
                            <span>{ar ? "رمز الخطأ" : "Digest"}</span> <bdi dir="ltr">{er.digest}</bdi>
                          </p>
                        ) : null}
                        {er.detail ? <pre dir="ltr">{er.detail}</pre> : null}
                        <form action={resolveAppErrorAction} className="rad-con__resolve">
                          <input type="hidden" name="id" value={er.id} />
                          <label className="sr-only" htmlFor={`note-${er.id}`}>
                            {t.errors.resolveNote}
                          </label>
                          <input id={`note-${er.id}`} name="note" maxLength={500} placeholder={t.errors.resolveNote} className="rad-inp" />
                          <button type="submit" className="rad-btn rad-pri rad-sm">
                            {t.errors.resolve}
                          </button>
                        </form>
                        <Link
                          href={`/admin/channel?kind=issue&prefill=${encodeURIComponent(channelBody)}`}
                          className="rad-btn rad-gh rad-sm"
                          prefetch={false}
                        >
                          {t.errors.toChannel}
                        </Link>
                      </div>
                    </details>
                  </li>
                );
              })}
            </ul>
          ) : null}
          {fixedErrors.length ? (
            <p className="rad-con__fixed">
              {ar ? "آخر ما أُصلح: " : "Recently fixed: "}
              {fixedErrors.map((er) => er.message.slice(0, 40)).join(" · ")}
            </p>
          ) : null}
        </Card>
      </Section>

      <div className="grid gap-8 lg:grid-cols-2">
        <Section id="storage" title={ar ? "التخزين" : "Storage"} how={t.how.storage}>
          <Card className="rad-con__storage">
            {health.disk ? (
              <div className="rad-con__meter" data-tone={health.disk.usedPct >= 85 ? "err" : health.disk.usedPct >= 75 ? "warn" : "ok"}>
                <p>
                  <span>{ar ? "قرص الخادم" : "Server disk"}</span>
                  <b dir="ltr">{health.disk.usedPct}%</b>
                </p>
                <i style={{ "--w": `${health.disk.usedPct}%` } as React.CSSProperties} />
                <small>
                  {ar ? `متاح ${health.disk.freeGb} غ.ب من ${health.disk.totalGb}` : `${health.disk.freeGb} GB free of ${health.disk.totalGb}`}
                </small>
              </div>
            ) : null}
            <div className="rad-con__sizes">
              <p>
                <span>{ar ? "قاعدة البيانات" : "Database"}</span>
                <b dir="ltr">{bytes(storage.dbBytes, ar)}</b>
              </p>
              <p>
                <span>{ar ? "الصور والملفات" : "Pictures and files"}</span>
                <b dir="ltr">{bytes(storage.uploads?.bytes, ar)}</b>
                <small>{storage.uploads ? (ar ? `${storage.uploads.files} ملف` : `${storage.uploads.files} files`) : ""}</small>
              </p>
            </div>
            {storage.uploads?.folders.length ? (
              <ul className="rad-con__bars" aria-label={ar ? "حسب المجلد" : "By folder"}>
                {storage.uploads.folders.slice(0, 6).map((fo) => (
                  <li key={fo.name}>
                    <span dir="ltr">{fo.name}</span>
                    <i style={{ "--w": `${Math.max(2, Math.round((fo.bytes / Math.max(1, storage.uploads!.bytes)) * 100))}%` } as React.CSSProperties} />
                    <b dir="ltr">{bytes(fo.bytes, ar)}</b>
                  </li>
                ))}
              </ul>
            ) : null}
            {storage.tables.length ? (
              <ul className="rad-con__bars" aria-label={ar ? "أكبر الجداول" : "Largest tables"}>
                {storage.tables.map((tb) => (
                  <li key={tb.name}>
                    <span dir="ltr">{tb.name}</span>
                    <i style={{ "--w": `${Math.max(2, Math.round((tb.bytes / Math.max(1, storage.dbBytes ?? 1)) * 100))}%` } as React.CSSProperties} />
                    <b dir="ltr">{bytes(tb.bytes, ar)}</b>
                  </li>
                ))}
              </ul>
            ) : null}
          </Card>
        </Section>

        <Section id="tools" title={ar ? "أدوات الإصلاح السريع" : "Quick fixes"} how={t.how.tools}>
          <Card className="rad-con__tools">
            <form action={refreshSiteCacheAction} className="rad-con__tool">
              <div>
                <b>{ar ? "تحديث صفحات الموقع" : "Refresh the site's pages"}</b>
                <small>{ar ? "يعيد بناء الصفحات المخزّنة عند زيارتها التالية. استعمله إن ظهرت معلومة قديمة بعد تعديل." : "Rebuilds cached pages on their next visit. Use it when a page shows something old after an edit."}</small>
              </div>
              <button type="submit" className="rad-btn rad-gh rad-sm">{ar ? "تحديث" : "Refresh"}</button>
            </form>
            <div className="rad-con__tool rad-con__tool--list">
              <div>
                <b>{ar ? "دخول مقفل" : "Locked sign-ins"}</b>
                <small>{ar ? "بعد 5 محاولات خاطئة يُقفل الدخول 15 دقيقة. يمكنك فتحه الآن." : "After 5 wrong tries sign-in locks for 15 minutes. You can lift it now."}</small>
              </div>
              {locks.length ? (
                <ul>
                  {locks.map((l) => (
                    <li key={`${l.scope}:${l.identity}`}>
                      <span dir="ltr">{l.identity}</span>
                      <small>
                        {l.scope} · {l.failures}× {l.lockedForSec ? (ar ? `· مقفل ${Math.ceil(l.lockedForSec / 60)} د` : `· locked ${Math.ceil(l.lockedForSec / 60)} min`) : ""}
                      </small>
                      <form action={unlockLoginAction}>
                        <input type="hidden" name="scope" value={l.scope} />
                        <input type="hidden" name="identity" value={l.identity} />
                        <button type="submit" className="rad-btn rad-gh rad-sm">{ar ? "فتح" : "Unlock"}</button>
                      </form>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="rad-con__none">{ar ? "لا شيء مقفل" : "Nothing locked"}</p>
              )}
            </div>
            <div className="rad-con__tool rad-con__tool--list">
              <div>
                <b>{ar ? "الحسابات والتحقق بخطوتين" : "Accounts and two-step sign-in"}</b>
                <small>{ar ? "«خروج من كل الأجهزة» يطلب من الحساب الدخول من جديد (لجهاز مفقود أو كلمة مرور مشكوك بها)." : "“Sign out everywhere” makes the account sign in again (a lost device or a doubtful password)."}</small>
              </div>
              <ul>
                {admins.map((a) => (
                  <li key={a.id}>
                    <span>{a.name}</span>
                    <small>
                      {role(a.role)} · {a.totpEnabledAt ? (ar ? "خطوتان مفعّلتان" : "2-step on") : ar ? "بلا خطوتين" : "no 2-step"}
                    </small>
                    {a.id !== session.sub ? (
                      <form action={signOutEverywhereAction}>
                        <input type="hidden" name="id" value={a.id} />
                        <button type="submit" className="rad-btn rad-gh rad-sm">{ar ? "خروج من كل الأجهزة" : "Sign out everywhere"}</button>
                      </form>
                    ) : (
                      <em>{ar ? "أنت" : "You"}</em>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          </Card>
        </Section>
      </div>

      <Section id="presence" title={t.presence.title} how={t.how.presence}>
        <Card padded={false} className="overflow-hidden">
          <Scroll label={t.presence.title}>
            <table className="min-w-full text-sm">
              <thead className="text-xs" style={{ color: "var(--rad-tx3)" }}>
                <tr>
                  {[t.presence.account, t.presence.status, t.presence.where, t.presence.device, t.presence.ip, t.presence.lastLogin, t.presence.twofa].map((h) => (
                    <th key={h} className="whitespace-nowrap px-4 py-3 text-start font-medium">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {admins.map((a) => {
                  const on = isOnline(a.lastSeenAt, now);
                  return (
                    <tr key={a.id} className="border-t" style={{ borderColor: "var(--rad-bd)" }}>
                      <td className="px-4 py-3">
                        <span className="flex items-center gap-3">
                          <span className="relative">
                            <Avatar size="sm" gradient={a.role === "support" ? "" : "g2"}>
                              {a.name.trim().slice(0, 1) || "?"}
                            </Avatar>
                            <span
                              aria-hidden
                              className={cn("absolute -bottom-0.5 -end-0.5 size-3 rounded-full border-2")}
                              style={{
                                borderColor: "var(--rad-surface, var(--rad-bg))",
                                background: on ? "var(--rad-ok, #3fb37f)" : "var(--rad-tx3)",
                              }}
                            />
                          </span>
                          <span className="min-w-0">
                            <b className="block font-medium" style={{ color: "var(--rad-tx)" }}>
                              {a.name} {a.id === session.sub ? <span style={{ color: "var(--rad-tx3)" }}>{t.presence.you}</span> : null}
                            </b>
                            <span className="block text-xs" style={{ color: "var(--rad-tx3)" }}>
                              {role(a.role)} · <bdi dir="ltr">{a.email}</bdi>
                            </span>
                          </span>
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3">
                        {on ? (
                          <Pill tone="ok">{t.presence.online}</Pill>
                        ) : (
                          <span style={{ color: "var(--rad-tx2)" }}>
                            {a.lastSeenAt ? (
                              <time dateTime={a.lastSeenAt.toISOString()} title={formatDate(a.lastSeenAt, locale, { dateStyle: "medium", timeStyle: "short" })}>
                                {t.presence.lastSeen} {formatRelative(a.lastSeenAt, locale)}
                              </time>
                            ) : (
                              t.never
                            )}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs" dir="ltr">
                        {a.lastSeenPath || "—"}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-xs">{deviceLabel(a.lastUserAgent)}</td>
                      <td className="px-4 py-3 font-mono text-xs" dir="ltr">
                        {a.lastSeenIp || "—"}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-xs">
                        {a.lastLoginAt ? formatDate(a.lastLoginAt, locale, { dateStyle: "short", timeStyle: "short" }) : "—"}
                      </td>
                      <td className="px-4 py-3">
                        <Pill tone={a.totpEnabledAt ? "ok" : "warn"}>{a.totpEnabledAt ? t.health.on : t.health.off}</Pill>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </Scroll>
        </Card>
        <Card>
          <details className="con-fold">
          <summary className="mb-1 text-sm font-medium" style={{ color: "var(--rad-tx2)" }}>
            {t.presence.timeline} ({events.length})
          </summary>
          {events.length === 0 ? (
            <p className="text-sm" style={{ color: "var(--rad-tx3)" }}>
              {t.presence.empty}
            </p>
          ) : (
            <ol className="space-y-2 text-sm">
              {events.map((e) => {
                const a = byId.get(e.adminId);
                return (
                  <li key={e.id} className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <Activity className="size-3.5" strokeWidth={1.5} aria-hidden style={{ color: "var(--rad-tx3)" }} />
                    <b style={{ color: "var(--rad-tx)" }}>{a?.name ?? "—"}</b>
                    <span style={{ color: "var(--rad-tx2)" }}>{t.presence.kinds[e.kind === "login" ? "login" : "online"]}</span>
                    <time className="text-xs" style={{ color: "var(--rad-tx3)" }} dateTime={e.createdAt.toISOString()}>
                      {formatDate(e.createdAt, locale, { dateStyle: "short", timeStyle: "short" })}
                    </time>
                    <span className="text-xs" style={{ color: "var(--rad-tx3)" }}>
                      {deviceLabel(e.userAgent)}
                    </span>
                  </li>
                );
              })}
            </ol>
          )}
          </details>
        </Card>
      </Section>

      <div className="grid gap-8 lg:grid-cols-2">
        <Section id="health" title={t.health.title} how={t.how.health}>
          <Card padded={false}>
            <dl>
              <Row k={t.health.db} v={health.dbOk ? t.ok : t.down} tone={health.dbOk ? "ok" : "err"} />
              <Row k={t.health.latency} v={health.dbLatencyMs !== null ? <bdi dir="ltr">{health.dbLatencyMs} ms</bdi> : "—"} />
              <Row
                k={t.health.migration}
                v={<bdi dir="ltr" className="font-mono text-xs">{health.migration?.name ?? "—"}</bdi>}
              />
              <Row k={t.health.uptime} v={<bdi dir="ltr">{hours(health.uptimeSec)}</bdi>} />
              <Row k={t.health.node} v={<bdi dir="ltr">{health.node}</bdi>} />
              <Row k={t.health.memory} v={<bdi dir="ltr">{health.rssMb} MB</bdi>} />
              <Row
                k={t.health.disk}
                v={health.disk ? <bdi dir="ltr">{`${health.disk.freeGb} / ${health.disk.totalGb} GB (${health.disk.usedPct}%)`}</bdi> : "—"}
                tone={health.disk ? (diskTight ? "warn" : "ok") : undefined}
              />
              <Row
                k={t.health.backup}
                v={health.latestBackup ? formatRelative(health.latestBackup.at, locale) : t.health.backupNA}
                tone={backupAgeH === null ? undefined : backupAgeH > 30 ? "warn" : "ok"}
              />
              <Row k={`${t.health.whatsapp} · ${t.health.waConnect}`} v={health.whatsapp.connectOnStart ? t.health.on : t.health.off} tone={health.whatsapp.connectOnStart ? "warn" : "no"} />
              <Row k={`${t.health.whatsapp} · ${t.health.waOutbound}`} v={health.whatsapp.outbound ? t.health.on : t.health.off} tone={health.whatsapp.outbound ? "warn" : "no"} />
            </dl>
          </Card>
          <Card padded={false}>
            <h3 className="px-4 pt-3 text-sm font-medium" style={{ color: "var(--rad-tx2)" }}>
              {t.health.env}
            </h3>
            <dl>
              {health.env.map((e) => (
                <Row
                  key={e.name}
                  k={<bdi dir="ltr" className="font-mono text-xs">{e.name}</bdi>}
                  v={e.set ? t.health.envPresent : e.optional ? t.health.envOptional : t.health.envMissing}
                  tone={e.set ? "ok" : e.optional ? "no" : "err"}
                />
              ))}
            </dl>
          </Card>
        </Section>

        <div className="space-y-8">
          <Section id="security" title={t.security.title} how={t.how.security}>
            <Card padded={false}>
              <dl>
                <Row k={t.security.no2fa} v={String(no2fa.length)} tone={no2fa.length ? "warn" : "ok"} />
                <Row k={t.security.logins7} v={String(logins7)} />
                <Row k={t.security.recovery} v={String(recovery30)} tone={recovery30 ? "warn" : undefined} />
                <Row
                  k={t.security.traders}
                  v={`${traders.active ?? 0} ${t.security.active} · ${traders.disabled ?? 0} ${t.security.disabled}`}
                />
              </dl>
            </Card>
            <Card>
              <h3 className="mb-3 text-sm font-medium" style={{ color: "var(--rad-tx2)" }}>
                {t.security.recent}
              </h3>
              <ol className="space-y-2 text-sm">
                {sensitive.map((r) => (
                  <li key={r.id} className="flex flex-wrap items-center gap-x-3">
                    <code className="text-xs" dir="ltr" style={{ color: "var(--rad-tx)" }}>
                      {r.action}
                    </code>
                    <span className="text-xs" style={{ color: "var(--rad-tx3)" }}>
                      {r.adminId ? byId.get(r.adminId)?.name ?? "—" : "cli"} · {formatRelative(r.createdAt, locale)}
                    </span>
                  </li>
                ))}
              </ol>
              <Link href="/admin/team?tab=audit" className="mt-3 inline-block text-sm underline-offset-4 hover:underline" style={{ color: "var(--rad-ac)" }}>
                {t.security.openAudit}
              </Link>
            </Card>
          </Section>

          <Section id="ops" title={t.ops.title} how={t.how.ops}>
            <Card padded={false}>
              <dl>
                <Row k={t.ops.retail} v={<Link href="/admin/requests">{retailWaiting}</Link>} tone={retailWaiting ? "warn" : undefined} />
                <Row k={t.ops.retailStale} v={String(retailStale)} tone={retailStale ? "warn" : undefined} />
                <Row k={t.ops.deals} v={<Link href="/admin/deals">{dealsOpen}</Link>} />
                <Row k={t.ops.wholesale} v={<Link href="/admin/wholesale">{wholesaleWaiting}</Link>} tone={wholesaleWaiting ? "warn" : undefined} />
                <Row k={t.ops.brokerage} v={<Link href="/admin/brokerage">{brokerageActive}</Link>} />
                <Row k={t.ops.inbox} v={<Link href="/admin/inbox">{inboxUnread}</Link>} tone={inboxUnread ? "warn" : undefined} />
              </dl>
            </Card>
          </Section>
        </div>
      </div>

      <div className="grid gap-8 lg:grid-cols-2">
        <Section id="seo" title={t.seo.title} how={t.how.seo}>
          <Card padded={false}>
            <dl>
              <Row k={t.seo.published} v={String(published)} />
              <Row k={t.seo.noImage} v={String(publishedNoImage)} tone={publishedNoImage ? "warn" : "ok"} />
              <Row k={t.seo.shortAr} v={String(shortAr)} tone={shortAr ? "warn" : "ok"} />
              <Row k={t.seo.noEn} v={String(noEn)} tone={noEn ? "warn" : "ok"} />
              <Row k={t.seo.noAlt} v={String(imagesNoAlt)} tone={imagesNoAlt ? "warn" : "ok"} />
              <Row
                k={t.seo.siteUrl}
                v={health.env.find((e) => e.name === "NEXT_PUBLIC_SITE_URL")?.set ? t.health.envPresent : t.health.envMissing}
                tone={health.env.find((e) => e.name === "NEXT_PUBLIC_SITE_URL")?.set ? "ok" : "err"}
              />
              <Row
                k={t.seo.verification}
                v={health.env.find((e) => e.name === "GOOGLE_SITE_VERIFICATION")?.set ? t.health.envPresent : t.health.envMissing}
                tone={health.env.find((e) => e.name === "GOOGLE_SITE_VERIFICATION")?.set ? "ok" : "warn"}
              />
              <Row k={t.seo.sitemap} v={<a href="/sitemap.xml" dir="ltr">/sitemap.xml</a>} />
              <Row k={t.seo.robots} v={<a href="/robots.txt" dir="ltr">/robots.txt</a>} />
            </dl>
          </Card>
          <p className="text-xs" style={{ color: "var(--rad-tx3)" }}>
            {t.seo.handbook}
          </p>
        </Section>

        <Section id="links" title={t.links.title} how={t.how.links}>
          <Card>
            <ul className="space-y-3 text-sm">
              <li><Link href="/admin/support-plan" style={{ color: "var(--rad-ac)" }}>{t.links.plan}</Link></li>
              <li><Link href="/admin/channel" style={{ color: "var(--rad-ac)" }}>{t.links.channel}</Link></li>
              <li><Link href="/admin/team" style={{ color: "var(--rad-ac)" }}>{t.links.team}</Link></li>
              <li><a href="/api/admin/audit-export" download style={{ color: "var(--rad-ac)" }}>{t.links.audit}</a></li>
              <li style={{ color: "var(--rad-tx3)" }}>{t.links.handbook}</li>
            </ul>
          </Card>
        </Section>
      </div>
    </div>
  );
}
