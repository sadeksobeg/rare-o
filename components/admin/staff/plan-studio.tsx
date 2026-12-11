"use client";

import { useMemo, useState, useTransition, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowDown,
  ArrowUp,
  CopyPlus,
  Eye,
  EyeOff,
  LayoutTemplate,
  Megaphone,
  PanelsTopLeft,
  Plus,
  Type,
} from "lucide-react";
import {
  duplicatePlanBannerAction,
  reorderPlanBannersAction,
  savePlanBannerAction,
  savePlanLayoutAction,
  setPlanBannerEnabledAction,
} from "@/app/support-plan-actions";
import { PlanBannerCard } from "@/components/admin/staff/plan-banner-card";
import {
  bannerVisibility,
  PLAN_BANNER_PRESETS,
  PLAN_BANNER_TEMPLATES,
  PLAN_SECTIONS,
  PLAN_THEMES,
  type BannerVisibility,
  type PlanBanner,
  type PlanSectionSlot,
  type PlanThemeId,
} from "@/lib/staff/plan-layout";

type Tab = "banners" | "layout" | "copy" | "admin";

type Draft = Omit<PlanBanner, "id" | "sortOrder" | "updatedAt"> & { id: string | null };

const EMPTY: Draft = {
  id: null,
  enabled: true,
  template: "aurora",
  eyebrowAr: "",
  eyebrowEn: "",
  titleAr: "",
  titleEn: "",
  bodyAr: "",
  bodyEn: "",
  ctaAr: "",
  ctaEn: "",
  href: "",
  startsAt: null,
  endsAt: null,
};

/** ISO → value for <input type="datetime-local"> (local time). */
function toLocalInput(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}

function fromLocalInput(v: string): string | null {
  if (!v) return null;
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

export function PlanStudio({
  locale,
  banners: initialBanners,
  theme: initialTheme,
  sections: initialSections,
  copyEditor,
  adminBannerEditor,
}: {
  locale: "ar" | "en";
  banners: PlanBanner[];
  theme: PlanThemeId;
  sections: PlanSectionSlot[];
  copyEditor: ReactNode;
  adminBannerEditor: ReactNode;
}) {
  const ar = locale === "ar";
  const L = (a: string, e: string) => (ar ? a : e);
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("banners");
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ tone: "ok" | "err"; text: string } | null>(null);

  const [banners, setBanners] = useState(initialBanners);
  const [draft, setDraft] = useState<Draft>(() =>
    initialBanners[0] ? { ...initialBanners[0] } : { ...EMPTY }
  );
  const [theme, setTheme] = useState<PlanThemeId>(initialTheme);
  const [sections, setSections] = useState(initialSections);

  const errText = (e: string) =>
    e === "empty"
      ? L("اكتب عنواناً أو نصاً للافتة.", "Give the banner a title or some text.")
      : e === "range"
        ? L("تاريخ الانتهاء يجب أن يكون بعد البداية.", "The end must come after the start.")
        : e === "forbidden"
          ? L("هذه الأداة لموظف الدعم فقط.", "Support only.")
          : L("تعذّر الحفظ. راجع الحقول.", "Could not save. Check the fields.");

  const stateLabel: Record<BannerVisibility, string> = {
    live: L("ظاهرة الآن", "Showing now"),
    hidden: L("مخفية", "Hidden"),
    scheduled: L("مجدولة", "Scheduled"),
    ended: L("انتهت", "Ended"),
    empty: L("فارغة", "Empty"),
  };

  const liveCount = useMemo(() => banners.filter((b) => bannerVisibility(b) === "live").length, [banners]);

  const run = (fn: () => Promise<{ ok: boolean; error?: string; id?: string }>, okText: string, after?: (id?: string) => void) => {
    setMsg(null);
    start(async () => {
      const r = await fn();
      if (!r.ok) {
        setMsg({ tone: "err", text: errText(r.error ?? "") });
        return;
      }
      setMsg({ tone: "ok", text: okText });
      after?.(r.id);
      router.refresh();
    });
  };

  const saveBanner = () => {
    const fd = new FormData();
    if (draft.id) fd.set("id", draft.id);
    fd.set("enabled", draft.enabled ? "1" : "0");
    for (const k of ["template", "eyebrowAr", "eyebrowEn", "titleAr", "titleEn", "bodyAr", "bodyEn", "ctaAr", "ctaEn", "href"] as const) {
      fd.set(k, draft[k]);
    }
    fd.set("startsAt", draft.startsAt ?? "");
    fd.set("endsAt", draft.endsAt ?? "");
    const isNew = !draft.id;
    run(() => savePlanBannerAction(fd), isNew ? L("أُضيفت اللافتة.", "Banner added.") : L("حُفظت اللافتة.", "Banner saved."), (id) => {
      const now = new Date().toISOString();
      if (isNew && id) {
        const row: PlanBanner = { ...draft, id, sortOrder: banners.length, updatedAt: now };
        setBanners((b) => [...b, row]);
        setDraft({ ...draft, id });
      } else {
        setBanners((b) => b.map((x) => (x.id === draft.id ? { ...x, ...draft, id: x.id, updatedAt: now } : x)));
      }
    });
  };

  const move = (i: number, dir: -1 | 1) => {
    const j = i + dir;
    if (j < 0 || j >= banners.length) return;
    const next = [...banners];
    [next[i], next[j]] = [next[j]!, next[i]!];
    setBanners(next);
    run(() => reorderPlanBannersAction(next.map((b) => b.id)), L("حُفظ الترتيب.", "Order saved."));
  };

  const toggle = (b: PlanBanner) => {
    const enabled = !b.enabled;
    setBanners((all) => all.map((x) => (x.id === b.id ? { ...x, enabled } : x)));
    if (draft.id === b.id) setDraft({ ...draft, enabled });
    run(() => setPlanBannerEnabledAction(b.id, enabled), enabled ? L("اللافتة ظاهرة.", "Banner shown.") : L("أُخفيت اللافتة.", "Banner hidden."));
  };

  const duplicate = (b: PlanBanner) =>
    run(() => duplicatePlanBannerAction(b.id), L("نُسخت كلافتة مخفية في آخر القائمة.", "Copied as a hidden banner at the end."), (id) => {
      if (!id) return;
      const row: PlanBanner = { ...b, id, enabled: false, sortOrder: banners.length, startsAt: null, endsAt: null };
      setBanners((all) => [...all, row]);
      setDraft({ ...row });
    });

  const moveSection = (i: number, dir: -1 | 1) => {
    const j = i + dir;
    if (j < 0 || j >= sections.length) return;
    const next = [...sections];
    [next[i], next[j]] = [next[j]!, next[i]!];
    setSections(next);
  };

  const saveLayout = () =>
    run(() => savePlanLayoutAction({ theme, sections }), L("حُفظ القالب وترتيب الأقسام.", "Look and section order saved."));

  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setDraft((d) => ({ ...d, [k]: v }));

  const tabs: Array<{ id: Tab; label: string; Icon: typeof Megaphone; count?: number }> = [
    { id: "banners", label: L("لافتات الصفحة", "Page banners"), Icon: Megaphone, count: liveCount },
    { id: "layout", label: L("القالب والأقسام", "Look & sections"), Icon: PanelsTopLeft },
    { id: "copy", label: L("النصوص والميزات", "Copy & features"), Icon: Type },
    { id: "admin", label: L("بانر أعلى الإدارة", "Admin-wide banner"), Icon: LayoutTemplate },
  ];

  return (
    <div className="sps">
      <div className="sps-tabs" role="tablist" aria-label={L("أقسام الاستوديو", "Studio sections")}>
        {tabs.map(({ id, label, Icon, count }) => (
          <button
            key={id}
            type="button"
            role="tab"
            id={`sps-tab-${id}`}
            aria-selected={tab === id}
            aria-controls={`sps-panel-${id}`}
            onClick={() => {
              setTab(id);
              setMsg(null);
            }}
          >
            <Icon width={16} height={16} strokeWidth={1.5} aria-hidden />
            {label}
            {count !== undefined ? <span className="sps-count">{count}</span> : null}
          </button>
        ))}
      </div>

      {msg ? (
        <p className="sps-msg" data-tone={msg.tone} role="status" aria-live="polite">
          {msg.text}
        </p>
      ) : null}

      {tab === "banners" ? (
        <div className="sps-split" role="tabpanel" id="sps-panel-banners" aria-labelledby="sps-tab-banners">
          <section className="sps-panel" aria-labelledby="sps-list-h">
            <div className="sps-panel__head">
              <h2 id="sps-list-h">{L("اللافتات بالترتيب", "Banners, in order")}</h2>
              <button type="button" className="rad-btn rad-pri rad-sm" onClick={() => { setDraft({ ...EMPTY }); setMsg(null); }}>
                <Plus width={16} height={16} strokeWidth={1.5} aria-hidden />
                {L("لافتة جديدة", "New banner")}
              </button>
            </div>
            <p className="rad-con__how">
              {L(
                "تظهر اللافتات الظاهرة أعلى صفحة الخطة بهذا الترتيب (حتى ثلاث في الصف). الأسهم ترتّب، والعين تُظهر أو تُخفي دون حذف.",
                "Showing banners appear at the top of the plan page in this order (up to three per row). Arrows reorder; the eye shows or hides without deleting."
              )}
            </p>
            {banners.length ? (
              <ol className="sps-list">
                {banners.map((b, i) => {
                  const v = bannerVisibility(b);
                  const title = (ar ? b.titleAr || b.titleEn : b.titleEn || b.titleAr) || L("بلا عنوان", "Untitled");
                  return (
                    <li key={b.id} className="sps-row" aria-current={draft.id === b.id ? "true" : undefined}>
                      <span className="sps-row__swatch" data-tpl={b.template} aria-hidden />
                      <button type="button" className="sps-row__main" onClick={() => { setDraft({ ...b }); setMsg(null); }}>
                        <b>{title}</b>
                        <small>
                          <span className="sps-state" data-v={v}>{stateLabel[v]}</span>
                          {" · "}
                          {PLAN_BANNER_TEMPLATES.find((t) => t.id === b.template)?.[ar ? "ar" : "en"]}
                        </small>
                      </button>
                      <span className="sps-row__tools">
                        <button type="button" className="sps-icon-btn" disabled={pending || i === 0} onClick={() => move(i, -1)} aria-label={L(`رفع «${title}»`, `Move “${title}” up`)}>
                          <ArrowUp width={16} height={16} strokeWidth={1.5} aria-hidden />
                        </button>
                        <button type="button" className="sps-icon-btn" disabled={pending || i === banners.length - 1} onClick={() => move(i, 1)} aria-label={L(`إنزال «${title}»`, `Move “${title}” down`)}>
                          <ArrowDown width={16} height={16} strokeWidth={1.5} aria-hidden />
                        </button>
                        <button type="button" className="sps-icon-btn" disabled={pending} onClick={() => toggle(b)} aria-label={b.enabled ? L(`إخفاء «${title}»`, `Hide “${title}”`) : L(`إظهار «${title}»`, `Show “${title}”`)} aria-pressed={b.enabled}>
                          {b.enabled ? <Eye width={16} height={16} strokeWidth={1.5} aria-hidden /> : <EyeOff width={16} height={16} strokeWidth={1.5} aria-hidden />}
                        </button>
                        <button type="button" className="sps-icon-btn" disabled={pending} onClick={() => duplicate(b)} aria-label={L(`نسخ «${title}»`, `Duplicate “${title}”`)}>
                          <CopyPlus width={16} height={16} strokeWidth={1.5} aria-hidden />
                        </button>
                      </span>
                    </li>
                  );
                })}
              </ol>
            ) : (
              <div className="sps-empty">
                <Megaphone width={22} height={22} strokeWidth={1.5} aria-hidden />
                {L("لا لافتات بعد. أنشئ واحدة وابدأ من نص جاهز.", "No banners yet. Create one and start from ready copy.")}
              </div>
            )}
          </section>

          <section className="sps-panel sps-sticky" aria-labelledby="sps-edit-h">
            <div className="sps-panel__head">
              <h2 id="sps-edit-h">{draft.id ? L("تعديل اللافتة", "Edit banner") : L("لافتة جديدة", "New banner")}</h2>
              <label className="sps-switch">
                <input type="checkbox" checked={draft.enabled} onChange={(e) => set("enabled", e.target.checked)} />
                {L("ظاهرة", "Showing")}
              </label>
            </div>

            <div className="sps-preview">
              <p className="sps-preview__label">{L("معاينة حية", "LIVE PREVIEW")}</p>
              <PlanBannerCard banner={draft} locale={locale} preview />
            </div>

            {!draft.id ? (
              <div className="sps-field">
                <span>{L("ابدأ من نص جاهز", "Start from ready copy")}</span>
                <div className="sps-presets">
                  {PLAN_BANNER_PRESETS.map((p) => (
                    <button
                      key={p.key}
                      type="button"
                      className="sps-chip"
                      onClick={() => {
                        setDraft((d) => ({
                          ...d,
                          template: p.template,
                          eyebrowAr: p.eyebrowAr,
                          eyebrowEn: p.eyebrowEn,
                          titleAr: p.titleAr,
                          titleEn: p.titleEn,
                          bodyAr: p.bodyAr,
                          bodyEn: p.bodyEn,
                          ctaAr: p.ctaAr,
                          ctaEn: p.ctaEn,
                          href: p.href,
                        }));
                      }}
                    >
                      {ar ? p.labelAr : p.labelEn}
                    </button>
                  ))}
                </div>
              </div>
            ) : null}

            <div className="sps-field">
              <span id="sps-tpl-l">{L("القالب", "Template")}</span>
              <div className="sps-tpls" role="group" aria-labelledby="sps-tpl-l">
                {PLAN_BANNER_TEMPLATES.map((t) => (
                  <button key={t.id} type="button" className="sps-tpl" aria-pressed={draft.template === t.id} onClick={() => set("template", t.id)}>
                    <span className="sps-row__swatch" data-tpl={t.id} aria-hidden />
                    {ar ? t.ar : t.en}
                  </button>
                ))}
              </div>
            </div>

            <div className="sps-form">
              <div className="sps-grid2">
                <label className="sps-field">
                  <span>{L("سطر علوي (عربي)", "Eyebrow (AR)")}</span>
                  <input dir="rtl" value={draft.eyebrowAr} maxLength={60} onChange={(e) => set("eyebrowAr", e.target.value)} />
                </label>
                <label className="sps-field">
                  <span>{L("سطر علوي (إنجليزي)", "Eyebrow (EN)")}</span>
                  <input dir="ltr" value={draft.eyebrowEn} maxLength={60} onChange={(e) => set("eyebrowEn", e.target.value)} />
                </label>
                <label className="sps-field">
                  <span>{L("العنوان (عربي)", "Title (AR)")}</span>
                  <input dir="rtl" value={draft.titleAr} maxLength={120} onChange={(e) => set("titleAr", e.target.value)} />
                </label>
                <label className="sps-field">
                  <span>{L("العنوان (إنجليزي)", "Title (EN)")}</span>
                  <input dir="ltr" value={draft.titleEn} maxLength={120} onChange={(e) => set("titleEn", e.target.value)} />
                </label>
                <label className="sps-field">
                  <span>{L("النص (عربي)", "Text (AR)")}</span>
                  <textarea dir="rtl" rows={3} value={draft.bodyAr} maxLength={400} onChange={(e) => set("bodyAr", e.target.value)} />
                </label>
                <label className="sps-field">
                  <span>{L("النص (إنجليزي)", "Text (EN)")}</span>
                  <textarea dir="ltr" rows={3} value={draft.bodyEn} maxLength={400} onChange={(e) => set("bodyEn", e.target.value)} />
                </label>
                <label className="sps-field">
                  <span>{L("زر (عربي)", "Button (AR)")}</span>
                  <input dir="rtl" value={draft.ctaAr} maxLength={40} onChange={(e) => set("ctaAr", e.target.value)} />
                </label>
                <label className="sps-field">
                  <span>{L("زر (إنجليزي)", "Button (EN)")}</span>
                  <input dir="ltr" value={draft.ctaEn} maxLength={40} onChange={(e) => set("ctaEn", e.target.value)} />
                </label>
              </div>
              <label className="sps-field">
                <span>{L("رابط الزر (داخل الإدارة، يبدأ بـ /)", "Button link (inside admin, starts with /)")}</span>
                <input dir="ltr" value={draft.href} maxLength={300} placeholder="/admin/channel" onChange={(e) => set("href", e.target.value)} />
              </label>
              <div className="sps-grid2">
                <label className="sps-field">
                  <span>{L("تظهر من (اختياري)", "Show from (optional)")}</span>
                  <input type="datetime-local" value={toLocalInput(draft.startsAt)} onChange={(e) => set("startsAt", fromLocalInput(e.target.value))} />
                </label>
                <label className="sps-field">
                  <span>{L("حتى (اختياري)", "Until (optional)")}</span>
                  <input type="datetime-local" value={toLocalInput(draft.endsAt)} onChange={(e) => set("endsAt", fromLocalInput(e.target.value))} />
                </label>
              </div>
              <div className="sps-actions">
                <button type="button" className="rad-btn rad-pri" disabled={pending} onClick={saveBanner}>
                  {pending ? L("جارٍ الحفظ…", "Saving…") : draft.id ? L("حفظ اللافتة", "Save banner") : L("إضافة اللافتة", "Add banner")}
                </button>
                <a className="rad-btn rad-gh" href="/admin/support-plan" target="_blank" rel="noopener noreferrer">
                  {L("فتح الصفحة كما يراها المالك", "Open the page as the owner sees it")}
                </a>
              </div>
            </div>
          </section>
        </div>
      ) : null}

      {tab === "layout" ? (
        <div className="sps-split" role="tabpanel" id="sps-panel-layout" aria-labelledby="sps-tab-layout">
          <section className="sps-panel" aria-labelledby="sps-look-h">
            <h2 id="sps-look-h">{L("قالب الصفحة", "Page look")}</h2>
            <div className="sps-looks" role="group" aria-labelledby="sps-look-h">
              {PLAN_THEMES.map((t) => (
                <button key={t.id} type="button" className="sps-look" aria-pressed={theme === t.id} onClick={() => setTheme(t.id)}>
                  <span className="sps-look__thumb" data-look={t.id} aria-hidden>
                    <i />
                    <i />
                    <i />
                  </span>
                  <b>{ar ? t.ar : t.en}</b>
                  <small>{ar ? t.noteAr : t.noteEn}</small>
                </button>
              ))}
            </div>
          </section>
          <section className="sps-panel" aria-labelledby="sps-sec-h">
            <h2 id="sps-sec-h">{L("الأقسام وترتيبها", "Sections and order")}</h2>
            <p className="rad-con__how">
              {L(
                "المسرح العلوي (الحالة والبطاقة) ثابت دائماً. رتّب ما تحته أو أخفِ أي قسم. أدوات إدارة الخطة تبقى لك وحدك أسفل الصفحة.",
                "The top stage (state and card) always stays. Reorder or hide what sits beneath it. Plan controls stay yours alone at the bottom."
              )}
            </p>
            <ol className="sps-sections">
              {sections.map((s, i) => {
                const meta = PLAN_SECTIONS.find((x) => x.id === s.id)!;
                const name = ar ? meta.ar : meta.en;
                return (
                  <li key={s.id} data-hidden={s.visible ? undefined : ""}>
                    <span className="sps-sections__n" aria-hidden>{i + 1}</span>
                    <span className="sps-sections__name">{name}</span>
                    <span className="sps-row__tools">
                      <button type="button" className="sps-icon-btn" disabled={i === 0} onClick={() => moveSection(i, -1)} aria-label={L(`رفع ${name}`, `Move ${name} up`)}>
                        <ArrowUp width={16} height={16} strokeWidth={1.5} aria-hidden />
                      </button>
                      <button type="button" className="sps-icon-btn" disabled={i === sections.length - 1} onClick={() => moveSection(i, 1)} aria-label={L(`إنزال ${name}`, `Move ${name} down`)}>
                        <ArrowDown width={16} height={16} strokeWidth={1.5} aria-hidden />
                      </button>
                    </span>
                    <label className="sps-switch">
                      <input
                        type="checkbox"
                        checked={s.visible}
                        aria-label={L(`إظهار ${name}`, `Show ${name}`)}
                        onChange={(e) => setSections((all) => all.map((x) => (x.id === s.id ? { ...x, visible: e.target.checked } : x)))}
                      />
                    </label>
                  </li>
                );
              })}
            </ol>
            <div className="sps-actions">
              <button type="button" className="rad-btn rad-pri" disabled={pending} onClick={saveLayout}>
                {pending ? L("جارٍ الحفظ…", "Saving…") : L("حفظ القالب والأقسام", "Save look and sections")}
              </button>
              <a className="rad-btn rad-gh" href="/admin/support-plan" target="_blank" rel="noopener noreferrer">
                {L("معاينة الصفحة", "Preview the page")}
              </a>
            </div>
          </section>
        </div>
      ) : null}

      {tab === "copy" ? (
        <section className="sps-panel" role="tabpanel" id="sps-panel-copy" aria-labelledby="sps-tab-copy">
          {copyEditor}
        </section>
      ) : null}

      {tab === "admin" ? (
        <section className="sps-panel" role="tabpanel" id="sps-panel-admin" aria-labelledby="sps-tab-admin">
          {adminBannerEditor}
        </section>
      ) : null}
    </div>
  );
}
