/**
 * Ready-made looks for an offer, all drawn from the house palette
 * (ink, sand, plum, a touch of amber) and the storefront's story pages.
 * The key is stored on the offer; an unknown key falls back to "edition".
 */

export const OFFER_TEMPLATES = [
  "edition",
  "nocturne",
  "maqam",
  "occasion",
  "atelier",
  "solo",
] as const;

export type OfferTemplate = (typeof OFFER_TEMPLATES)[number];

export function isOfferTemplate(value: unknown): value is OfferTemplate {
  return typeof value === "string" && (OFFER_TEMPLATES as readonly string[]).includes(value);
}

export function offerTemplateOf(value: unknown): OfferTemplate {
  return isOfferTemplate(value) ? value : "edition";
}

/** Wide templates take the full row of the offers gallery. */
export function offerTemplateIsWide(template: OfferTemplate): boolean {
  return template === "nocturne" || template === "occasion" || template === "atelier";
}

type Bi = { ar: string; en: string };

export type OfferTemplateInfo = {
  name: Bi;
  /** What the look is for, in one line, for the admin picker. */
  use: Bi;
  /** Suggested words to start from. Prompts, not claims: the admin replaces them before publishing. */
  starter: { badge: Bi; highlights: Bi };
};

export const OFFER_TEMPLATE_INFO: Record<OfferTemplate, OfferTemplateInfo> = {
  edition: {
    name: { ar: "الإصدار", en: "Edition" },
    use: {
      ar: "قوس داكن مع ختم البيت ورقم الإصدار. يناسب أي قطعة.",
      en: "A dark arch with the house seal and edition number. Fits any piece.",
    },
    starter: {
      badge: { ar: "اختيار البيت", en: "House selection" },
      highlights: {
        ar: "قطعة منتقاة من مجموعة RARE OUD\nما يميّزها في سطر\nيُستكمل الطلب على واتساب",
        en: "A piece chosen from the RARE OUD collection\nWhat sets it apart, in one line\nThe request is completed on WhatsApp",
      },
    },
  },
  nocturne: {
    name: { ar: "ليلي", en: "Nocturne" },
    use: {
      ar: "لوح حبر عريض بخط ذهبي رفيع وعنوان كبير. للعروض الرئيسية.",
      en: "A wide ink panel with a fine amber line and a large title. For the lead offer.",
    },
    starter: {
      badge: { ar: "لفترة محدودة", en: "For a limited time" },
      highlights: {
        ar: "ما يميّز القطعة في سطر\nالخشب والصوت في سطر\nما يأتي معها في سطر",
        en: "What sets the piece apart, in one line\nWood and voice, in one line\nWhat comes with it, in one line",
      },
    },
  },
  maqam: {
    name: { ar: "مقام", en: "Maqam" },
    use: {
      ar: "ورق رملي بإطار بنفسجي مزدوج وزخرفة نجمية. هادئ وكلاسيكي.",
      en: "Sand paper in a double plum frame with star ornaments. Calm and classical.",
    },
    starter: {
      badge: { ar: "من الصنعة الشرقية", en: "Eastern craft" },
      highlights: {
        ar: "الصانع والمدرسة في سطر\nالخشب في سطر\nالصوت في سطر",
        en: "The maker and school, in one line\nThe wood, in one line\nThe voice, in one line",
      },
    },
  },
  occasion: {
    name: { ar: "مناسبة", en: "Occasion" },
    use: {
      ar: "تدرّج بنفسجي احتفالي مع شريط وعدّ تنازلي. لرمضان والعيد ورأس السنة.",
      en: "A festive plum gradient with a ribbon and a countdown. For Ramadan, Eid and New Year.",
    },
    starter: {
      badge: { ar: "عرض المناسبة", en: "Occasion offer" },
      highlights: {
        ar: "هدية تليق بعازف\nما يشمله العرض في سطر\nينتهي العرض بانتهاء المناسبة",
        en: "A gift worthy of a player\nWhat the offer includes, in one line\nThe offer ends with the occasion",
      },
    },
  },
  atelier: {
    name: { ar: "المشغل", en: "Atelier" },
    use: {
      ar: "صورة بجانب نقاط مرقّمة. لقصة الصنعة والمواصفات.",
      en: "A picture beside numbered points. For the craft story and the details.",
    },
    starter: {
      badge: { ar: "من المشغل", en: "From the atelier" },
      highlights: {
        ar: "الظهر: نوع الخشب وعدد الأضلاع\nالوجه: نوع الخشب\nالأوتار والملحقات",
        en: "Back: the wood and the number of ribs\nTop: the wood\nStrings and accessories",
      },
    },
  },
  solo: {
    name: { ar: "قطعة واحدة", en: "One piece" },
    use: {
      ar: "ختم دائري كبير «قطعة واحدة» على لوح الحبر. للقطع الفريدة والأخيرة.",
      en: "A large round “one piece” stamp on the ink plate. For unique and last pieces.",
    },
    starter: {
      badge: { ar: "قطعة واحدة فقط", en: "Only one piece" },
      highlights: {
        ar: "لا تتكرر هذه القطعة\nصور إضافية عند الطلب على واتساب\nما يميّزها في سطر",
        en: "This piece will not be repeated\nMore photos on request, on WhatsApp\nWhat sets it apart, in one line",
      },
    },
  },
};
