/** Client-safe inspection checklist helpers (no server imports). */

export type InspectionResult = "excellent" | "good" | "note" | "defect" | "na";

export type InspectionRow = {
  key: string;
  label: string;
  result: InspectionResult;
  note: string;
};

/** The rows every new inspection report is scored against. Saved reports keep their own rows. */
export const INSPECTION_TEMPLATE: { key: string; label: string; hint: string }[] = [
  { key: "overall", label: "الحالة العامة", hint: "الانطباع الأول عن القطعة ككل" },
  { key: "surface", label: "السطح والنظافة", hint: "الغبار، البقع، اللمعان" },
  { key: "color", label: "اللون والتعتيق", hint: "تجانس اللون، طبيعي أم مصبوغ" },
  { key: "ornament", label: "الزخرفة والنقش", hint: "الوضوح، التآكل، الإضافات اللاحقة" },
  { key: "material", label: "الخشب والمادة", hint: "نوع المادة وسلامتها" },
  { key: "craft", label: "الصنعة والتشطيب", hint: "جودة العمل واللمسات الأخيرة" },
  { key: "structure", label: "البنية والمتانة", hint: "التماسك، الالتواء، الأجزاء المفككة" },
  { key: "sound", label: "الصوت والرنين", hint: "الوضوح، الاكتماش، التوازن" },
  { key: "play", label: "العزف والضبط", hint: "سهولة العزف أو ثبات الضبط. اختر «غير منطبق» لغير الآلات" },
  { key: "authenticity", label: "الختم والعلامة", hint: "وجود الختم ووضوحه" },
  { key: "match", label: "مطابقة الوصف", hint: "هل القطعة تطابق وصف التاجر وصوره" },
  { key: "defects", label: "التشققات والعيوب", hint: "ما يُرى بالعين أو باللمس" },
  { key: "repairs", label: "الترميمات السابقة", hint: "إصلاح قديم، إعادة تلميع، استبدال جزء" },
  { key: "accessories", label: "العلبة والملحقات", hint: "الشنطة، الأوتار، القطع المرافقة" },
  { key: "papers", label: "الوثائق والشهادات", hint: "شهادة، فاتورة أصل، إثبات مصدر" },
];

export const INSPECTION_SECTIONS: { id: string; title: string; keys: string[] }[] = [
  { id: "look", title: "المظهر", keys: ["overall", "surface", "color", "ornament"] },
  { id: "build", title: "المادة والصنعة", keys: ["material", "craft", "structure"] },
  { id: "play", title: "الأداء", keys: ["sound", "play"] },
  { id: "origin", title: "الأصالة", keys: ["authenticity", "match"] },
  { id: "care", title: "العيوب والملحقات", keys: ["defects", "repairs", "accessories", "papers"] },
];

const ITEM_NOTES: Record<string, string[]> = {
  overall: ["حالة ممتازة", "استعمال خفيف", "استعمال واضح", "تحتاج عناية قبل التسليم"],
  surface: ["نظيف ولامع", "غبار سطحي", "خدوش استعمال", "بقع لا تزول"],
  color: ["لون طبيعي متجانس", "تعتيق متوقع", "اختلاف لون موضعي", "آثار صبغ"],
  ornament: ["نقش واضح وسليم", "تآكل خفيف في الزخرفة", "ترميم على النقش", "زخرفة ناقصة"],
  material: ["خشب أصلي سليم", "مادة مطابقة للوصف", "تشقق سطحي في المادة", "رطوبة أو انتفاخ"],
  craft: ["صنعة يدوية متقنة", "تشطيب أصلي", "تشطيب متوسط", "إعادة تلميع سابقة"],
  structure: ["متماسكة بلا خلل", "جزء مرتخٍ بسيط", "التواء ظاهر", "كسر مُصلح"],
  sound: ["رنين واضح", "صوت مكتوم", "يحتاج ضبط", "لم يُختبر"],
  play: ["عزف مريح", "أوتار تحتاج تبديلاً", "مفاتيح قاسية", "لا ينطبق — ليست آلة"],
  authenticity: ["ختم واضح", "ختم مطموس", "بلا ختم", "علامة غير مطابقة"],
  match: ["مطابقة للوصف والصور", "فرق بسيط عن الصور", "فرق مؤثر عن الوصف", "لا تطابق القطعة المعروضة"],
  defects: ["لا عيوب ظاهرة", "شعرة أو خدش صغير", "تشقق يحتاج متابعة", "كسر أو نقص جزء"],
  repairs: ["بلا ترميم", "ترميم قديم متقن", "ترميم ظاهر", "إصلاح غير مكتمل"],
  accessories: ["شنطة أصلية كاملة", "ملحقات ناقصة", "بلا ملحقات", "تغليف جيد فقط"],
  papers: ["شهادة مرفقة", "فاتورة أصل", "بلا وثائق", "وثائق غير مقروءة"],
};

const RESULT_NOTES: Record<InspectionResult, string[]> = {
  excellent: ["بلا تحفظ", "أفضل مما وُصف"],
  good: ["ضمن المتوقع", "مقبول للشراء"],
  note: ["موثّق بالصور", "أنصح التاجر بالاطلاع"],
  defect: ["يؤثر على القيمة", "يحتاج معالجة قبل الشراء"],
  na: ["لا ينطبق على هذه القطعة", "تعذّر الفحص"],
};

/** Ready phrases for a row, shown only after the inspector picks a result. */
export function notePresets(key: string, result: InspectionResult): string[] {
  return [...(ITEM_NOTES[key] ?? ["لا ملاحظات", "يحتاج متابعة", "موثّق بالصور"]), ...RESULT_NOTES[result]];
}

/** Above this score the house buys the piece. At or below, it does not. */
export const BUY_SCORE = 60;

export function buysAtScore(score: number | null): boolean {
  return score != null && score > BUY_SCORE;
}

/** A starting grade from the live score. The inspector can override it. */
export function gradeFromScore(score: number | null): string {
  if (score == null) return "B";
  if (score >= 90) return "A";
  if (score >= 75) return "B";
  if (score >= 55) return "C";
  return "D";
}

export const INSPECTION_RESULT_META: Record<
  InspectionResult,
  { label: string; score: number; color: string; bg: string }
> = {
  excellent: { label: "ممتاز", score: 100, color: "#2e9d6a", bg: "rgba(46,157,106,.16)" },
  good: { label: "جيد", score: 75, color: "#5b9bd5", bg: "rgba(91,155,213,.16)" },
  note: { label: "ملاحظة", score: 50, color: "var(--ro-attn-fg)", bg: "var(--ro-attn-bg)" },
  defect: { label: "عيب", score: 20, color: "#e06060", bg: "rgba(220,80,80,.18)" },
  na: { label: "غير منطبق", score: 0, color: "#8a8090", bg: "rgba(138,128,144,.16)" },
};

export function emptyChecklist(): InspectionRow[] {
  return INSPECTION_TEMPLATE.map((t) => ({ key: t.key, label: t.label, result: "good" as InspectionResult, note: "" }));
}

/** The checklist column holds JSON rows; older reports hold free text — return null for those. */
export function parseChecklist(raw: string | null | undefined): InspectionRow[] | null {
  if (!raw) return null;
  try {
    const v = JSON.parse(raw) as unknown;
    if (!Array.isArray(v)) return null;
    const rows = v
      .map((r) => r as Partial<InspectionRow>)
      .filter((r) => typeof r.label === "string" && typeof r.result === "string" && r.result in INSPECTION_RESULT_META)
      .map((r, i) => ({
        key: String(r.key ?? `r${i}`),
        label: String(r.label),
        result: r.result as InspectionResult,
        note: String(r.note ?? ""),
      }));
    return rows.length ? rows : null;
  } catch {
    return null;
  }
}

/** Overall score 0–100 across scored rows. */
export function checklistScore(rows: InspectionRow[]): number | null {
  const scored = rows.filter((r) => r.result !== "na");
  if (!scored.length) return null;
  return Math.round(scored.reduce((s, r) => s + INSPECTION_RESULT_META[r.result].score, 0) / scored.length);
}

export const GRADE_META: Record<string, { label: string; color: string }> = {
  A: { label: "ممتازة", color: "#2e9d6a" },
  B: { label: "جيدة جداً", color: "#5b9bd5" },
  C: { label: "مقبولة", color: "var(--ro-attn-fg)" },
  D: { label: "ضعيفة", color: "#e06060" },
};
