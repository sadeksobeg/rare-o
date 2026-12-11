"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { saveAtelierPageMetaAction } from "@/app/atelier-actions";

const LOOKS = [
  { id: "night", ar: "ليل الورشة", en: "Workshop night", noteAr: "حبر دافئ وكريمي — الأصل.", noteEn: "Warm ink and cream — the original." },
  { id: "plum", ar: "بنفسجي ملكي", en: "Royal plum", noteAr: "بنفسجي عميق بلمعة ذهبية.", noteEn: "Deep plum with a gold sheen." },
  { id: "sand", ar: "ورق رملي", en: "Sand paper", noteAr: "كريمي فاتح بحبر داكن.", noteEn: "Light cream with dark ink." },
] as const;

/** Internal name + client-page look for one atelier page. */
export function AtelierPageMeta({
  id,
  locale,
  label: initialLabel,
  themeKey: initialTheme,
}: {
  id: string;
  locale: "ar" | "en";
  label: string;
  themeKey: string;
}) {
  const ar = locale === "ar";
  const L = (a: string, e: string) => (ar ? a : e);
  const router = useRouter();
  const [label, setLabel] = useState(initialLabel);
  const [theme, setTheme] = useState(initialTheme);
  const [msg, setMsg] = useState<{ tone: "ok" | "err"; text: string } | null>(null);
  const [pending, start] = useTransition();
  const dirty = label !== initialLabel || theme !== initialTheme;

  const save = () => {
    setMsg(null);
    start(async () => {
      const r = await saveAtelierPageMetaAction(id, { label, themeKey: theme });
      if (!r.ok) {
        setMsg({ tone: "err", text: L("تعذّر الحفظ.", "Could not save.") });
        return;
      }
      setMsg({ tone: "ok", text: L("حُفظ الاسم والمظهر. الرابط لم يتغير.", "Name and look saved. The link is unchanged.") });
      router.refresh();
    });
  };

  return (
    <section className="sps-panel" aria-labelledby="atl-meta-h">
      <div className="sps-panel__head">
        <h2 id="atl-meta-h">{L("الصفحة ومظهرها", "The page and its look")}</h2>
      </div>
      <label className="sps-field">
        <span>{L("اسم داخلي (لا يراه العميل)", "Internal name (the client never sees it)")}</span>
        <input value={label} maxLength={80} onChange={(e) => setLabel(e.target.value)} />
      </label>
      <div className="sps-field">
        <span id="atl-look-l">{L("مظهر صفحة العميل", "Client page look")}</span>
        <div className="sps-looks" role="group" aria-labelledby="atl-look-l">
          {LOOKS.map((t) => (
            <button key={t.id} type="button" className="sps-look" aria-pressed={theme === t.id} onClick={() => setTheme(t.id)}>
              <span className="atl-look" data-look={t.id} aria-hidden>
                <i />
                <i />
                <b />
              </span>
              <b>{ar ? t.ar : t.en}</b>
              <small>{ar ? t.noteAr : t.noteEn}</small>
            </button>
          ))}
        </div>
      </div>
      <div className="sps-actions">
        <button type="button" className="rad-btn rad-pri" disabled={pending || !dirty} onClick={save}>
          {pending ? L("جارٍ الحفظ…", "Saving…") : L("حفظ الاسم والمظهر", "Save name and look")}
        </button>
        {msg ? (
          <p className="sps-msg" data-tone={msg.tone} role="status">
            {msg.text}
          </p>
        ) : null}
      </div>
    </section>
  );
}
