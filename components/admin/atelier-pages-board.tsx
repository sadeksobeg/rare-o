"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Check,
  Copy,
  CopyPlus,
  ExternalLink,
  Eye,
  Hammer,
  PenLine,
  Plus,
  Search,
  ShieldCheck,
} from "lucide-react";
import {
  cloneAtelierPresentationAction,
  createAtelierPageAction,
} from "@/app/atelier-actions";

export type AtelierCard = {
  id: string;
  label: string;
  status: "draft" | "live" | "archived";
  revoked: boolean;
  expired: boolean;
  themeKey: "night" | "plum" | "sand";
  clientLine: string;
  modelLine: string;
  orderReference: string;
  heroImagePath: string;
  pageUrl: string;
  viewCount: number;
  lastViewedAt: string | null;
  updatedAt: string;
  accepted: boolean;
  journeyDone: number;
  journeyTotal: number;
  liveMissing: number;
};

type Filter = "all" | "live" | "draft" | "archived";

function relTime(iso: string, ar: boolean): string {
  const diff = Date.now() - new Date(iso).getTime();
  const rtf = new Intl.RelativeTimeFormat(ar ? "ar" : "en", { numeric: "auto" });
  const mins = Math.round(diff / 60000);
  if (Math.abs(mins) < 60) return rtf.format(-mins, "minute");
  const hrs = Math.round(mins / 60);
  if (Math.abs(hrs) < 24) return rtf.format(-hrs, "hour");
  return rtf.format(-Math.round(hrs / 24), "day");
}

export function AtelierPagesBoard({
  cards,
  locale,
  canManage,
}: {
  cards: AtelierCard[];
  locale: "ar" | "en";
  canManage: boolean;
}) {
  const ar = locale === "ar";
  const L = (a: string, e: string) => (ar ? a : e);
  const router = useRouter();
  const [filter, setFilter] = useState<Filter>("all");
  const [q, setQ] = useState("");
  const [copied, setCopied] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [newLabel, setNewLabel] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const counts = useMemo(
    () => ({
      all: cards.length,
      live: cards.filter((c) => c.status === "live" && !c.revoked).length,
      draft: cards.filter((c) => c.status === "draft").length,
      archived: cards.filter((c) => c.status === "archived" || c.revoked).length,
    }),
    [cards]
  );
  const totalViews = cards.reduce((t, c) => t + c.viewCount, 0);
  const accepted = cards.filter((c) => c.accepted).length;

  const shown = cards.filter((c) => {
    if (filter === "live" && !(c.status === "live" && !c.revoked)) return false;
    if (filter === "draft" && c.status !== "draft") return false;
    if (filter === "archived" && !(c.status === "archived" || c.revoked)) return false;
    const needle = q.trim().toLowerCase();
    if (!needle) return true;
    return [c.label, c.clientLine, c.modelLine, c.orderReference].some((s) => s.toLowerCase().includes(needle));
  });

  const statusOf = (c: AtelierCard) =>
    c.revoked || c.status === "archived"
      ? { k: "archived", t: L("مؤرشفة", "Archived") }
      : c.status === "live"
        ? c.expired
          ? { k: "expired", t: L("انتهى الرابط", "Link expired") }
          : { k: "live", t: L("منشورة", "Live") }
        : { k: "draft", t: L("مسودة", "Draft") };

  const copy = async (c: AtelierCard) => {
    try {
      await navigator.clipboard.writeText(c.pageUrl);
      setCopied(c.id);
      window.setTimeout(() => setCopied(null), 1600);
    } catch {
      setErr(L("تعذّر نسخ الرابط.", "Could not copy the link."));
    }
  };

  const create = () => {
    setErr(null);
    start(async () => {
      const r = await createAtelierPageAction(newLabel);
      if (!r.ok || !r.id) {
        setErr(L("تعذّر إنشاء الصفحة.", "Could not create the page."));
        return;
      }
      router.push(`/admin/atelier/${r.id}`);
    });
  };

  const duplicate = (c: AtelierCard) => {
    setErr(null);
    start(async () => {
      const r = await cloneAtelierPresentationAction(c.id);
      if (!r.ok || !r.id) {
        setErr(L("تعذّر نسخ الصفحة.", "Could not duplicate the page."));
        return;
      }
      router.push(`/admin/atelier/${r.id}`);
    });
  };

  const filters: Array<{ id: Filter; t: string }> = [
    { id: "all", t: L("الكل", "All") },
    { id: "live", t: L("منشورة", "Live") },
    { id: "draft", t: L("مسودات", "Drafts") },
    { id: "archived", t: L("مؤرشفة", "Archived") },
  ];

  return (
    <div className="atl">
      <div className="atl-hero">
        <span className="atl-hero__glow" aria-hidden />
        <div className="atl-hero__copy">
          <p className="atl-hero__kicker">
            <Hammer width={14} height={14} strokeWidth={1.5} aria-hidden />
            {L("ورشة RARE OUD", "RARE OUD atelier")}
          </p>
          <h1>{L("صفحات الورشة", "Atelier pages")}</h1>
          <p>
            {L(
              "لكل عود يُصنع بطلب خاص صفحة خاصة بعميله: الطلب، المواصفات، رحلة الصنع، والاتفاق. أنشئ الصفحات وانشرها وتابع فتحها من هنا.",
              "Every commissioned oud gets a private page for its client: the request, specs, making journey and agreement. Create, publish and follow them from here."
            )}
          </p>
        </div>
        <dl className="atl-kpis">
          <div>
            <dt>{L("صفحات", "Pages")}</dt>
            <dd>{counts.all}</dd>
          </div>
          <div>
            <dt>{L("منشورة", "Live")}</dt>
            <dd>{counts.live}</dd>
          </div>
          <div>
            <dt>{L("مرات الفتح", "Opens")}</dt>
            <dd>{totalViews}</dd>
          </div>
          <div>
            <dt>{L("أكّدها العميل", "Client-confirmed")}</dt>
            <dd>{accepted}</dd>
          </div>
        </dl>
      </div>

      <div className="atl-bar">
        <div className="atl-filters" role="group" aria-label={L("تصفية الصفحات", "Filter pages")}>
          {filters.map((f) => (
            <button key={f.id} type="button" aria-pressed={filter === f.id} onClick={() => setFilter(f.id)}>
              {f.t}
              <span>{counts[f.id]}</span>
            </button>
          ))}
        </div>
        <label className="atl-search">
          <Search width={16} height={16} strokeWidth={1.5} aria-hidden />
          <span className="sr-only">{L("بحث", "Search")}</span>
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={L("ابحث بالاسم أو رقم الطلب…", "Search name or order…")}
          />
        </label>
        {canManage ? (
          <button type="button" className="rad-btn rad-pri" onClick={() => setCreating((v) => !v)} aria-expanded={creating}>
            <Plus width={16} height={16} strokeWidth={1.5} aria-hidden />
            {L("صفحة جديدة", "New page")}
          </button>
        ) : null}
      </div>

      {creating && canManage ? (
        <div className="atl-create">
          <label className="sps-field">
            <span>{L("اسم داخلي للصفحة (لا يراه العميل)", "Internal page name (the client never sees it)")}</span>
            <input
              value={newLabel}
              maxLength={80}
              autoFocus
              placeholder={L("مثال: عود السيد أحمد — جوز", "e.g. Mr Ahmad's walnut oud")}
              onChange={(e) => setNewLabel(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") create();
              }}
            />
          </label>
          <p className="rad-con__how">
            {L(
              "تبدأ الصفحة مسودة من قالب الورشة (النصوص والاتفاق والمواصفات)، برابط جديد خاص بها. الروابط الحالية لا تتغير.",
              "The page starts as a draft from the workshop template (copy, agreement, specs) with its own new link. Existing links never change."
            )}
          </p>
          <div className="sps-actions">
            <button type="button" className="rad-btn rad-pri" disabled={pending} onClick={create}>
              {pending ? L("جارٍ الإنشاء…", "Creating…") : L("أنشئ وافتح المحرر", "Create and open the editor")}
            </button>
            <button type="button" className="rad-btn rad-gh" onClick={() => setCreating(false)}>
              {L("إلغاء", "Cancel")}
            </button>
          </div>
        </div>
      ) : null}

      {err ? (
        <p className="sps-msg" data-tone="err" role="alert">
          {err}
        </p>
      ) : null}

      {shown.length ? (
        <ul className="atl-grid">
          {shown.map((c) => {
            const st = statusOf(c);
            const name = c.label || c.clientLine || c.orderReference || L("صفحة بلا اسم", "Untitled page");
            const pct = c.journeyTotal ? Math.round((c.journeyDone / c.journeyTotal) * 100) : 0;
            return (
              <li key={c.id} className="atl-card" data-look={c.themeKey}>
                <Link href={`/admin/atelier/${c.id}`} prefetch={false} className="atl-card__media" aria-label={L(`فتح محرر ${name}`, `Open the editor for ${name}`)}>
                  {c.heroImagePath ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={c.heroImagePath} alt="" loading="lazy" />
                  ) : (
                    <span className="atl-card__ph" aria-hidden>
                      <Hammer width={28} height={28} strokeWidth={1.25} />
                    </span>
                  )}
                  <span className="atl-card__status" data-s={st.k}>
                    {st.t}
                  </span>
                  {c.accepted ? (
                    <span className="atl-card__ok">
                      <ShieldCheck width={14} height={14} strokeWidth={1.5} aria-hidden />
                      {L("أكّد العميل", "Confirmed")}
                    </span>
                  ) : null}
                </Link>
                <div className="atl-card__body">
                  <h2>{name}</h2>
                  <p className="atl-card__sub">
                    {[c.clientLine && c.label ? c.clientLine : "", c.modelLine, c.orderReference].filter(Boolean).join(" · ") || "—"}
                  </p>
                  <div className="atl-card__progress" aria-label={L(`رحلة الصنع ${pct}٪`, `Making journey ${pct}%`)}>
                    <span style={{ transform: `scaleX(${pct / 100})` }} />
                  </div>
                  <p className="atl-card__meta">
                    <span>
                      <Eye width={13} height={13} strokeWidth={1.5} aria-hidden />
                      {c.viewCount} {L("فتح", "opens")}
                    </span>
                    <span>{L("عُدّلت", "Edited")} {relTime(c.updatedAt, ar)}</span>
                  </p>
                  {canManage && c.liveMissing && c.status === "draft" ? (
                    <p className="atl-card__warn">
                      {L(`${c.liveMissing} حقول ناقصة قبل النشر`, `${c.liveMissing} fields missing before publishing`)}
                    </p>
                  ) : null}
                </div>
                <div className="atl-card__tools">
                  {canManage ? (
                    <Link href={`/admin/atelier/${c.id}`} prefetch={false} className="rad-btn rad-pri rad-sm">
                      <PenLine width={14} height={14} strokeWidth={1.5} aria-hidden />
                      {L("تحرير", "Edit")}
                    </Link>
                  ) : null}
                  <a href={`${c.pageUrl}?preview=1`} target="_blank" rel="noopener noreferrer" className="sps-icon-btn" aria-label={L(`معاينة ${name}`, `Preview ${name}`)} title={L("معاينة", "Preview")}>
                    <ExternalLink width={16} height={16} strokeWidth={1.5} aria-hidden />
                  </a>
                  <button type="button" className="sps-icon-btn" onClick={() => copy(c)} aria-label={L(`نسخ رابط ${name}`, `Copy the link of ${name}`)} title={L("نسخ الرابط", "Copy link")}>
                    {copied === c.id ? <Check width={16} height={16} strokeWidth={1.5} aria-hidden /> : <Copy width={16} height={16} strokeWidth={1.5} aria-hidden />}
                  </button>
                  {canManage ? (
                    <button type="button" className="sps-icon-btn" disabled={pending} onClick={() => duplicate(c)} aria-label={L(`نسخ ${name} كصفحة جديدة`, `Duplicate ${name} as a new page`)} title={L("نسخ كصفحة جديدة", "Duplicate")}>
                      <CopyPlus width={16} height={16} strokeWidth={1.5} aria-hidden />
                    </button>
                  ) : null}
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="sps-empty">
          <Hammer width={22} height={22} strokeWidth={1.5} aria-hidden />
          {q || filter !== "all" ? L("لا صفحات تطابق البحث.", "No pages match.") : L("لا صفحات بعد.", "No pages yet.")}
        </div>
      )}
    </div>
  );
}
