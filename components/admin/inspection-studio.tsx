"use client";

import { useMemo, useState } from "react";
import { ClipboardCheck, Plus, Trash2, X } from "lucide-react";
import { adminSaveInspectionAction } from "@/app/brokerage-actions";
import { PhotoUploader } from "@/components/brokerage/photo-uploader";
import { Modal } from "@/components/ui-kit/modal";
import {
  GRADE_META,
  INSPECTION_RESULT_META,
  INSPECTION_SECTIONS,
  INSPECTION_TEMPLATE,
  checklistScore,
  gradeFromScore,
  notePresets,
  parseChecklist,
  type InspectionResult,
  type InspectionRow,
} from "@/lib/brokerage/inspection";
import { cn } from "@/lib/utils";

const VERDICTS = [
  "يوصى بالشراء",
  "يوصى بالشراء مع الملاحظات أعلاه",
  "الشراء مشروط بمعالجة العيوب",
  "لا يوصى بالشراء",
  "القرار للتاجر بعد الاطلاع على التقرير",
];

type Initial = { grade: string; notesAr: string; verdictAr: string; checklist: string } | null;

type DraftRow = {
  key: string;
  label: string;
  result: InspectionResult | null;
  note: string;
};

const HINTS = Object.fromEntries(INSPECTION_TEMPLATE.map((t) => [t.key, t.hint]));

function draftFrom(initial: Initial): DraftRow[] {
  const parsed = parseChecklist(initial?.checklist);
  if (!parsed) {
    return INSPECTION_TEMPLATE.map((t) => ({ key: t.key, label: t.label, result: null, note: "" }));
  }
  const known = new Set(INSPECTION_TEMPLATE.map((t) => t.key));
  const fromTemplate = INSPECTION_TEMPLATE.map((t) => {
    const found = parsed.find((r) => r.key === t.key);
    return found
      ? { key: found.key, label: found.label, result: found.result, note: found.note }
      : { key: t.key, label: t.label, result: null, note: "" };
  });
  const custom = parsed
    .filter((r) => !known.has(r.key))
    .map((r) => ({ key: r.key, label: r.label, result: r.result, note: r.note }));
  return [...fromTemplate, ...custom];
}

/**
 * Inspector workspace. Opens as a full dialog: pick a result for each item, then choose a ready
 * note or write one. Nothing is bought until the trader confirms the saved report.
 */
export function InspectionStudio({
  requestId,
  initial,
  saved,
  onSaved,
}: {
  requestId: string;
  initial: Initial;
  saved: boolean;
  onSaved: (res: { ok: boolean; error?: string }) => void;
}) {
  const [open, setOpen] = useState(false);
  const [rows, setRows] = useState<DraftRow[]>(() => draftFrom(initial));
  const [grade, setGrade] = useState(initial?.grade ?? "B");
  const [gradeTouched, setGradeTouched] = useState(Boolean(initial?.grade));
  const [verdict, setVerdict] = useState(initial?.verdictAr ?? "");
  const [notes, setNotes] = useState(initial?.notesAr ?? "");
  const [newLabel, setNewLabel] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resetKey, setResetKey] = useState(0);

  const answered = rows.filter((r) => r.result);
  const score = useMemo(
    () => checklistScore(answered as InspectionRow[]),
    [answered],
  );
  const shownGrade = answered.length === 0 ? null : gradeTouched ? grade : gradeFromScore(score);
  const g = shownGrade ? GRADE_META[shownGrade] : undefined;

  function setRow(i: number, patch: Partial<DraftRow>) {
    setRows((prev) => prev.map((r, k) => (k === i ? { ...r, ...patch } : r)));
  }

  function pickResult(i: number, result: InspectionResult) {
    setRow(i, { result });
    if (!gradeTouched) setGrade(gradeFromScore(checklistScore(rows.map((r, k) => (k === i ? { ...r, result } : r)).filter((r) => r.result) as InspectionRow[])));
  }

  function applyPreset(i: number, phrase: string) {
    setRows((prev) =>
      prev.map((r, k) => {
        if (k !== i) return r;
        if (!r.note.trim()) return { ...r, note: phrase };
        if (r.note.includes(phrase)) return r;
        return { ...r, note: `${r.note}، ${phrase}` };
      }),
    );
  }

  function addRow() {
    const label = newLabel.trim();
    if (!label) return;
    setRows((prev) => [...prev, { key: `c${Date.now()}`, label, result: null, note: "" }]);
    setNewLabel("");
  }

  async function save(form: HTMLFormElement) {
    setError(null);
    const missing = rows.find((r) => !r.result);
    if (missing) return setError(`اختر نتيجة بند «${missing.label}» قبل الحفظ.`);
    if (!verdict.trim()) return setError("اختر الحكم النهائي أو اكتبه. هذا ما يقرأه التاجر.");
    setPending(true);
    const payload: InspectionRow[] = rows.map((r) => ({
      key: r.key,
      label: r.label,
      result: r.result as InspectionResult,
      note: r.note.trim(),
    }));
    const fd = new FormData(form);
    fd.set("requestId", requestId);
    fd.set("grade", shownGrade ?? grade);
    fd.set("verdictAr", verdict.trim());
    fd.set("notesAr", notes.trim());
    fd.set("checklist", JSON.stringify(payload));
    const res = await adminSaveInspectionAction(null, fd);
    setPending(false);
    if (res.ok) {
      setOpen(false);
      setResetKey((k) => k + 1);
    } else {
      setError(res.error || "تعذّر الحفظ");
    }
    onSaved(res);
  }

  const placed = new Set<string>();
  const sections = INSPECTION_SECTIONS.map((sec) => {
    const indexes = sec.keys
      .map((key) => rows.findIndex((r) => r.key === key))
      .filter((i) => i >= 0);
    indexes.forEach((i) => placed.add(rows[i]!.key));
    return { ...sec, indexes };
  }).filter((sec) => sec.indexes.length);
  const extras = rows.map((_, i) => i).filter((i) => !placed.has(rows[i]!.key));

  function rowCard(i: number) {
    const r = rows[i]!;
    const custom = !INSPECTION_TEMPLATE.some((t) => t.key === r.key);
    const meta = r.result ? INSPECTION_RESULT_META[r.result] : null;
    return (
      <section key={r.key} className="rounded-2xl border border-[color:var(--rad-bd)] bg-[color:var(--rad-surface)] p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="text-[15px] font-bold text-[color:var(--rad-tx)]">{r.label}</h3>
            {HINTS[r.key] ? <p className="mt-0.5 text-xs text-[color:var(--rad-tx3)]">{HINTS[r.key]}</p> : null}
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <span
              className="rounded-full px-2.5 py-1 text-xs font-bold"
              style={
                meta
                  ? { background: meta.bg, color: meta.color }
                  : { background: "rgba(138,128,144,.16)", color: "var(--rad-tx3)" }
              }
            >
              {meta ? meta.label : "بانتظار الاختيار"}
            </span>
            {custom ? (
              <button type="button" aria-label={`حذف ${r.label}`} className="rad-btn rad-gh rad-sm" onClick={() => setRows((p) => p.filter((_, k) => k !== i))}>
                <Trash2 className="size-4" aria-hidden />
              </button>
            ) : null}
          </div>
        </div>

        <div role="group" aria-label={`نتيجة ${r.label}`} className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-5">
          {(Object.keys(INSPECTION_RESULT_META) as InspectionResult[]).map((k) => {
            const opt = INSPECTION_RESULT_META[k];
            const on = r.result === k;
            return (
              <button
                key={k}
                type="button"
                aria-pressed={on}
                onClick={() => pickResult(i, k)}
                className={cn(
                  "min-h-11 rounded-xl px-2 py-2.5 text-sm font-bold transition-[transform,opacity] duration-150",
                  on ? "scale-[1.02]" : "opacity-55 hover:opacity-100",
                )}
                style={{ background: opt.bg, color: opt.color, outline: on ? `2px solid ${opt.color}` : "1px solid transparent" }}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        {r.result ? (
          <div className="mt-3 space-y-2 border-t border-[color:var(--rad-bd)] pt-3">
            <p className="text-xs font-semibold text-[color:var(--rad-tx2)]">ثم الملاحظة: اختر عبارة أو اكتب بنفسك</p>
            <div className="flex flex-wrap gap-1.5">
              {notePresets(r.key, r.result).map((phrase) => {
                const on = r.note.includes(phrase);
                return (
                  <button
                    key={phrase}
                    type="button"
                    aria-pressed={on}
                    onClick={() => applyPreset(i, phrase)}
                    className={cn(
                      "rounded-full border px-2.5 py-1 text-xs transition-[background,border-color] duration-150",
                      on ? "border-[var(--rad-ac,#8a52c4)] font-bold" : "border-[color:var(--rad-bd2)] hover:bg-[color:var(--rad-surface3)]",
                    )}
                  >
                    {phrase}
                  </button>
                );
              })}
            </div>
            <textarea
              value={r.note}
              onChange={(e) => setRow(i, { note: e.target.value })}
              maxLength={240}
              rows={2}
              placeholder="اكتب ملاحظتك على هذا البند"
              className="w-full rounded-xl border border-[color:var(--rad-bd2)] bg-[color:var(--rad-bg,transparent)] px-3 py-2.5 text-sm"
            />
          </div>
        ) : (
          <p className="mt-3 text-xs text-[color:var(--rad-tx3)]">اختر النتيجة أولاً، ثم تظهر عبارات الملاحظة وحقل الكتابة.</p>
        )}
      </section>
    );
  }

  return (
    <>
      <div className="space-y-3">
        <p className="text-sm">
          {saved ? (
            <>
              تقرير المعاينة محفوظ — الدرجة <b>{initial?.grade ?? shownGrade}</b>. الشراء يُفتح فقط إذا تجاوز السكور 60.
            </>
          ) : (
            <>
              <b>المعاينة لا تُكتب في هذا الشريط.</b> افتح الاستوديو، قيّم كل بند، ثم اكتب الحكم. يظهر للتاجر تقريراً واضحاً وعليه تأكيد القبول.
            </>
          )}
        </p>
        <button type="button" className="rad-btn rad-pri rad-sm inline-flex items-center gap-2" onClick={() => setOpen(true)}>
          <ClipboardCheck className="size-4" aria-hidden />
          {saved ? "فتح التقرير وتعديله" : "فتح استوديو المعاينة"}
        </button>
      </div>

      <Modal
        open={open}
        onClose={() => !pending && setOpen(false)}
        title={
          <span className="flex items-center gap-2">
            <ClipboardCheck className="size-5" aria-hidden /> استوديو المعاينة
          </span>
        }
        className="!w-[min(1120px,96vw)] !max-w-none max-h-[92vh] overflow-y-auto"
      >
        <form
          className="grid gap-6 lg:grid-cols-[minmax(0,1.65fr)_minmax(280px,0.9fr)]"
          onSubmit={(e) => {
            e.preventDefault();
            void save(e.currentTarget);
          }}
        >
          <div className="space-y-5">
            <div className="rounded-2xl border border-[color:var(--rad-bd)] p-4">
              <div className="flex items-center justify-between gap-3 text-sm">
                <p>
                  قيّمت <b>{answered.length}</b> من <b>{rows.length}</b>
                </p>
                <p className="text-[color:var(--rad-tx3)]">اختيار النتيجة، ثم الملاحظة</p>
              </div>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-black/10">
                <div
                  className="h-full w-full origin-left rtl:origin-right"
                  style={{
                    transform: `scaleX(${rows.length ? answered.length / rows.length : 0})`,
                    background: "var(--rad-ac, #8a52c4)",
                  }}
                />
              </div>
            </div>

            {sections.map((sec) => (
              <div key={sec.id} className="space-y-3">
                <h3 className="text-sm font-extrabold tracking-normal text-[color:var(--rad-tx2)]">{sec.title}</h3>
                {sec.indexes.map((i) => rowCard(i))}
              </div>
            ))}

            {extras.length > 0 ? (
              <div className="space-y-3">
                <h3 className="text-sm font-extrabold text-[color:var(--rad-tx2)]">بنود خاصة بهذه القطعة</h3>
                {extras.map((i) => rowCard(i))}
              </div>
            ) : null}

            <div className="flex gap-2">
              <input
                value={newLabel}
                onChange={(e) => setNewLabel(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addRow();
                  }
                }}
                placeholder="بند إضافي، مثل: رائحة العود أو حالة الأوتار"
                maxLength={60}
                className="min-w-0 flex-1 rounded-xl border border-dashed border-[color:var(--rad-bd2)] bg-transparent px-3 py-2.5 text-sm"
              />
              <button type="button" className="rad-btn rad-gh rad-sm inline-flex items-center gap-1.5" onClick={addRow}>
                <Plus className="size-4" aria-hidden /> إضافة
              </button>
            </div>
          </div>

          <aside className="space-y-4 lg:sticky lg:top-0 lg:self-start">
            <div
              className="rounded-2xl border border-[color:var(--rad-bd)] p-4"
              style={{ background: `linear-gradient(135deg, color-mix(in srgb, ${g?.color ?? "#8a52c4"} 16%, transparent), transparent 70%)` }}
            >
              <p className="text-xs font-semibold opacity-70">الدرجة {gradeTouched ? "التي اخترتها" : "المقترحة من البنود"}</p>
              <div className="mt-1 flex items-end gap-3">
                <b className="text-5xl font-extrabold leading-none" style={{ color: g?.color }}>
                  {shownGrade ?? "—"}
                </b>
                <span className="pb-1 text-sm opacity-80">{score != null ? `${score}% من البنود المقيّمة` : "لم يُقيَّم بند بعد"}</span>
              </div>
            </div>

            <div>
              <p className="mb-1.5 text-sm font-semibold">تثبيت الدرجة</p>
              <div className="grid grid-cols-2 gap-2">
                {Object.entries(GRADE_META).map(([k, meta]) => (
                  <button
                    key={k}
                    type="button"
                    aria-pressed={shownGrade === k}
                    onClick={() => {
                      setGradeTouched(true);
                      setGrade(k);
                    }}
                    className={cn("min-h-11 rounded-xl px-3 py-2.5 text-sm font-extrabold transition-opacity duration-150", shownGrade !== k && "opacity-50 hover:opacity-80")}
                    style={{ background: `color-mix(in srgb, ${meta.color} 16%, transparent)`, color: meta.color, outline: shownGrade === k ? `2px solid ${meta.color}` : "none" }}
                  >
                    {k} · {meta.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="mb-1.5 text-sm font-semibold">الحكم النهائي الذي يراه التاجر</p>
              <div className="mb-2 flex flex-wrap gap-1.5">
                {VERDICTS.map((v) => (
                  <button
                    key={v}
                    type="button"
                    aria-pressed={verdict === v}
                    onClick={() => setVerdict(v)}
                    className={cn("rounded-full border px-2.5 py-1 text-start text-xs transition-[border-color] duration-150", verdict === v ? "border-[var(--rad-ac,#8a52c4)] font-bold" : "border-[color:var(--rad-bd2)]")}
                  >
                    {v}
                  </button>
                ))}
              </div>
              <textarea
                value={verdict}
                onChange={(e) => setVerdict(e.target.value)}
                maxLength={240}
                rows={2}
                placeholder="أو اكتب الحكم بعبارة خاصة بهذه القطعة"
                className="w-full rounded-xl border border-[color:var(--rad-bd2)] bg-[color:var(--rad-bg,transparent)] px-3 py-2.5 text-sm"
              />
            </div>

            <label className="block space-y-1.5 text-sm font-semibold">
              <span>ملاحظات عامة للتاجر</span>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={3}
                placeholder="ما يجب أن يعرفه التاجر قبل أن يوافق"
                className="w-full rounded-xl border border-[color:var(--rad-bd2)] bg-[color:var(--rad-bg,transparent)] px-3 py-2.5 text-sm font-medium"
              />
            </label>

            <div>
              <p className="mb-1.5 text-sm font-semibold">صور المعاينة</p>
              <PhotoUploader resetKey={resetKey} />
            </div>

            <p className="text-xs leading-relaxed text-[color:var(--rad-tx3)]">بعد الحفظ يصل التقرير للتاجر، ولا يُفتح الشراء إلا بعد أن يؤكد قبوله من المنصة أو واتساب.</p>

            {error ? (
              <p role="alert" className="text-sm font-semibold text-[color:var(--ro-danger-700)]">
                {error}
              </p>
            ) : null}
            <div className="flex gap-2">
              <button type="submit" className="rad-btn rad-pri flex-1" disabled={pending}>
                {pending ? "جارٍ الحفظ…" : "حفظ التقرير وطلب موافقة التاجر"}
              </button>
              <button type="button" className="rad-btn rad-gh inline-flex items-center" onClick={() => setOpen(false)} aria-label="إغلاق" disabled={pending}>
                <X className="size-4" aria-hidden />
              </button>
            </div>
          </aside>
        </form>
      </Modal>
    </>
  );
}
