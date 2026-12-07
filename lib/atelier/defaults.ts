import type { OudSpecs } from "@/lib/catalog/oud-specs";

/** Default workshop specs for RO-ATH-01 (Atheer Shami). */
export const ATHEER_CHAMP_SPECS: OudSpecs = {
  wood: {
    back: { ar: "جوز شامي", en: "Shami walnut" },
    face: { ar: "ابنوس", en: "Ebony" },
    fingerboard: { ar: "ابنوس", en: "Ebony" },
    pegs: { ar: "ابنوس", en: "Ebony" },
    bridge: { ar: "ابنوس", en: "Ebony" },
  },
  /** 3D paint follows the photographs (light face), not the ebony label. */
  modelWood: {
    back: "walnut",
    face: "spruce",
    shade: "natural",
  },
  measures: {
    faceWidthMm: 370,
    faceDepthMm: 195,
    faceLengthMm: 490,
    neckLengthMm: 200,
    stringLengthMm: 600,
  },
  roses: {
    shape: "oval",
  },
  bridgeMount: "fixed",
  standardNeck: true,
  finish: {
    ar: "تشطيب طبيعي لامع",
    en: "Natural gloss finish",
  },
};

export const ATHEER_CHAMP_COPY = {
  modelNameAr: "أثير الشامي",
  modelNameEn: "Atheer Shami",
  modelNumber: "RO-ATH-01",
  headlineAr: "من الورشة إلى يديك",
  headlineEn: "From the atelier to your hands",
  leadAr:
    "عرض خاص بطلبك: عود يُصنع في ورشة RARE OUD بمواصفاتك، ظهر من جوز شامي وتفاصيل من ابنوس.",
  leadEn:
    "A private commission for your order: an oud built in the RARE OUD atelier to your specs — Shami walnut bowl with ebony accents.",
  workshopNoteAr:
    "هذه الصفحة ليست للمتجر العام. صُمّمت لك وحدك كمرجع للمواصفات والشكل قبل التسليم.",
  workshopNoteEn:
    "This page is not public catalog. It is your private reference for specs and form before delivery.",
  heroImagePath: "/uploads/atelier/ro-ath-01-face.jpg",
  sideImagePath: "/uploads/atelier/ro-ath-01-side.jpg",
  priceUsd: 500,
} as const;
