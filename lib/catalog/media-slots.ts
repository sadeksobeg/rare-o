/** Fixed product-media studio slots (oud / instrument photography). */
export const PRODUCT_MEDIA_SLOTS = [
  {
    id: "hero",
    kind: "image" as const,
    sortOrder: 0,
    labelAr: "الوجه الأمامي",
    labelEn: "Front face",
    hintAr: "الواجهة الرئيسية — تظهر في البطاقة والمتجر",
    hintEn: "Primary face — used on cards and the storefront",
  },
  {
    id: "back",
    kind: "image" as const,
    sortOrder: 1,
    labelAr: "الظهر",
    labelEn: "Back",
    hintAr: "ظهر القطعة أو القشرة الخلفية",
    hintEn: "Back of the piece or rear shell",
  },
  {
    id: "side",
    kind: "image" as const,
    sortOrder: 2,
    labelAr: "الجانب",
    labelEn: "Side profile",
    hintAr: "منظر جانبي يوضح العمق والشكل",
    hintEn: "Side view showing depth and silhouette",
  },
  {
    id: "detail",
    kind: "image" as const,
    sortOrder: 3,
    labelAr: "تفاصيل الأجزاء",
    labelEn: "Parts & details",
    hintAr: "لقطة مقرّبة للزند أو الوردة أو الزخارف",
    hintEn: "Close-up of neck, rosette, or ornament",
  },
  {
    id: "full",
    kind: "image" as const,
    sortOrder: 4,
    labelAr: "عرض كامل",
    labelEn: "Full view",
    hintAr: "لقطة مختلفة بالكامل — لا تعِد نفس صورة الوجه",
    hintEn: "A distinct full-body shot — never reuse the front photo",
  },
  {
    id: "video",
    kind: "video" as const,
    sortOrder: 5,
    labelAr: "فيديو المنتج",
    labelEn: "Product video",
    hintAr: "مقطع قصير يعرض القطعة وهي تُمسك أو تُعزف",
    hintEn: "Short clip showing the piece held or played",
  },
  {
    id: "audio",
    kind: "audio" as const,
    sortOrder: 6,
    labelAr: "عينة صوتية",
    labelEn: "Audio sample",
    hintAr: "تسجيل صوتي قصير لجرس القطعة",
    hintEn: "Short audio of the piece’s tone",
  },
] as const;

export type ProductMediaSlotId = (typeof PRODUCT_MEDIA_SLOTS)[number]["id"];

export function isProductMediaSlotId(v: string): v is ProductMediaSlotId {
  return PRODUCT_MEDIA_SLOTS.some((s) => s.id === v);
}

export function slotMeta(id: string) {
  return PRODUCT_MEDIA_SLOTS.find((s) => s.id === id) ?? null;
}
