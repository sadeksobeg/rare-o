"use client";

import { useMemo, useRef, useState } from "react";
import { Download, Printer } from "lucide-react";
import { CouponCard, CouponPoster, POSTER_SIZE, artFromCampaign, type PosterFormat } from "@/components/coupons/coupon-art";
import { downloadPng, downloadSvg } from "@/components/coupons/export";
import { COUPON_TEMPLATES, COUPON_THEMES, LABELS, type CouponTemplate, type CouponTheme } from "@/lib/coupons/constants";
import { cn } from "@/lib/utils";

type Campaign = {
  name: string;
  type: string;
  value: number;
  maxDiscount: number | null;
  currency: string;
  endsAt: string | null;
  template: string;
  theme: string;
  headlineAr: string;
  headlineEn: string;
  sublineAr: string;
  sublineEn: string;
};

const FORMATS: Array<{ id: PosterFormat; label: string }> = [
  { id: "square", label: "منشور 1080×1080" },
  { id: "story", label: "ستوري 1080×1920" },
  { id: "banner", label: "بانر الموقع 1600×730" },
];

const SHEETS = {
  a4: { label: "A4 · أربع بطاقات", page: "210mm 297mm", cell: { w: "105mm", h: "148.5mm" }, cols: 2, perPage: 4 },
  a6: { label: "A6 · بطاقة لكل صفحة", page: "105mm 148mm", cell: { w: "105mm", h: "148mm" }, cols: 1, perPage: 1 },
  card: { label: "بطاقة 90×50 مم", page: "90mm 50mm", cell: { w: "90mm", h: "50mm" }, cols: 1, perPage: 1 },
} as const;

export function CouponStudio({ campaign, codes, origin, startPrint }: { campaign: Campaign; codes: Array<{ code: string; serial: number }>; origin: string; startPrint: boolean }) {
  const [format, setFormat] = useState<PosterFormat>("square");
  const [lang, setLang] = useState<"ar" | "en">("ar");
  const [template, setTemplate] = useState<CouponTemplate>((COUPON_TEMPLATES as readonly string[]).includes(campaign.template) ? (campaign.template as CouponTemplate) : "ticket");
  const [theme, setTheme] = useState<CouponTheme>((COUPON_THEMES as readonly string[]).includes(campaign.theme) ? (campaign.theme as CouponTheme) : "night");
  const [code, setCode] = useState(codes[0]?.code ?? "RAREOUD27");
  const [sheet, setSheet] = useState<keyof typeof SHEETS>("a4");
  const [busy, setBusy] = useState(false);
  const [printing, setPrinting] = useState(startPrint);
  const ref = useRef<HTMLDivElement>(null);

  const base = useMemo(
    () => ({ ...campaign, endsAt: campaign.endsAt ? new Date(campaign.endsAt) : null, template, theme }),
    [campaign, template, theme]
  );
  const art = artFromCampaign(base, { code, serial: codes.find((c) => c.code === code)?.serial ?? null }, lang, origin);
  const fileName = `rareoud-${code.toLowerCase()}-${template}-${theme}-${format}-${lang}`;

  async function exportAs(kind: "png" | "svg") {
    const svg = ref.current?.querySelector("svg");
    if (!svg) return;
    setBusy(true);
    try {
      if (kind === "svg") await downloadSvg(svg, fileName);
      else await downloadPng(svg, fileName, POSTER_SIZE[format].w, POSTER_SIZE[format].h);
    } finally {
      setBusy(false);
    }
  }

  const s = SHEETS[sheet];
  const printCodes = codes.length ? codes : [{ code, serial: 0 }];

  return (
    <div className="space-y-5">
      <div className="cl-noprint grid gap-5 xl:grid-cols-[320px_minmax(0,1fr)]">
        <aside className="rad-card cl-sec space-y-5">
          <div className="cl-field">
            <span>الصيغة</span>
            <div className="cl-seg">
              {FORMATS.map((f) => (
                <button key={f.id} type="button" aria-pressed={!printing && format === f.id} onClick={() => { setFormat(f.id); setPrinting(false); }}>
                  {f.label}
                </button>
              ))}
              <button type="button" aria-pressed={printing} onClick={() => setPrinting(true)}>
                طباعة
              </button>
            </div>
          </div>
          <div className="cl-field">
            <span>اللغة</span>
            <div className="cl-seg">
              <button type="button" aria-pressed={lang === "ar"} onClick={() => setLang("ar")}>عربي</button>
              <button type="button" aria-pressed={lang === "en"} onClick={() => setLang("en")}>English</button>
            </div>
          </div>
          <div className="cl-field">
            <span>القالب</span>
            <div className="cl-seg">
              {COUPON_TEMPLATES.map((t) => (
                <button key={t} type="button" aria-pressed={template === t} onClick={() => setTemplate(t)}>
                  {LABELS.template[t].ar}
                </button>
              ))}
            </div>
          </div>
          <div className="cl-field">
            <span>الثيم</span>
            <div className="cl-seg">
              {COUPON_THEMES.map((t) => (
                <button key={t} type="button" aria-pressed={theme === t} onClick={() => setTheme(t)}>
                  {LABELS.theme[t].ar}
                </button>
              ))}
            </div>
          </div>
          {codes.length > 1 && !printing ? (
            <label className="cl-field">
              <span>الكود المعروض</span>
              <select value={code} onChange={(e) => setCode(e.target.value)} className="h-10 rounded-lg border border-[color:var(--rad-bd2)] bg-transparent px-2" dir="ltr">
                {codes.map((c) => (
                  <option key={c.code} value={c.code}>{c.code}</option>
                ))}
              </select>
            </label>
          ) : null}
          {printing ? (
            <div className="cl-field">
              <span>ورقة الطباعة</span>
              <div className="cl-seg">
                {(Object.keys(SHEETS) as Array<keyof typeof SHEETS>).map((k) => (
                  <button key={k} type="button" aria-pressed={sheet === k} onClick={() => setSheet(k)}>
                    {SHEETS[k].label}
                  </button>
                ))}
              </div>
              <small>بطاقة لكل كود ({printCodes.length}). علامات القص تظهر في الحواف.</small>
              <button type="button" className="rad-btn rad-pri mt-2" onClick={() => window.print()}>
                <Printer size={16} strokeWidth={1.5} aria-hidden />
                اطبع / احفظ PDF
              </button>
            </div>
          ) : (
            <div className="flex flex-wrap gap-2">
              <button type="button" className="rad-btn rad-pri" disabled={busy} onClick={() => exportAs("png")}>
                <Download size={16} strokeWidth={1.5} aria-hidden />
                PNG
              </button>
              <button type="button" className="rad-btn rad-gh" disabled={busy} onClick={() => exportAs("svg")}>
                <Download size={16} strokeWidth={1.5} aria-hidden />
                SVG
              </button>
            </div>
          )}
        </aside>
        {!printing ? (
          <div ref={ref} className={cn("cl-stage !static", theme === "ivory" && "is-light")}>
            <CouponPoster d={art} format={format} id="studio" className="h-auto w-full max-h-[78vh] rounded-xl" />
          </div>
        ) : (
          <p className="rad-card cl-sec text-sm text-[color:var(--rad-tx2)]">معاينة الورقة بالأسفل. استخدم «اطبع» واختر «حفظ PDF» أو الطابعة، بلا هوامش ومقياس 100%.</p>
        )}
      </div>

      {printing ? (
        <div className="cl-print">
          <style>{`@media print { @page { size: ${s.page}; margin: 0; } }`}</style>
          {Array.from({ length: Math.ceil(printCodes.length / s.perPage) }, (_, p) => (
            <div
              key={p}
              className="mx-auto mb-6 grid bg-[color:var(--sand-50)] shadow-lg print:mb-0 print:shadow-none"
              style={{ width: s.page.split(" ")[0], height: s.page.split(" ")[1], gridTemplateColumns: `repeat(${s.cols}, 1fr)`, breakAfter: "page" }}
            >
              {printCodes.slice(p * s.perPage, p * s.perPage + s.perPage).map((c) => (
                <div key={c.code} className="relative grid place-items-center" style={{ width: s.cell.w, height: s.cell.h, padding: sheet === "card" ? "2mm" : "8mm" }}>
                  <CropMarks />
                  <CouponCard
                    d={artFromCampaign(base, c, lang, origin)}
                    id={`p-${c.code}`}
                    className="max-h-full max-w-full"
                  />
                </div>
              ))}
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}

function CropMarks() {
  const m = "absolute w-[5mm] h-[5mm] border-[color:var(--ink-400)]";
  return (
    <>
      <span aria-hidden className={`${m} start-0 top-0 border-s border-t`} style={{ borderWidth: "0.2mm" }} />
      <span aria-hidden className={`${m} end-0 top-0 border-e border-t`} style={{ borderWidth: "0.2mm" }} />
      <span aria-hidden className={`${m} bottom-0 start-0 border-b border-s`} style={{ borderWidth: "0.2mm" }} />
      <span aria-hidden className={`${m} bottom-0 end-0 border-b border-e`} style={{ borderWidth: "0.2mm" }} />
    </>
  );
}
