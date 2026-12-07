import type { OudSpecs } from "@/lib/catalog/oud-specs";
import { defaultJourneyStages } from "@/lib/atelier/types";

/** Expected delivery for RO-ATH-01 when admin has not set a date yet. */
export const ATHEER_CHAMP_DELIVERY_ETA_ISO = "2027-02-28T12:00:00.000Z";

/** Specs for RO-ATH-01 — face wood marked pending until owner confirms.
 *  modelWood paints the 3D teardown like the product PDP (walnut back + spruce face).
 */
export const ATHEER_CHAMP_SPECS: OudSpecs = {
  wood: {
    back: { ar: "جوز شامي", en: "Shami walnut" },
    face: { ar: "صنوبر", en: "Spruce" },
    fingerboard: { ar: "ابنوس", en: "Ebony" },
    pegs: { ar: "ابنوس", en: "Ebony" },
    bridge: { ar: "ابنوس", en: "Ebony" },
  },
  /** Same curated look as product admin wood picker — not free-text ebony. */
  modelWood: { back: "walnut", face: "spruce" },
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

export const DEFAULT_AGREEMENT_AR =
  "قطعة مصنوعة خصيصاً لك وفق المواصفات المتفق عليها مع الورشة، مع حماية التلف وعدم المطابقة.";
export const DEFAULT_AGREEMENT_EN =
  "A piece made for you to the agreed atelier specifications, with damage and non-conformity cover.";

export const ATHEER_CHAMP_COPY = {
  clientTitleAr: "السيد",
  clientTitleEn: "",
  clientNameAr: "عبد الوهاب",
  clientNameEn: "",
  orderReference: "RO-ATH-01",
  modelNameAr: "أثير الشامي",
  modelNameEn: "Atheer Shami",
  modelNumber: "RO-ATH-01",
  craftsmanNameAr: "",
  craftsmanNameEn: "",
  workshopNoteAr:
    "صُنعت هذه القطعة وفق ما اعتمدتَه معنا. أي تعديل بعد الاعتماد يُسجَّل بإصدار مواصفات جديد.",
  workshopNoteEn:
    "This piece follows what you approved with us. Any change after acceptance is recorded as a new specs version.",
  requestedItems: [
    { ar: "عود عربي بمواصفات خاصة", en: "Arabic oud to custom specifications" },
    { ar: "ظهر من جوز شامي", en: "Shami walnut back" },
    { ar: "مسطرة ومفاتيح وأنف من ابنوس", en: "Ebony fingerboard, pegs, and nut" },
    { ar: "طول زند 20 سم · طول وتر 60 سم", en: "Neck 20 cm · string length 60 cm" },
  ],
  agreementAr: DEFAULT_AGREEMENT_AR,
  agreementEn: DEFAULT_AGREEMENT_EN,
  paymentTermsAr: "الدفع حسب الاتفاق الموثَّق مع الورشة.",
  paymentTermsEn: "Payment per the agreement recorded with the atelier.",
  deliveryTermsAr: "التسليم في الموعد المتوقع أعلاه، أو بإشعار مسبق عند أي تأخير.",
  deliveryTermsEn: "Delivery on the expected date above, or with prior notice if delayed.",
  sealTextAr: "ورشة RARE OUD",
  sealTextEn: "RARE OUD Atelier",
  thanksAr: "شكراً لثقتك بورشتنا.",
  thanksEn: "Thank you for trusting our atelier.",
  heroImagePath: "/uploads/atelier/ro-ath-01-face.jpg",
  sideImagePath: "/uploads/atelier/ro-ath-01-side.jpg",
  priceUsd: 500,
  faceWoodPending: true,
  returnsExcluded: true,
  journey: defaultJourneyStages(),
} as const;
