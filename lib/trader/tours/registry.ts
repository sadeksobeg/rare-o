/**
 * Trader portal guided tours — pure data, no imports.
 *
 * Safe for client components: this file must never import Prisma, `server-only`,
 * `next/headers` or anything that does (see the client-bundle incident of 2026-12-12).
 *
 * A step points at an element tagged `data-tour="<name>"`. `target` may list several
 * names: the first one that is visible wins (e.g. the desktop nav, then the mobile tab
 * bar). With `union: true`, every visible match is highlighted as one box. A step whose
 * target is missing on screen is skipped; a step without `target` is a centred card.
 *
 * Bump a tour's `version` when its steps change enough that traders should see it again.
 */

export const TRADER_TOUR_IDS = [
  "home",
  "deals",
  "deal-new",
  "deal-detail",
  "wholesale",
  "wholesale-requests",
  "wholesale-detail",
  "offers",
  "brokerage",
  "brokerage-detail",
  "profile",
  "messages",
  "notifications",
  "shipments",
] as const;

export type TraderTourId = (typeof TRADER_TOUR_IDS)[number];

export type TourStep = {
  target?: string | readonly string[];
  union?: boolean;
  title: { ar: string; en: string };
  body: { ar: string; en: string };
};

export type TourDef = {
  id: TraderTourId;
  version: number;
  steps: readonly TourStep[];
};

export type TourStatus = "done" | "skipped";

/** Stored per trader in `TraderAccount.onboardingTours` (and mirrored to localStorage). */
export type TourSeenState = Partial<
  Record<TraderTourId, { v: number; s: TourStatus; at: string }>
>;

export function isTraderTourId(value: unknown): value is TraderTourId {
  return (
    typeof value === "string" &&
    (TRADER_TOUR_IDS as readonly string[]).includes(value)
  );
}

/** Keep only well-formed entries for known tours (the column is free-form JSON). */
export function parseTourSeenState(raw: unknown): TourSeenState {
  const out: TourSeenState = {};
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return out;
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (!isTraderTourId(k) || !v || typeof v !== "object") continue;
    const e = v as Record<string, unknown>;
    if (typeof e.v !== "number" || (e.s !== "done" && e.s !== "skipped")) continue;
    out[k] = { v: e.v, s: e.s, at: typeof e.at === "string" ? e.at : "" };
  }
  return out;
}

export function hasSeenTour(state: TourSeenState, tour: TourDef): boolean {
  const e = state[tour.id];
  return Boolean(e && e.v >= tour.version);
}

/** Which tour belongs to a trader path (null = no tour on that page). */
export function tourIdForPath(pathname: string): TraderTourId | null {
  const p = pathname.replace(/\/+$/, "") || "/";
  if (p === "/trader") return "home";
  if (p === "/trader/deals") return "deals";
  if (p === "/trader/deals/new") return "deal-new";
  if (/^\/trader\/deals\/[^/]+$/.test(p)) return "deal-detail";
  if (p === "/trader/wholesale") return "wholesale";
  if (p === "/trader/wholesale/requests") return "wholesale-requests";
  if (/^\/trader\/wholesale\/(?!product$)[^/]+$/.test(p)) return "wholesale-detail";
  if (p === "/trader/offers") return "offers";
  if (p === "/trader/brokerage") return "brokerage";
  if (/^\/trader\/brokerage\/(?!new$)[^/]+$/.test(p)) return "brokerage-detail";
  if (p === "/trader/profile") return "profile";
  if (p === "/trader/messages") return "messages";
  if (p === "/trader/notifications") return "notifications";
  if (p === "/trader/shipments") return "shipments";
  return null;
}

const HELP_STEP: TourStep = {
  target: "help",
  title: { ar: "زر المساعدة", en: "Help button" },
  body: {
    ar: "اضغطه متى شئت لإعادة جولة الصفحة التي أنت فيها.",
    en: "Press it anytime to replay the tour for the page you’re on.",
  },
};

export const TRADER_TOURS: Record<TraderTourId, TourDef> = {
  home: {
    id: "home",
    version: 1,
    steps: [
      {
        title: {
          ar: "أهلاً بك في بوابة تجّار RARE OUD",
          en: "Welcome to the RARE OUD trader portal",
        },
        body: {
          ar: "جولة قصيرة (أقل من دقيقة) تعرّفك على أهم ما في البوابة. يمكنك إعادتها لاحقاً من زر «مساعدة» في الأعلى.",
          en: "A short tour (under a minute) of the essentials. Replay it anytime from the Help button at the top.",
        },
      },
      {
        target: ["nav-desktop", "nav-tabbar"],
        title: { ar: "التنقّل بين الأقسام", en: "Move between sections" },
        body: {
          ar: "من هنا تنتقل بين صفقاتك والجملة وفحص الجودة وحسابك. الرقم على أي قسم يعني أن هناك شيئاً بانتظارك.",
          en: "Switch between your deals, wholesale, quality inspection and account. A number on a section means something is waiting for you.",
        },
      },
      {
        target: "home-propose",
        title: { ar: "اقترح صفقة", en: "Propose a deal" },
        body: {
          ar: "عندك قطعة أو سعر تريد عرضه علينا؟ أرسله بثلاث خطوات، وسنقبله أو نردّ بعرض مقابل.",
          en: "Have a piece or a price to offer us? Send it in three steps; we accept or come back with a counter-offer.",
        },
      },
      {
        target: "home-wholesale",
        title: { ar: "اطلب بالجملة", en: "Order wholesale" },
        body: {
          ar: "اختر قطعاً وكميات من مخزون RARE OUD واطلب سعر جملة، ثم تابع الطلب حتى الشحن.",
          en: "Pick pieces and quantities from RARE OUD stock, ask for a wholesale price, and follow the request through to shipping.",
        },
      },
      {
        target: "home-waiting",
        title: { ar: "بانتظارك", en: "Waiting on you" },
        body: {
          ar: "كل ما يحتاج ردّك يظهر هنا أولاً: عرض مقابل، أو طلب صور، أو دفعة بانتظار التأكيد.",
          en: "Anything that needs your reply shows here first: a counter-offer, a photo request, or a payment to confirm.",
        },
      },
      {
        target: "home-offers",
        title: { ar: "العروض المتاحة الآن", en: "Offers available now" },
        body: {
          ar: "عروض تنشرها RARE OUD بسعر التاجر. افتح أي عرض أو حوّله مباشرة إلى اقتراح صفقة.",
          en: "Offers published by RARE OUD at trader price. Open one or turn it straight into a deal proposal.",
        },
      },
      {
        target: ["hdr-messages", "hdr-notifications"],
        union: true,
        title: { ar: "الرسائل والتنبيهات", en: "Messages and alerts" },
        body: {
          ar: "تحدّث مع فريقنا داخل البوابة. وكل تغيّر في صفقاتك وطلباتك يصلك كتنبيه ويُسجَّل في «مركز الحالة».",
          en: "Chat with our team inside the portal. Every change to your deals and requests reaches you as an alert and is logged in the Status center.",
        },
      },
      HELP_STEP,
    ],
  },

  deals: {
    id: "deals",
    version: 1,
    steps: [
      {
        target: "deals-new",
        title: { ar: "اقتراح صفقة جديدة", en: "Propose a new deal" },
        body: {
          ar: "ابدأ من هنا بعرض جديد: القطعة، وسعر الوحدة، والكمية.",
          en: "Start a new offer here: the piece, unit price and quantity.",
        },
      },
      {
        target: "deals-tabs",
        title: { ar: "تصفية الصفقات", en: "Filter your deals" },
        body: {
          ar: "«مفتوحة» قيد التفاوض، و«بانتظار الدفع» اتُّفق عليها، و«منتهية» أُغلقت. والرقم بجانب كل تبويب هو العدد.",
          en: "Open = in negotiation, Awaiting payment = agreed, Done = closed. The number on each tab is the count.",
        },
      },
      {
        target: "deals-waiting",
        title: { ar: "ما يحتاجك أنت", en: "Needs you" },
        body: {
          ar: "يعرض فقط الصفقات التي تنتظر ردّك، مثل عرض مقابل من فريقنا.",
          en: "Shows only the deals waiting for your reply, such as a counter-offer from our team.",
        },
      },
      {
        target: "deals-list",
        title: { ar: "قائمة صفقاتك", en: "Your deals" },
        body: {
          ar: "افتح أي صفقة لترى المحادثة والعروض والدفع والشحن.",
          en: "Open any deal to see its conversation, offers, payment and shipping.",
        },
      },
    ],
  },

  "deal-new": {
    id: "deal-new",
    version: 1,
    steps: [
      {
        target: "wizard-steps",
        title: { ar: "ثلاث خطوات", en: "Three steps" },
        body: {
          ar: "القطعة، ثم الشروط، ثم المراجعة. ما تكتبه يبقى محفوظاً مؤقتاً إن تنقّلت بين الصفحات.",
          en: "The piece, then the terms, then review. What you type is kept while you move between pages.",
        },
      },
      {
        target: "deal-kind",
        title: { ar: "من الكتالوج أو خارجه", en: "Catalog or not" },
        body: {
          ar: "اختر «من الكتالوج» لقطعة معروضة عندنا، أو «خارج الكتالوج» لقطعة تصفها بنفسك.",
          en: "Choose catalog for a piece we already list, or non-catalog for a piece you describe yourself.",
        },
      },
      {
        target: "field-help",
        title: { ar: "علامة الاستفهام", en: "The ? button" },
        body: {
          ar: "بجانب كل حقل شرح مختصر بكلمات بسيطة. اضغطها عند أي تردّد.",
          en: "Each field has a short plain-words explanation. Tap it whenever you’re unsure.",
        },
      },
      {
        target: "wizard-nav",
        title: { ar: "التالي والسابق", en: "Next and back" },
        body: {
          ar: "تنقّل بين الخطوات. زر الإرسال يظهر في الخطوة الأخيرة بعد المراجعة.",
          en: "Move between steps. The submit button appears on the last step, after review.",
        },
      },
    ],
  },

  "deal-detail": {
    id: "deal-detail",
    version: 1,
    steps: [
      {
        target: "detail-stepper",
        title: { ar: "مسار الصفقة", en: "Deal progress" },
        body: {
          ar: "أين وصلت الصفقة: من الاقتراح والتفاوض إلى الدفع والشحن.",
          en: "Where the deal stands: from proposal and negotiation to payment and shipping.",
        },
      },
      {
        target: "detail-phase",
        title: { ar: "الخطوة الحالية", en: "Current step" },
        body: {
          ar: "بعد الاتفاق تجد هنا ما عليك فعله الآن: الفاتورة، وتأكيد الدفع، ثم بيانات الشحن والتتبّع.",
          en: "Once agreed, this shows what to do now: the invoice, confirming payment, then shipping and tracking.",
        },
      },
      {
        target: "detail-thread",
        title: { ar: "التفاوض", en: "Negotiation" },
        body: {
          ar: "سجل العروض بينك وبين فريقنا. من هنا تقبل العرض أو تردّ بعرض مقابل أو ترفضه ما دامت الصفقة مفتوحة.",
          en: "The offers between you and our team. While the deal is open, accept, counter or decline from here.",
        },
      },
    ],
  },

  wholesale: {
    id: "wholesale",
    version: 1,
    steps: [
      {
        target: "ws-stages",
        title: { ar: "مراحل الطلب", en: "Request stages" },
        body: {
          ar: "المنتجات، ثم الشحن والمراجعة، ثم الإرسال. ما تختاره يبقى محفوظاً مؤقتاً إن تنقّلت بين الصفحات.",
          en: "Products, then shipping & review, then submit. Your picks are kept while you move between pages.",
        },
      },
      {
        target: "ws-mode",
        title: { ar: "نمط الطلب", en: "Request mode" },
        body: {
          ar: "«طلب عرض سعر» نحدّد فيه السعر نحن، أو «اقتراح سعر» تكتب فيه سعر الوحدة بنفسك.",
          en: "Request a quote and we set the price, or Propose a price and you write the unit price yourself.",
        },
      },
      {
        target: ["ws-search", "ws-cats"],
        union: true,
        title: { ar: "ابحث وصفِّ", en: "Search and filter" },
        body: {
          ar: "اكتب اسم القطعة أو اختر فئة لتضييق القائمة.",
          en: "Type a piece name or pick a category to narrow the list.",
        },
      },
      {
        target: "ws-product",
        title: { ar: "أضف القطع", en: "Add pieces" },
        body: {
          ar: "اضغط «إضافة» على القطعة وحدّد الكمية، فتظهر القطع المختارة في الشريط السفلي.",
          en: "Press Add on a piece and set the quantity; your picks collect in the bottom bar.",
        },
      },
      {
        target: "ws-my-requests",
        title: { ar: "طلباتي بالجملة", en: "My wholesale requests" },
        body: {
          ar: "كل طلب أرسلته تجده هنا مع حالته.",
          en: "Every request you’ve sent, with its status.",
        },
      },
    ],
  },

  "wholesale-requests": {
    id: "wholesale-requests",
    version: 1,
    steps: [
      {
        target: "ws-req-tabs",
        title: { ar: "تصفية الطلبات", en: "Filter requests" },
        body: {
          ar: "اعرض الطلبات حسب حالتها، و«بانتظارك» للطلبات التي تحتاج قرارك.",
          en: "View requests by status; Needs you shows those waiting for your decision.",
        },
      },
      {
        target: "ws-req-list",
        title: { ar: "طلباتك", en: "Your requests" },
        body: {
          ar: "افتح أي طلب لمتابعة عرض السعر والدفع والشحن.",
          en: "Open any request to follow the quote, payment and shipping.",
        },
      },
      {
        target: "ws-req-new",
        title: { ar: "طلب جديد", en: "New request" },
        body: {
          ar: "ارجع من هنا لاختيار قطع جديدة من المخزون.",
          en: "Go back here to pick new pieces from stock.",
        },
      },
    ],
  },

  "wholesale-detail": {
    id: "wholesale-detail",
    version: 1,
    steps: [
      {
        target: "detail-stepper",
        title: { ar: "مسار الطلب", en: "Request progress" },
        body: {
          ar: "أين وصل طلب الجملة: من الإرسال وعرض السعر إلى الدفع والشحن.",
          en: "Where the wholesale request stands: from submission and quote to payment and shipping.",
        },
      },
      {
        target: "detail-phase",
        title: { ar: "الخطوة الحالية", en: "Current step" },
        body: {
          ar: "ما عليك فعله الآن: الفاتورة، وتأكيد الدفع، ثم بيانات الشحن والتتبّع.",
          en: "What to do now: the invoice, confirming payment, then shipping and tracking.",
        },
      },
      {
        target: "detail-quote",
        title: { ar: "عرض السعر", en: "The quote" },
        body: {
          ar: "السعر الذي أرسله فريقنا لكل قطعة والإجمالي. راجعه قبل أن تقرّر.",
          en: "The price our team sent for each piece and the total. Review it before you decide.",
        },
      },
      {
        target: "detail-actions",
        title: { ar: "قرارك", en: "Your decision" },
        body: {
          ar: "من هنا تقبل العرض أو ترفضه أو تلغي الطلب، بحسب مرحلته.",
          en: "Accept or decline the quote, or cancel the request, depending on its stage.",
        },
      },
    ],
  },

  offers: {
    id: "offers",
    version: 1,
    steps: [
      {
        target: "offer-card",
        title: { ar: "عرض من RARE OUD", en: "An offer from RARE OUD" },
        body: {
          ar: "كل العروض هنا تنشرها RARE OUD نفسها، وليست متاجر لتجّار آخرين. مرتّبة حسب اهتماماتك في «حسابي».",
          en: "Every offer here is published by RARE OUD itself, not other traders’ shops, ranked by the interests in your account.",
        },
      },
      {
        target: "offer-price",
        title: { ar: "سعر التاجر", en: "Trader price" },
        body: {
          ar: "السعر الخاص بك كتاجر لهذا العرض.",
          en: "Your price as a trader for this offer.",
        },
      },
      {
        target: "offer-deal",
        title: { ar: "حوّله إلى صفقة", en: "Turn it into a deal" },
        body: {
          ar: "يفتح لك اقتراح صفقة معبّأ باسم العرض، فتكمل السعر والكمية.",
          en: "Opens a deal proposal filled with the offer’s name; you complete price and quantity.",
        },
      },
    ],
  },

  brokerage: {
    id: "brokerage",
    version: 1,
    steps: [
      {
        title: { ar: "فحص الجودة قبل الشراء", en: "Quality inspection before you buy" },
        body: {
          ar: "نتابع القطعة نيابةً عنك، ونعاينها، ونرسل لك عرضاً قبل أي شراء.",
          en: "We track the piece for you, inspect it, and send you an offer before any purchase.",
        },
      },
      {
        target: "brokerage-new",
        title: { ar: "طلب فحص جودة", en: "Request an inspection" },
        body: {
          ar: "صِف القطعة ومكانها وأرفق ما لديك من صور لنبدأ.",
          en: "Describe the piece and where it is, and attach any photos you have so we can start.",
        },
      },
      {
        target: "brokerage-stats",
        title: { ar: "طلباتك بنظرة", en: "Your requests at a glance" },
        body: {
          ar: "الكل، وقيد المتابعة، والمغلق. ثم افتح أي طلب من القائمة لمتابعته.",
          en: "All, in progress and closed. Open any request in the list to follow it.",
        },
      },
    ],
  },

  "brokerage-detail": {
    id: "brokerage-detail",
    version: 1,
    steps: [
      {
        target: "brokerage-status",
        title: { ar: "حالة الطلب", en: "Request status" },
        body: {
          ar: "ملخص ما يحدث الآن ومن ينتظر مَن.",
          en: "A summary of what’s happening now and who is waiting on whom.",
        },
      },
      {
        target: "brokerage-rail",
        title: { ar: "مراحل الفحص", en: "Inspection stages" },
        body: {
          ar: "من استلام الطلب والمعاينة إلى العرض والدفع والشحن.",
          en: "From receiving the request and inspecting to the offer, payment and shipping.",
        },
      },
      {
        target: "brokerage-decision",
        title: { ar: "قرارك", en: "Your decision" },
        body: {
          ar: "عندما يصلك عرض أو طلب صور أو موافقة، تتخذ قرارك من هنا.",
          en: "When an offer, photo request or approval reaches you, decide here.",
        },
      },
      {
        target: "brokerage-timeline",
        title: { ar: "السجل الزمني", en: "Timeline" },
        body: {
          ar: "كل ما جرى على الطلب بالترتيب.",
          en: "Everything that happened on the request, in order.",
        },
      },
    ],
  },

  profile: {
    id: "profile",
    version: 1,
    steps: [
      {
        target: "profile-shipments",
        title: { ar: "الشحنات", en: "Shipments" },
        body: {
          ar: "تتبّع شحنات صفقاتك وطلبات الجملة وفحص الجودة في مكان واحد.",
          en: "Track the shipments of your deals, wholesale orders and inspections in one place.",
        },
      },
      {
        target: "profile-account",
        title: { ar: "بيانات حسابك", en: "Your account details" },
        body: {
          ar: "اسمك وشركتك وبريدك وحالة حسابك كما سجّلها فريقنا.",
          en: "Your name, company, email and account status as our team recorded them.",
        },
      },
      {
        target: "profile-preferences",
        title: { ar: "الاهتمامات والتفضيلات", en: "Interests and preferences" },
        body: {
          ar: "الفئات التي تختارها هنا ترتّب لك العروض حسب اهتمامك، وتساعد فريقنا على اقتراح الصفقات المناسبة.",
          en: "The categories you pick here rank offers by your interests and help our team suggest the right deals.",
        },
      },
      {
        target: "profile-password",
        title: { ar: "كلمة المرور", en: "Password" },
        body: {
          ar: "غيّر كلمة المرور متى شئت بكلمة قوية خاصة بهذا الحساب.",
          en: "Change your password anytime to a strong one used only for this account.",
        },
      },
    ],
  },

  messages: {
    id: "messages",
    version: 1,
    steps: [
      {
        target: "messages-thread",
        title: { ar: "محادثتك مع فريق RARE OUD", en: "Your chat with the RARE OUD team" },
        body: {
          ar: "اسأل عن أي صفقة أو طلب هنا. يصلك تنبيه ونغمة عند كل ردّ جديد، حتى وأنت في صفحة أخرى.",
          en: "Ask about any deal or request here. You get an alert and a chime for every new reply, even on another page.",
        },
      },
      {
        target: "messages-composer",
        title: { ar: "اكتب رسالتك", en: "Write a message" },
        body: {
          ar: "اكتب رسالتك هنا ثم أرسلها.",
          en: "Type your message here, then send it.",
        },
      },
      {
        target: "messages-contact",
        title: { ar: "رقمك وطريقة التواصل", en: "Your number and how we reach you" },
        body: {
          ar: "أضف رقم واتساب مع رمز الدولة واختر كيف نتواصل معك. يُعتمد الرقم بعد مراجعة فريقنا.",
          en: "Add your WhatsApp number with the country code and choose how we reach you. The number is confirmed after our team reviews it.",
        },
      },
    ],
  },

  notifications: {
    id: "notifications",
    version: 1,
    steps: [
      {
        target: "notif-tabs",
        title: { ar: "تصفية التنبيهات", en: "Filter alerts" },
        body: {
          ar: "اعرض التنبيهات حسب نوعها: صفقات، أو جملة، أو فحص جودة.",
          en: "View alerts by type: deals, wholesale or quality inspection.",
        },
      },
      {
        target: "notif-list",
        title: { ar: "كل تغيّر في مكان واحد", en: "Every change in one place" },
        body: {
          ar: "كل تحديث على صفقاتك وطلباتك يُسجَّل هنا. اضغط أي تنبيه لفتح ما يخصّه.",
          en: "Every update to your deals and requests is logged here. Open any alert to go to what it’s about.",
        },
      },
      {
        target: "notif-read-all",
        title: { ar: "تعليم الكل كمقروء", en: "Mark all as read" },
        body: {
          ar: "يمسح الأرقام الحمراء دفعة واحدة بعد أن تطّلع على الجديد.",
          en: "Clears the red counters in one go once you’ve seen what’s new.",
        },
      },
    ],
  },

  shipments: {
    id: "shipments",
    version: 1,
    steps: [
      {
        target: "shipments-list",
        title: { ar: "شحناتك", en: "Your shipments" },
        body: {
          ar: "كل شحنة مع شركة الشحن ورقم التتبّع حين يتوفّر. افتح أي شحنة لتتبّعها خطوة بخطوة.",
          en: "Each shipment with its carrier and tracking number once available. Open one to track it step by step.",
        },
      },
    ],
  },
};
