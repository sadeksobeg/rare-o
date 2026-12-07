export type AtelierLocaleLine = { ar: string; en: string };

export type AtelierJourneyStatus = "upcoming" | "active" | "done";

export type AtelierJourneyStage = {
  id: string;
  titleAr: string;
  titleEn: string;
  noteAr?: string;
  noteEn?: string;
  etaAt?: string | null;
  status: AtelierJourneyStatus;
};

export type AtelierPartNote = {
  soundAr?: string;
  soundEn?: string;
};

export const JOURNEY_STAGE_IDS = [
  "approved",
  "wood",
  "bowl",
  "face",
  "finish",
  "inspect",
  "deliver",
] as const;

export function defaultJourneyStages(): AtelierJourneyStage[] {
  return [
    {
      id: "approved",
      titleAr: "اعتماد الطلب",
      titleEn: "Order approved",
      status: "upcoming",
    },
    {
      id: "wood",
      titleAr: "اختيار الخشب",
      titleEn: "Wood selection",
      status: "upcoming",
    },
    {
      id: "bowl",
      titleAr: "الصندوق",
      titleEn: "Bowl",
      status: "upcoming",
    },
    {
      id: "face",
      titleAr: "الصدر",
      titleEn: "Soundboard",
      status: "upcoming",
    },
    {
      id: "finish",
      titleAr: "التشطيب",
      titleEn: "Finish",
      status: "upcoming",
    },
    {
      id: "inspect",
      titleAr: "الفحص",
      titleEn: "Inspection",
      status: "upcoming",
    },
    {
      id: "deliver",
      titleAr: "التسليم",
      titleEn: "Delivery",
      status: "upcoming",
    },
  ];
}

export function parseRequestedItems(raw: string): AtelierLocaleLine[] {
  try {
    const v = JSON.parse(raw || "[]") as unknown;
    if (!Array.isArray(v)) return [];
    return v
      .map((x) => {
        if (!x || typeof x !== "object") return null;
        const o = x as Record<string, unknown>;
        const ar = String(o.ar ?? "").trim();
        const en = String(o.en ?? "").trim();
        if (!ar && !en) return null;
        return { ar, en };
      })
      .filter(Boolean) as AtelierLocaleLine[];
  } catch {
    return [];
  }
}

export function parseJourney(raw: string): AtelierJourneyStage[] {
  try {
    const v = JSON.parse(raw || "[]") as unknown;
    if (!Array.isArray(v) || v.length === 0) return defaultJourneyStages();
    return v.map((x, i) => {
      const o = (x && typeof x === "object" ? x : {}) as Record<string, unknown>;
      const statusRaw = String(o.status ?? "upcoming");
      const status: AtelierJourneyStatus =
        statusRaw === "active" || statusRaw === "done" ? statusRaw : "upcoming";
      return {
        id: String(o.id ?? JOURNEY_STAGE_IDS[i] ?? `s${i}`),
        titleAr: String(o.titleAr ?? ""),
        titleEn: String(o.titleEn ?? ""),
        noteAr: String(o.noteAr ?? ""),
        noteEn: String(o.noteEn ?? ""),
        etaAt: o.etaAt ? String(o.etaAt) : null,
        status,
      };
    });
  } catch {
    return defaultJourneyStages();
  }
}

export function parseGallery(raw: string): string[] {
  try {
    const v = JSON.parse(raw || "[]") as unknown;
    if (!Array.isArray(v)) return [];
    return v.map((x) => String(x).trim()).filter((p) => p.startsWith("/uploads/"));
  } catch {
    return [];
  }
}

export function parsePartNotes(raw: string): Record<string, AtelierPartNote> {
  try {
    const v = JSON.parse(raw || "{}") as unknown;
    if (!v || typeof v !== "object" || Array.isArray(v)) return {};
    const out: Record<string, AtelierPartNote> = {};
    for (const [k, val] of Object.entries(v as Record<string, unknown>)) {
      if (!val || typeof val !== "object") continue;
      const o = val as Record<string, unknown>;
      out[k] = {
        soundAr: String(o.soundAr ?? ""),
        soundEn: String(o.soundEn ?? ""),
      };
    }
    return out;
  } catch {
    return {};
  }
}
