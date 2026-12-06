"use client";

import { useMemo, useState, useTransition } from "react";
import {
  saveAdminAnnouncementBannerAction,
  saveSupportPlanContentAction,
} from "@/app/staff-actions";
import type { AdminBannerCms, PlanFeatureCopy, SupportPlanCms } from "@/lib/staff/plan-cms";

function FeatureRows({
  value,
  onChange,
  ar,
}: {
  value: PlanFeatureCopy[];
  onChange: (v: PlanFeatureCopy[]) => void;
  ar: boolean;
}) {
  return (
    <div className="sp-cms__feats">
      {value.map((f, i) => (
        <div key={i} className="sp-cms__feat">
          <div className="sp-cms__feat-head">
            <b>
              {ar ? "ميزة" : "Feature"} {i + 1}
            </b>
            <button
              type="button"
              className="rad-btn rad-gh rad-sm"
              onClick={() => onChange(value.filter((_, j) => j !== i))}
            >
              {ar ? "حذف" : "Remove"}
            </button>
          </div>
          <label>
            <span>{ar ? "العنوان (عربي)" : "Title (AR)"}</span>
            <input
              value={f.arTitle}
              onChange={(e) => {
                const next = [...value];
                next[i] = { ...f, arTitle: e.target.value };
                onChange(next);
              }}
            />
          </label>
          <label>
            <span>{ar ? "العنوان (إنجليزي)" : "Title (EN)"}</span>
            <input
              value={f.enTitle}
              onChange={(e) => {
                const next = [...value];
                next[i] = { ...f, enTitle: e.target.value };
                onChange(next);
              }}
            />
          </label>
          <label>
            <span>{ar ? "الوصف (عربي)" : "Body (AR)"}</span>
            <textarea
              rows={2}
              value={f.arBody}
              onChange={(e) => {
                const next = [...value];
                next[i] = { ...f, arBody: e.target.value };
                onChange(next);
              }}
            />
          </label>
          <label>
            <span>{ar ? "الوصف (إنجليزي)" : "Body (EN)"}</span>
            <textarea
              rows={2}
              value={f.enBody}
              onChange={(e) => {
                const next = [...value];
                next[i] = { ...f, enBody: e.target.value };
                onChange(next);
              }}
            />
          </label>
        </div>
      ))}
      <button
        type="button"
        className="rad-btn rad-gh"
        onClick={() =>
          onChange([...value, { arTitle: "", enTitle: "", arBody: "", enBody: "" }])
        }
      >
        {ar ? "إضافة ميزة" : "Add feature"}
      </button>
    </div>
  );
}

export function SupportPlanContentEditor({
  initial,
  locale,
}: {
  initial: SupportPlanCms;
  locale: "ar" | "en";
}) {
  const ar = locale === "ar";
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<string | null>(null);
  const [draft, setDraft] = useState(initial);

  const onSave = () => {
    setMsg(null);
    const fd = new FormData();
    fd.set("pageTitleAr", draft.pageTitleAr);
    fd.set("pageTitleEn", draft.pageTitleEn);
    fd.set("pageLeadAr", draft.pageLeadAr);
    fd.set("pageLeadEn", draft.pageLeadEn);
    fd.set("heroNoteAr", draft.heroNoteAr);
    fd.set("heroNoteEn", draft.heroNoteEn);
    fd.set("coversTitleAr", draft.coversTitleAr);
    fd.set("coversTitleEn", draft.coversTitleEn);
    fd.set("featuresJson", JSON.stringify(draft.features));
    fd.set("showMembershipCard", draft.showMembershipCard ? "1" : "0");
    fd.set("showMonthStats", draft.showMonthStats ? "1" : "0");
    start(async () => {
      const r = await saveSupportPlanContentAction(null, fd);
      setMsg(r.ok ? (ar ? "حُفظ المحتوى." : "Content saved.") : ar ? "تعذّر الحفظ." : "Save failed.");
    });
  };

  return (
    <div className="sp-cms">
      <div className="sp-cms__grid">
        <label>
          <span>{ar ? "عنوان الصفحة (عربي)" : "Page title (AR)"}</span>
          <input
            value={draft.pageTitleAr}
            onChange={(e) => setDraft({ ...draft, pageTitleAr: e.target.value })}
          />
        </label>
        <label>
          <span>{ar ? "عنوان الصفحة (إنجليزي)" : "Page title (EN)"}</span>
          <input
            value={draft.pageTitleEn}
            onChange={(e) => setDraft({ ...draft, pageTitleEn: e.target.value })}
          />
        </label>
        <label className="sp-cms__full">
          <span>{ar ? "المقدمة (عربي)" : "Lead (AR)"}</span>
          <textarea
            rows={2}
            value={draft.pageLeadAr}
            onChange={(e) => setDraft({ ...draft, pageLeadAr: e.target.value })}
          />
        </label>
        <label className="sp-cms__full">
          <span>{ar ? "المقدمة (إنجليزي)" : "Lead (EN)"}</span>
          <textarea
            rows={2}
            value={draft.pageLeadEn}
            onChange={(e) => setDraft({ ...draft, pageLeadEn: e.target.value })}
          />
        </label>
        <label className="sp-cms__full">
          <span>{ar ? "ملاحظة تحت البطاقة (عربي)" : "Hero note (AR)"}</span>
          <textarea
            rows={2}
            value={draft.heroNoteAr}
            onChange={(e) => setDraft({ ...draft, heroNoteAr: e.target.value })}
          />
        </label>
        <label className="sp-cms__full">
          <span>{ar ? "ملاحظة تحت البطاقة (إنجليزي)" : "Hero note (EN)"}</span>
          <textarea
            rows={2}
            value={draft.heroNoteEn}
            onChange={(e) => setDraft({ ...draft, heroNoteEn: e.target.value })}
          />
        </label>
        <label>
          <span>{ar ? "عنوان قسم الميزات (عربي)" : "Covers title (AR)"}</span>
          <input
            value={draft.coversTitleAr}
            onChange={(e) => setDraft({ ...draft, coversTitleAr: e.target.value })}
          />
        </label>
        <label>
          <span>{ar ? "عنوان قسم الميزات (إنجليزي)" : "Covers title (EN)"}</span>
          <input
            value={draft.coversTitleEn}
            onChange={(e) => setDraft({ ...draft, coversTitleEn: e.target.value })}
          />
        </label>
        <label className="sp-cms__check">
          <input
            type="checkbox"
            checked={draft.showMembershipCard}
            onChange={(e) => setDraft({ ...draft, showMembershipCard: e.target.checked })}
          />
          <span>{ar ? "إظهار بطاقة العضوية" : "Show membership card"}</span>
        </label>
        <label className="sp-cms__check">
          <input
            type="checkbox"
            checked={draft.showMonthStats}
            onChange={(e) => setDraft({ ...draft, showMonthStats: e.target.checked })}
          />
          <span>{ar ? "إظهار أرقام هذا الشهر" : "Show this-month stats"}</span>
        </label>
      </div>
      <h3 className="sp-cms__sub">{ar ? "الميزات" : "Features"}</h3>
      <FeatureRows
        value={draft.features}
        onChange={(features) => setDraft({ ...draft, features })}
        ar={ar}
      />
      <div className="sp-cms__actions">
        <button type="button" className="rad-btn rad-pri" disabled={pending} onClick={onSave}>
          {pending ? (ar ? "جارٍ الحفظ…" : "Saving…") : ar ? "حفظ المحتوى" : "Save content"}
        </button>
        {msg ? <p role="status">{msg}</p> : null}
      </div>
    </div>
  );
}

export function AdminBannerEditor({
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
  const preview = useMemo(
    () => (ar ? draft.textAr.trim() || draft.textEn.trim() : draft.textEn.trim() || draft.textAr.trim()),
    [ar, draft.textAr, draft.textEn]
  );

  const onSave = () => {
    setMsg(null);
    const fd = new FormData();
    fd.set("enabled", draft.enabled ? "1" : "0");
    fd.set("textAr", draft.textAr);
    fd.set("textEn", draft.textEn);
    fd.set("href", draft.href);
    fd.set("tone", draft.tone);
    fd.set("speed", draft.speed);
    start(async () => {
      const r = await saveAdminAnnouncementBannerAction(null, fd);
      setMsg(r.ok ? (ar ? "حُفظ البانر." : "Banner saved.") : ar ? "تعذّر الحفظ." : "Save failed.");
    });
  };

  return (
    <div className="sp-cms">
      <label className="sp-cms__check">
        <input
          type="checkbox"
          checked={draft.enabled}
          onChange={(e) => setDraft({ ...draft, enabled: e.target.checked })}
        />
        <span>{ar ? "تفعيل البانر أعلى لوحة الإدارة" : "Enable banner across admin"}</span>
      </label>
      <div className="sp-cms__grid">
        <label className="sp-cms__full">
          <span>{ar ? "نص عربي" : "Arabic text"}</span>
          <textarea
            rows={2}
            value={draft.textAr}
            onChange={(e) => setDraft({ ...draft, textAr: e.target.value })}
          />
        </label>
        <label className="sp-cms__full">
          <span>{ar ? "نص إنجليزي" : "English text"}</span>
          <textarea
            rows={2}
            value={draft.textEn}
            onChange={(e) => setDraft({ ...draft, textEn: e.target.value })}
          />
        </label>
        <label>
          <span>{ar ? "رابط اختياري" : "Optional link"}</span>
          <input
            dir="ltr"
            value={draft.href}
            placeholder="/admin/channel"
            onChange={(e) => setDraft({ ...draft, href: e.target.value })}
          />
        </label>
        <label>
          <span>{ar ? "النبرة" : "Tone"}</span>
          <select
            value={draft.tone}
            onChange={(e) =>
              setDraft({ ...draft, tone: e.target.value as AdminBannerCms["tone"] })
            }
          >
            <option value="info">{ar ? "معلومة" : "Info"}</option>
            <option value="success">{ar ? "نجاح" : "Success"}</option>
            <option value="warn">{ar ? "تنبيه" : "Warn"}</option>
          </select>
        </label>
        <label>
          <span>{ar ? "السرعة" : "Speed"}</span>
          <select
            value={draft.speed}
            onChange={(e) =>
              setDraft({ ...draft, speed: e.target.value as AdminBannerCms["speed"] })
            }
          >
            <option value="slow">{ar ? "بطيء" : "Slow"}</option>
            <option value="normal">{ar ? "عادي" : "Normal"}</option>
            <option value="fast">{ar ? "سريع" : "Fast"}</option>
          </select>
        </label>
      </div>
      {preview ? (
        <p className="sp-cms__preview" data-tone={draft.tone}>
          {preview}
        </p>
      ) : null}
      <div className="sp-cms__actions">
        <button type="button" className="rad-btn rad-pri" disabled={pending} onClick={onSave}>
          {pending ? (ar ? "جارٍ الحفظ…" : "Saving…") : ar ? "حفظ البانر" : "Save banner"}
        </button>
        {msg ? <p role="status">{msg}</p> : null}
      </div>
    </div>
  );
}
