"use client";

import { useState, useTransition } from "react";
import { saveSupportPlanContentAction } from "@/app/staff-actions";
import type { PlanFeatureCopy, SupportPlanCms } from "@/lib/staff/plan-cms";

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
            <span className="sp-cms__move">
              <button
                type="button"
                className="rad-btn rad-gh rad-sm"
                disabled={i === 0}
                aria-label={ar ? `رفع الميزة ${i + 1}` : `Move feature ${i + 1} up`}
                onClick={() => {
                  const next = [...value];
                  [next[i - 1], next[i]] = [next[i]!, next[i - 1]!];
                  onChange(next);
                }}
              >
                ↑
              </button>
              <button
                type="button"
                className="rad-btn rad-gh rad-sm"
                disabled={i === value.length - 1}
                aria-label={ar ? `إنزال الميزة ${i + 1}` : `Move feature ${i + 1} down`}
                onClick={() => {
                  const next = [...value];
                  [next[i + 1], next[i]] = [next[i]!, next[i + 1]!];
                  onChange(next);
                }}
              >
                ↓
              </button>
            </span>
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

export { AdminBannerStudio as AdminBannerEditor } from "@/components/admin/staff/admin-banner-studio";
