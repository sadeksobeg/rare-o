import { uploadErrorText } from "@/lib/catalog/upload-copy";
import type { Locale } from "@/lib/i18n/config";
import type { OfferLiveState } from "@/lib/offers/window";

/** Words of the offer editor and list that the shared dictionary does not hold. */
export function offerAdminCopy(locale: Locale) {
  const ar = locale === "ar";
  return {
    // sections
    secLook: ar ? "القالب" : "Template",
    secLookHelp: ar
      ? "اختر شكلاً جاهزاً بهوية البيت. يتغيّر شكل البطاقة وصفحة العرض في المتجر معاً."
      : "Pick a ready-made look in the house style. The card and the offer page change together.",
    secWords: ar ? "الكلام" : "Words",
    secPictures: ar ? "الصور" : "Pictures",
    secPicturesHelp: ar
      ? "JPG أو PNG أو WebP حتى 8 ميغابايت للصورة. الصورة المفرّغة توضع على لوح البيت تلقائياً. حتى 6 صور إضافية."
      : "JPG, PNG or WebP, up to 8 MB each. A cut-out is placed on the house plate automatically. Up to 6 extra pictures.",
    secWhen: ar ? "لمن ومتى" : "Who and when",
    secLinks: ar ? "الربط والترتيب" : "Links and order",
    // template picker
    starterFill: ar ? "املأ بنص مقترح" : "Fill with suggested words",
    starterHelp: ar
      ? "يملأ الشارة والنقاط الفارغة فقط بنص مقترح لهذا القالب. راجعه قبل النشر."
      : "Fills only an empty ribbon and points with words for this template. Review them before publishing.",
    // fields
    badgeAr: ar ? "الشارة (عربي)" : "Ribbon (Arabic)",
    badgeEn: ar ? "الشارة (إنجليزي)" : "Ribbon (English)",
    badgeHelp: ar ? "كلمتان أو ثلاث، مثل «لفترة محدودة». اتركها فارغة إن لم تلزم." : "Two or three words, such as “For a limited time”. Leave empty if not needed.",
    highlightsAr: ar ? "نقاط مميزة (عربي)" : "Highlights (Arabic)",
    highlightsEn: ar ? "نقاط مميزة (إنجليزي)" : "Highlights (English)",
    highlightsHelp: ar ? "نقطة في كل سطر، حتى خمس نقاط." : "One point per line, up to five.",
    altAr: ar ? "وصف صورة الغلاف (عربي)" : "Cover description (Arabic)",
    altEn: ar ? "وصف صورة الغلاف (إنجليزي)" : "Cover description (English)",
    altHelp: ar ? "يُقرأ لمن يستخدم قارئ الشاشة. صف ما في الصورة في جملة قصيرة." : "Read aloud by screen readers. Say what the picture shows in a short sentence.",
    cover: ar ? "صورة الغلاف" : "Cover picture",
    coverNone: ar ? "لا صورة بعد" : "No picture yet",
    coverRemove: ar ? "إزالة الصورة" : "Remove picture",
    galleryRemove: ar ? "إزالة" : "Remove",
    galleryOnSave: (n: number) => (ar ? `ستُضاف ${n} عند الحفظ.` : `${n} will be added on save.`),
    startsAt: ar ? "يبدأ الظهور" : "Shows from",
    endsAt: ar ? "ينتهي العرض" : "Ends at",
    whenHelp: ar
      ? "اتركهما فارغين ليظهر العرض ما دام منشوراً. التوقيت حسب جهازك."
      : "Leave both empty to show the offer while it is published. Times are in your device's zone.",
    countdown: ar ? "اعرض عدّاً تنازلياً حتى الانتهاء" : "Show a countdown to the end",
    countdownNeedsEnd: ar ? "يحتاج تاريخ انتهاء." : "Needs an end date.",
    clear: ar ? "مسح" : "Clear",
    unsavedBeforeStatus: ar
      ? "لديك تعديلات غير محفوظة. احفظ أولاً، فالنشر يستخدم آخر نسخة محفوظة."
      : "You have unsaved changes. Save first: publishing uses the last saved version.",
    preview: ar ? "معاينة كما في المتجر" : "Preview as in the store",
    previewLocale: ar ? "لغة المعاينة" : "Preview language",
    // live states
    states: {
      live: ar ? "يظهر الآن" : "Live now",
      scheduled: ar ? "مجدول" : "Scheduled",
      soldout: ar ? "نفدت الكمية" : "Sold out",
      ended: ar ? "انتهى" : "Ended",
      draft: ar ? "مسودة" : "Draft",
      hidden: ar ? "مخفي" : "Hidden",
    } satisfies Record<OfferLiveState, string>,
    stateHelp: {
      live: ar ? "منشور وداخل مدته، يراه العملاء الآن." : "Published and inside its window; customers see it now.",
      scheduled: ar ? "منشور، وسيظهر تلقائياً عند موعد البدء." : "Published; it will appear by itself at the start time.",
      soldout: ar
        ? "منشور، لكن مخزون القطعة نفد فلا يظهر. أضف كمية للقطعة ليعود تلقائياً، أو أوقف خيار الانتهاء عند نفاد المخزون."
        : "Published, but the piece is out of stock, so it is not shown. Add stock to bring it back, or turn off ending when stock runs out.",
      ended: ar ? "منشور لكن مدته انتهت، فلا يظهر. مدّد الانتهاء أو امسحه ليعود." : "Published but its window is over, so it is not shown. Extend or clear the end to bring it back.",
      draft: ar ? "لم يُنشر بعد." : "Not published yet.",
      hidden: ar ? "أُخفي من المتجر." : "Taken off the store.",
    } satisfies Record<OfferLiveState, string>,
    // "Live" says who sees it: a trader-only offer is not on the public offers page.
    liveFor: {
      trader: ar
        ? "منشور وداخل مدته. يراه التجّار في بوابتهم الآن، ولا يظهر للعملاء."
        : "Published and inside its window. Traders see it in their portal now; customers do not.",
      public: ar
        ? "منشور وداخل مدته. يراه العملاء في صفحة العروض الآن، ولا يظهر في بوابة التجّار."
        : "Published and inside its window. Customers see it on the offers page now; traders' portal does not list it.",
      both: ar
        ? "منشور وداخل مدته. يراه العملاء والتجّار الآن."
        : "Published and inside its window. Customers and traders see it now.",
    } satisfies Record<"trader" | "public" | "both", string>,
    endsWhenSoldOut: ar ? "ينتهي العرض عند نفاد مخزون القطعة" : "End the offer when the piece runs out",
    soldOutHelp: ar
      ? "يختفي عن العملاء عند نفاد مخزون التجزئة، وعن التجّار عند نفاد كمية عروض الجملة، ويعود تلقائياً إن أضفت كمية. الكميات من صفحة القطعة."
      : "Customers stop seeing it when retail stock runs out, traders when the wholesale-offer stock does. It comes back by itself when you add stock. Set quantities on the piece's page.",
    soldOutNeedsProduct: ar
      ? "اربط العرض بقطعة أولاً ليُحسب مخزونها."
      : "Link the offer to a piece first so its stock can be counted.",
    soldOutUntracked: ar
      ? "مخزون هذه القطعة غير محدد (غير متتبَّع)، فلن ينتهي العرض بنفاده. حدّد الكمية في صفحة القطعة."
      : "This piece's stock is not tracked, so the offer will not end on stock. Set a quantity on the piece's page.",
    stockLeftPublic: ar ? "المتبقي للعملاء (تجزئة):" : "Left for customers (retail):",
    stockLeftTrader: ar ? "المتبقي للتجّار (عروض الجملة):" : "Left for traders (wholesale offers):",
    soldOutNow: ar ? "نفد الآن، فلن يظهر بعد الحفظ" : "sold out now, so it will not show after saving",
    deleteOffer: ar ? "حذف العرض" : "Delete offer",
    deleteConfirm: ar
      ? "سيُحذف العرض «{title}» نهائياً من المتجر وبوابة التجّار، ولا يمكن التراجع. لإخفائه مؤقتاً فقط، غيّر حالته إلى «غير منشور» بدلاً من الحذف.\n\nهل تريد الحذف؟"
      : "The offer “{title}” will be deleted for good from the store and the traders' portal. This cannot be undone. To hide it for now, set it to Unpublished instead.\n\nDelete it?",
    deletedNotice: ar ? "حُذف العرض." : "Offer deleted.",
    hiddenFixture: ar
      ? "مخفي: بياناته تطابق بيانات اختبار النظام. غيّر العنوان أو الوصف ليظهر."
      : "Hidden: it matches the system's test data. Change the title or summary to show it.",
    startsOn: ar ? "يبدأ" : "Starts",
    endsOn: ar ? "ينتهي" : "Ends",
    colWindow: ar ? "المدة" : "Window",
    colPicture: ar ? "الصورة" : "Picture",
    colTemplate: ar ? "القالب" : "Template",
    noLimit: ar ? "بلا حد" : "No limit",
    traderPrice: ar ? "سعر الجملة للتجار (للقطعة)" : "Wholesale price for traders (per piece)",
    traderPriceHelp: ar
      ? "اختياري. يظهر للتجار المسجّلين فقط داخل بوابة التاجر، ولا يراه عملاء المتجر أبداً. اتركه فارغاً لعرض بلا سعر."
      : "Optional. Shown only to signed-in traders in the trader portal, never to store customers. Leave empty for no price.",
    traderPricePlaceholder: ar ? "مثال: 1250" : "e.g. 1250",
    traderCurrency: ar ? "العملة" : "Currency",
    errors: {
      OFFER_NOT_FOUND: ar ? "العرض غير موجود." : "Offer not found.",
      OFFER_WINDOW_ORDER: ar ? "يجب أن يأتي الانتهاء بعد البدء." : "The end must come after the start.",
      OFFER_WINDOW_INVALID: ar ? "تاريخ البدء أو الانتهاء غير صالح." : "The start or end date is not valid.",
      OFFER_INVALID: ar ? "بعض الحقول أطول من المسموح أو غير صالحة." : "Some fields are too long or not valid.",
      OFFER_IMAGE_TYPE: uploadErrorText("TYPE", "image", ar),
      OFFER_IMAGE_SIZE: uploadErrorText("SIZE", "image", ar),
      OFFER_IMAGE_HEIC: uploadErrorText("HEIC", "image", ar),
      OFFER_IMAGE_CORRUPT: uploadErrorText("CORRUPT", "image", ar),
      OFFER_IMAGE_DIM: uploadErrorText("DIM", "image", ar),
      OFFER_IMAGE_GENERIC: uploadErrorText(undefined, "image", ar),
      OFFER_TOO_LARGE: ar
        ? "مجموع الصور المرفوعة مرة واحدة كبير جداً. ارفع صورتين أو ثلاثاً، احفظ، ثم أضف الباقي."
        : "The pictures sent together are too large. Upload two or three, save, then add the rest.",
      OFFER_NETWORK: ar
        ? "انقطع الاتصال قبل وصول الحفظ، لم يتغيّر شيء. تحقّق من الإنترنت وأعد المحاولة."
        : "The connection dropped before the save arrived; nothing changed. Check the internet and try again.",
      OFFER_PRICE_INVALID: ar
        ? "سعر الجملة يجب أن يكون رقماً أكبر من صفر، مع اختيار العملة."
        : "The wholesale price must be a number above zero, with a currency.",
      OFFER_SLUG_TAKEN: ar ? "هذا الرابط مستخدم لعرض آخر." : "This link is already used by another offer.",
      OFFER_SAVE_FAILED: ar ? "تعذّر حفظ العرض. حاول مرة أخرى." : "The offer could not be saved. Try again.",
      OFFER_STATUS_FAILED: ar ? "تعذّر تغيير الحالة. حاول مرة أخرى." : "The status could not be changed. Try again.",
      DEAL_NOT_FOUND: ar ? "الصفقة المرتبطة غير موجودة." : "The linked deal was not found.",
      PRODUCT_NOT_FOUND: ar ? "المنتج المرتبط غير موجود." : "The linked product was not found.",
      PUBLISH_NEEDS_TITLE_AR: ar ? "العرض المنشور يحتاج عنواناً عربياً." : "A published offer needs an Arabic title.",
      PUBLISH_NEEDS_SUMMARY_AR: ar ? "العرض المنشور يحتاج وصفاً عربياً." : "A published offer needs an Arabic summary.",
      PUBLISH_NEEDS_PRODUCT_OR_PLATE: ar
        ? "أضف صورة أو اربط منتجاً، أو أكّد النشر على لوح البيت."
        : "Add a picture or link a product, or confirm publishing on the house plate.",
      PUBLISH_NEEDS_ACCEPTED_DEAL: ar
        ? "لا يُنشر قبل قبول الصفقة المرتبطة."
        : "Not published until the linked deal is accepted.",
      PUBLISH_ENDED: ar
        ? "انتهت مدة هذا العرض. مدّد تاريخ الانتهاء أو امسحه ثم انشر."
        : "This offer's window has ended. Extend or clear the end date, then publish.",
    } as Record<string, string>,
  };
}

export type OfferAdminCopy = ReturnType<typeof offerAdminCopy>;

export function offerErrorText(copy: OfferAdminCopy, code: string): string {
  // Unknown codes fall back; plain sentences (such as a session notice) pass through.
  return copy.errors[code] ?? (/^[A-Z_]+$/.test(code) ? copy.errors.OFFER_SAVE_FAILED! : code);
}

/** Pill colour for each moment of an offer's life (ui-kit Pill tones). */
export function liveStateTone(state: OfferLiveState): "ok" | "info" | "warn" | "new" | "no" {
  switch (state) {
    case "live":
      return "ok";
    case "scheduled":
      return "info";
    case "soldout":
    case "ended":
      return "warn";
    case "draft":
      return "new";
    default:
      return "no";
  }
}
