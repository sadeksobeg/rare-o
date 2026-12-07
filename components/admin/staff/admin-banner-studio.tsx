"use client";

import { useMemo, useState, useTransition } from "react";
import { saveAdminAnnouncementBannerAction } from "@/app/staff-actions";
import { AdminAnnouncementBannerBar } from "@/components/admin/staff/admin-announcement-banner";
import type { AdminBannerCms } from "@/lib/staff/plan-cms";
import {
  BANNER_COPY_PRESETS,
  BANNER_TEMPLATES,
  templateById,
  type BannerTemplateId,
} from "@/lib/staff/banner-templates";

type SuggestResult = { ok: true; text: string } | { ok: false; error: string };

async function suggest(text: string, dir: "ar-en" | "en-ar"): Promise<SuggestResult> {
  const res = await fetch("/api/admin/suggest-en", {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ text, dir }),
    cache: "no-store",
  });
  if (!res.ok) return { ok: false, error: "UPSTREAM" };
  return (await res.json()) as SuggestResult;
}

function toDatetimeLocal(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function fromDatetimeLocal(v: string): string | null {
  if (!v.trim()) return null;
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

function SuggestPair({
  arLabel,
  enLabel,
  arValue,
  enValue,
  onAr,
  onEn,
  rows = 2,
  ar,
}: {
  arLabel: string;
  enLabel: string;
  arValue: string;
  enValue: string;
  onAr: (v: string) => void;
  onEn: (v: string) => void;
  rows?: number;
  ar: boolean;
}) {
  const [busy, setBusy] = useState<"ar-en" | "en-ar" | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const run = async (dir: "ar-en" | "en-ar") => {
    setErr(null);
    setBusy(dir);
    const source = dir === "ar-en" ? arValue : enValue;
    const res = await suggest(source, dir);
    setBusy(null);
    if (!res.ok) {
      setErr(ar ? "تعذّر الاقتراح — راجع يدوياً." : "Suggestion failed — edit manually.");
      return;
    }
    if (dir === "ar-en") onEn(res.text);
    else onAr(res.text);
  };

  return (
    <div className="sp-banner-pair">
      <label>
        <span>{arLabel}</span>
        {rows > 1 ? (
          <textarea rows={rows} value={arValue} onChange={(e) => onAr(e.target.value)} />
        ) : (
          <input value={arValue} onChange={(e) => onAr(e.target.value)} />
        )}
      </label>
      <label>
        <span>{enLabel}</span>
        {rows > 1 ? (
          <textarea rows={rows} value={enValue} onChange={(e) => onEn(e.target.value)} />
        ) : (
          <input value={enValue} onChange={(e) => onEn(e.target.value)} />
        )}
      </label>
      <div className="sp-banner-pair__actions">
        <button
          type="button"
          className="rad-btn rad-gh rad-sm"
          disabled={busy !== null || !arValue.trim()}
          onClick={() => void run("ar-en")}
        >
          {busy === "ar-en"
            ? ar
              ? "جارٍ…"
              : "…"
            : ar
              ? "اقترح الإنجليزية"
              : "Suggest English"}
        </button>
        <button
          type="button"
          className="rad-btn rad-gh rad-sm"
          disabled={busy !== null || !enValue.trim()}
          onClick={() => void run("en-ar")}
        >
          {busy === "en-ar"
            ? ar
              ? "جارٍ…"
              : "…"
            : ar
              ? "اقترح العربية"
              : "Suggest Arabic"}
        </button>
      </div>
      {err ? (
        <p className="sp-banner-pair__err" role="status">
          {err}
        </p>
      ) : (
        <p className="sp-banner-pair__hint">
          {ar
            ? "اقتراح ترجمة — راجع النص قبل النشر."
            : "Draft translation — review before publishing."}
        </p>
      )}
    </div>
  );
}

export function AdminBannerStudio({
  initial,
  locale,
}: {
  initial: AdminBannerCms;
  locale: "ar" | "en";
}) {
  const ar = locale === "ar";
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<string | null>(null);
  const [draft, setDraft] = useState(initial);

  const previewLocale = locale;

  const applyTemplate = (id: BannerTemplateId) => {
    const t = templateById(id);
    setDraft((d) => ({
      ...d,
      template: id,
      tone: t.tone,
      mode: t.defaultMode,
    }));
  };

  const applyPreset = (id: string) => {
    const p = BANNER_COPY_PRESETS.find((x) => x.id === id);
    if (!p) return;
    const t = templateById(p.template);
    setDraft((d) => ({
      ...d,
      titleAr: p.titleAr,
      titleEn: p.titleEn,
      textAr: p.textAr,
      textEn: p.textEn,
      ctaAr: p.ctaAr,
      ctaEn: p.ctaEn,
      href: p.href,
      template: p.template,
      tone: t.tone,
      mode: t.defaultMode,
      enabled: true,
    }));
  };

  const onSave = () => {
    setMsg(null);
    const fd = new FormData();
    fd.set("enabled", draft.enabled ? "1" : "0");
    fd.set("textAr", draft.textAr);
    fd.set("textEn", draft.textEn);
    fd.set("titleAr", draft.titleAr);
    fd.set("titleEn", draft.titleEn);
    fd.set("ctaAr", draft.ctaAr);
    fd.set("ctaEn", draft.ctaEn);
    fd.set("href", draft.href);
    fd.set("template", draft.template);
    fd.set("mode", draft.mode);
    fd.set("tone", draft.tone);
    fd.set("speed", draft.speed);
    fd.set("startsAt", draft.startsAt ?? "");
    fd.set("endsAt", draft.endsAt ?? "");
    start(async () => {
      const r = await saveAdminAnnouncementBannerAction(null, fd);
      setMsg(
        r.ok
          ? ar
            ? "حُفظ البانر ونُشر على لوحة الإدارة."
            : "Banner saved and published across admin."
          : ar
            ? "تعذّر الحفظ."
            : "Save failed."
      );
    });
  };

  const startsLocal = useMemo(() => toDatetimeLocal(draft.startsAt), [draft.startsAt]);
  const endsLocal = useMemo(() => toDatetimeLocal(draft.endsAt), [draft.endsAt]);

  return (
    <div className="sp-banner-studio">
      <div className="sp-banner-studio__preview-wrap">
        <p className="sp-banner-studio__label">
          {ar ? "معاينة حية (كما في أعلى الإدارة)" : "Live preview (as on admin top)"}
        </p>
        <AdminAnnouncementBannerBar banner={draft} locale={previewLocale} forceShow />
      </div>

      <label className="sp-cms__check">
        <input
          type="checkbox"
          checked={draft.enabled}
          onChange={(e) => setDraft({ ...draft, enabled: e.target.checked })}
        />
        <span>{ar ? "تفعيل البانر أعلى كل صفحات الإدارة" : "Enable banner across all admin pages"}</span>
      </label>

      <div>
        <p className="sp-banner-studio__label">{ar ? "القوالب البصرية" : "Visual templates"}</p>
        <div className="sp-banner-templates">
          {BANNER_TEMPLATES.map((t) => (
            <button
              key={t.id}
              type="button"
              className="sp-banner-tpl"
              data-template={t.id}
              data-active={draft.template === t.id ? "1" : "0"}
              onClick={() => applyTemplate(t.id)}
            >
              <span className="sp-banner-tpl__swatch" />
              <b>{ar ? t.labelAr : t.labelEn}</b>
            </button>
          ))}
        </div>
      </div>

      <div>
        <p className="sp-banner-studio__label">{ar ? "نصوص جاهزة سريعة" : "Quick copy presets"}</p>
        <div className="sp-banner-presets">
          {BANNER_COPY_PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              className="rad-btn rad-gh rad-sm"
              onClick={() => applyPreset(p.id)}
            >
              {ar ? p.labelAr : p.labelEn}
            </button>
          ))}
        </div>
      </div>

      <SuggestPair
        ar={ar}
        arLabel={ar ? "العنوان (عربي)" : "Title (AR)"}
        enLabel={ar ? "العنوان (إنجليزي)" : "Title (EN)"}
        arValue={draft.titleAr}
        enValue={draft.titleEn}
        onAr={(titleAr) => setDraft({ ...draft, titleAr })}
        onEn={(titleEn) => setDraft({ ...draft, titleEn })}
        rows={1}
      />
      <SuggestPair
        ar={ar}
        arLabel={ar ? "النص (عربي)" : "Body (AR)"}
        enLabel={ar ? "النص (إنجليزي)" : "Body (EN)"}
        arValue={draft.textAr}
        enValue={draft.textEn}
        onAr={(textAr) => setDraft({ ...draft, textAr })}
        onEn={(textEn) => setDraft({ ...draft, textEn })}
        rows={3}
      />
      <SuggestPair
        ar={ar}
        arLabel={ar ? "نص الزر (عربي)" : "CTA (AR)"}
        enLabel={ar ? "نص الزر (إنجليزي)" : "CTA (EN)"}
        arValue={draft.ctaAr}
        enValue={draft.ctaEn}
        onAr={(ctaAr) => setDraft({ ...draft, ctaAr })}
        onEn={(ctaEn) => setDraft({ ...draft, ctaEn })}
        rows={1}
      />

      <div className="sp-cms__grid">
        <label>
          <span>{ar ? "رابط الزر / الشريط" : "Link (CTA / bar)"}</span>
          <input
            dir="ltr"
            value={draft.href}
            placeholder="/admin/channel"
            onChange={(e) => setDraft({ ...draft, href: e.target.value })}
          />
        </label>
        <label>
          <span>{ar ? "العرض" : "Mode"}</span>
          <select
            value={draft.mode}
            onChange={(e) =>
              setDraft({
                ...draft,
                mode: e.target.value === "static" ? "static" : "marquee",
              })
            }
          >
            <option value="marquee">{ar ? "ماركي متحرك" : "Scrolling marquee"}</option>
            <option value="static">{ar ? "شريط ثابت" : "Static bar"}</option>
          </select>
        </label>
        <label>
          <span>{ar ? "السرعة" : "Speed"}</span>
          <select
            value={draft.speed}
            onChange={(e) => {
              const v = e.target.value;
              setDraft({
                ...draft,
                speed: v === "slow" || v === "fast" ? v : "normal",
              });
            }}
          >
            <option value="slow">{ar ? "بطيء" : "Slow"}</option>
            <option value="normal">{ar ? "عادي" : "Normal"}</option>
            <option value="fast">{ar ? "سريع" : "Fast"}</option>
          </select>
        </label>
        <label>
          <span>{ar ? "يبدأ" : "Starts"}</span>
          <input
            type="datetime-local"
            value={startsLocal}
            onChange={(e) =>
              setDraft({ ...draft, startsAt: fromDatetimeLocal(e.target.value) })
            }
          />
        </label>
        <label>
          <span>{ar ? "ينتهي" : "Ends"}</span>
          <input
            type="datetime-local"
            value={endsLocal}
            onChange={(e) =>
              setDraft({ ...draft, endsAt: fromDatetimeLocal(e.target.value) })
            }
          />
        </label>
      </div>

      <div className="sp-cms__actions">
        <button type="button" className="rad-btn rad-pri" disabled={pending} onClick={onSave}>
          {pending
            ? ar
              ? "جارٍ الحفظ…"
              : "Saving…"
            : ar
              ? "حفظ ونشر البانر"
              : "Save & publish banner"}
        </button>
        {msg ? <p role="status">{msg}</p> : null}
      </div>
    </div>
  );
}
