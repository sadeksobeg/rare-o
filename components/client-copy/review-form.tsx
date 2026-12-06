"use client";

import { useMemo, useState } from "react";
import {
  COPY_SECTION_TITLES,
  type CopyRow,
  type CopySectionId,
} from "@/lib/client-copy/catalog";
import type { ClientCopySubmission } from "@/lib/client-copy/storage";
import { cn } from "@/lib/utils";

type Draft = Record<string, { ar: string; en: string; note: string }>;

function toDraft(saved: ClientCopySubmission | null): Draft {
  const d: Draft = {};
  for (const s of saved?.suggestions ?? []) {
    d[s.key] = {
      ar: s.ar ?? "",
      en: s.en ?? "",
      note: s.note ?? "",
    };
  }
  return d;
}

export function ClientCopyReviewForm({
  token,
  rows,
  initial,
}: {
  token: string;
  rows: CopyRow[];
  initial: ClientCopySubmission | null;
}) {
  const [contactName, setContactName] = useState(initial?.contactName ?? "");
  const [contactNote, setContactNote] = useState(initial?.contactNote ?? "");
  const [draft, setDraft] = useState<Draft>(() => toDraft(initial));
  const [query, setQuery] = useState("");
  const [openSection, setOpenSection] = useState<CopySectionId | null>("nav");
  const [status, setStatus] = useState<"idle" | "saving" | "ok" | "err">("idle");
  const [lastSavedAt, setLastSavedAt] = useState(initial?.updatedAt ?? "");

  const sections = useMemo(() => {
    const map = new Map<CopySectionId, CopyRow[]>();
    for (const row of rows) {
      const list = map.get(row.section) ?? [];
      list.push(row);
      map.set(row.section, list);
    }
    return [...map.entries()];
  }, [rows]);

  const filledCount = useMemo(() => {
    return Object.values(draft).filter(
      (v) => v.ar.trim() || v.en.trim() || v.note.trim()
    ).length;
  }, [draft]);

  const filteredSections = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return sections;
    return sections
      .map(([section, list]) => {
        const next = list.filter(
          (r) =>
            r.key.toLowerCase().includes(q) ||
            r.ar.toLowerCase().includes(q) ||
            r.en.toLowerCase().includes(q) ||
            (draft[r.key]?.ar || "").toLowerCase().includes(q) ||
            (draft[r.key]?.en || "").toLowerCase().includes(q)
        );
        return [section, next] as const;
      })
      .filter(([, list]) => list.length > 0);
  }, [sections, query, draft]);

  function patch(key: string, field: "ar" | "en" | "note", value: string) {
    setDraft((prev) => {
      const cur = prev[key] ?? { ar: "", en: "", note: "" };
      return { ...prev, [key]: { ...cur, [field]: value } };
    });
    setStatus("idle");
  }

  async function save() {
    setStatus("saving");
    const suggestions = Object.entries(draft)
      .map(([key, v]) => ({
        key,
        ar: v.ar.trim() || undefined,
        en: v.en.trim() || undefined,
        note: v.note.trim() || undefined,
      }))
      .filter((s) => s.ar || s.en || s.note);

    try {
      const res = await fetch(`/api/r/copy/${token}`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          contactName: contactName.trim(),
          contactNote: contactNote.trim(),
          suggestions,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        updatedAt?: string;
      };
      if (!res.ok || !data.ok) throw new Error("save");
      setLastSavedAt(data.updatedAt ?? new Date().toISOString());
      setStatus("ok");
    } catch {
      setStatus("err");
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-8 md:py-12">
      <header className="space-y-3 border-b border-[var(--ro-border-control)] pb-6">
        <p className="text-xs font-semibold tracking-wide text-ro-muted uppercase">
          RARE OUD · مراجعة مؤقتة
        </p>
        <h1 className="ro-type-h1 text-3xl md:text-4xl">مراجعة عبارات الموقع</h1>
        <p className="max-w-2xl text-sm leading-relaxed text-ro-muted">
          هذا الرابط خاص بكم. راجعوا النص الحالي بالعربية والإنجليزية، واكتبوا
          البديل فقط حيث تريدون تعديلاً. اتركوا الحقل فارغاً إن كان النص مقبولاً.
          يمكن الحفظ أكثر من مرة.
        </p>
        <p className="text-sm text-ro-ink">
          تم ملء{" "}
          <bdi dir="ltr" className="font-semibold">
            {filledCount}
          </bdi>{" "}
          من{" "}
          <bdi dir="ltr" className="font-semibold">
            {rows.length}
          </bdi>{" "}
          عبارة
          {lastSavedAt ? (
            <>
              {" "}
              · آخر حفظ:{" "}
              <bdi dir="ltr" className="text-ro-muted">
                {new Date(lastSavedAt).toLocaleString("ar")}
              </bdi>
            </>
          ) : null}
        </p>
      </header>

      <section className="grid gap-3 rounded-[var(--ro-r-md)] border border-[var(--ro-border-control)] bg-ro-paper p-4 md:grid-cols-2">
        <label className="block space-y-1.5 text-sm">
          <span className="font-medium text-ro-ink">اسمكم / الجهة</span>
          <input
            value={contactName}
            onChange={(e) => setContactName(e.target.value)}
            className="h-11 w-full rounded-[var(--ro-r-md)] border border-[var(--ro-border-control)] bg-ro-canvas px-3"
            placeholder="اختياري"
            maxLength={120}
          />
        </label>
        <label className="block space-y-1.5 text-sm md:col-span-2">
          <span className="font-medium text-ro-ink">ملاحظات عامة</span>
          <textarea
            value={contactNote}
            onChange={(e) => setContactNote(e.target.value)}
            rows={3}
            className="w-full rounded-[var(--ro-r-md)] border border-[var(--ro-border-control)] bg-ro-canvas px-3 py-2"
            placeholder="أي توجيه عام حول نبرة الكتابة أو الأولويات…"
            maxLength={2000}
          />
        </label>
      </section>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="h-11 flex-1 rounded-[var(--ro-r-md)] border border-[var(--ro-border-control)] bg-ro-paper px-3 text-sm"
          placeholder="بحث في المفتاح أو النص…"
        />
        <button
          type="button"
          onClick={() => void save()}
          disabled={status === "saving"}
          className="inline-flex h-11 items-center justify-center rounded-[var(--ro-r-md)] bg-ro-purple px-5 text-sm font-semibold text-ro-ivory disabled:opacity-60"
        >
          {status === "saving" ? "جاري الحفظ…" : "حفظ الاقتراحات"}
        </button>
      </div>
      {status === "ok" ? (
        <p className="text-sm text-[var(--ro-ok, #1f7a4d)]" role="status">
          تم الحفظ على الخادم. يمكنكم المتابعة لاحقاً من نفس الرابط.
        </p>
      ) : null}
      {status === "err" ? (
        <p className="text-sm text-[var(--ro-danger-700)]" role="alert">
          تعذّر الحفظ. حاولوا مرة أخرى بعد قليل.
        </p>
      ) : null}

      <div className="space-y-4">
        {filteredSections.map(([section, list]) => {
          const title = COPY_SECTION_TITLES[section];
          const open = openSection === section || Boolean(query.trim());
          return (
            <section
              key={section}
              className="overflow-hidden rounded-[var(--ro-r-md)] border border-[var(--ro-border-control)] bg-ro-paper"
            >
              <button
                type="button"
                className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-start"
                onClick={() =>
                  setOpenSection((cur) => (cur === section ? null : section))
                }
                aria-expanded={open}
              >
                <span className="font-semibold text-ro-ink">
                  {title.ar}
                  <span className="ms-2 text-xs font-normal text-ro-muted">
                    ({list.length})
                  </span>
                </span>
                <span className="text-ro-muted" aria-hidden>
                  {open ? "−" : "+"}
                </span>
              </button>
              {open ? (
                <div className="space-y-4 border-t border-[var(--ro-border-control)] p-4">
                  {list.map((row) => {
                    const d = draft[row.key] ?? { ar: "", en: "", note: "" };
                    const touched = Boolean(
                      d.ar.trim() || d.en.trim() || d.note.trim()
                    );
                    return (
                      <article
                        key={row.key}
                        className={cn(
                          "space-y-3 rounded-[var(--ro-r-sm)] border border-[var(--ro-border-control)] p-3",
                          touched && "border-[color-mix(in_srgb,var(--ro-plum-500)_45%,var(--ro-border-control))]"
                        )}
                      >
                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                          <code className="text-[11px] text-ro-muted" dir="ltr">
                            {row.key}
                          </code>
                          {touched ? (
                            <span className="text-[11px] font-medium text-ro-purple">
                              فيه اقتراح
                            </span>
                          ) : null}
                        </div>
                        <div className="grid gap-3 md:grid-cols-2">
                          <div className="space-y-1.5">
                            <p className="text-xs font-medium text-ro-muted">
                              الحالي · عربي
                            </p>
                            <p className="whitespace-pre-wrap text-sm text-ro-ink">
                              {row.ar}
                            </p>
                            <label className="block space-y-1 text-xs">
                              <span className="font-medium text-ro-ink">
                                اقتراحكم بالعربية
                              </span>
                              <textarea
                                value={d.ar}
                                onChange={(e) =>
                                  patch(row.key, "ar", e.target.value)
                                }
                                rows={2}
                                className="w-full rounded-[var(--ro-r-sm)] border border-[var(--ro-border-control)] bg-ro-canvas px-2.5 py-2 text-sm"
                                placeholder="اتركوه فارغاً إن كان مقبولاً"
                              />
                            </label>
                          </div>
                          <div className="space-y-1.5">
                            <p className="text-xs font-medium text-ro-muted">
                              الحالي · English
                            </p>
                            <p
                              className="whitespace-pre-wrap text-sm text-ro-ink"
                              dir="ltr"
                            >
                              {row.en}
                            </p>
                            <label className="block space-y-1 text-xs">
                              <span className="font-medium text-ro-ink">
                                Your English suggestion
                              </span>
                              <textarea
                                value={d.en}
                                onChange={(e) =>
                                  patch(row.key, "en", e.target.value)
                                }
                                rows={2}
                                dir="ltr"
                                className="w-full rounded-[var(--ro-r-sm)] border border-[var(--ro-border-control)] bg-ro-canvas px-2.5 py-2 text-sm"
                                placeholder="Leave blank if OK"
                              />
                            </label>
                          </div>
                        </div>
                        <label className="block space-y-1 text-xs">
                          <span className="font-medium text-ro-ink">
                            ملاحظة على هذا السطر
                          </span>
                          <input
                            value={d.note}
                            onChange={(e) =>
                              patch(row.key, "note", e.target.value)
                            }
                            className="h-10 w-full rounded-[var(--ro-r-sm)] border border-[var(--ro-border-control)] bg-ro-canvas px-2.5 text-sm"
                            placeholder="اختياري"
                            maxLength={1000}
                          />
                        </label>
                      </article>
                    );
                  })}
                </div>
              ) : null}
            </section>
          );
        })}
      </div>

      <div className="sticky bottom-3 z-20 flex justify-end">
        <button
          type="button"
          onClick={() => void save()}
          disabled={status === "saving"}
          className="inline-flex h-12 items-center justify-center rounded-[var(--ro-r-full)] bg-ro-purple px-6 text-sm font-semibold text-ro-ivory shadow-[var(--ro-e2)] disabled:opacity-60"
        >
          {status === "saving" ? "جاري الحفظ…" : "حفظ الاقتراحات"}
        </button>
      </div>
    </div>
  );
}
