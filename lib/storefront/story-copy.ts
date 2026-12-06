import type { Locale } from "@/lib/i18n/config";

/** Copy for the storytelling home. No unconfirmed facts (years, counts, origins). */
const ar = {
  soundOn: "الصوت يعمل",
  soundOff: "تشغيل الصوت",
  soundHint: "المس الوتر — وفعّل الصوت لتسمعه",
  scroll: "مرّر لتبدأ الحكاية",
  overture: {
    kicker: "RARE OUD · بيت العود النادر",
    title: ["حين يصبح الخشب", "صوتاً"],
    sub: "أعوادٌ تُصنع باليد، ويُنتقى خشبها قطعةً قطعة، لتبقى معك عمراً."
  },
  chapters: {
    wood: {
      n: "01",
      label: "الخشب",
      line: "يبدأ كل عود بالصبر؛ خشب ننتقيه بعين خبيرة، ونتركه يهدأ طويلاً قبل أن نسأله عن صوته.",
      note: "الجوز · الورد · الماهوغني · الأبنوس",
      pick: "المس الخشب، أو اختر نوعه",
      species: [
        { name: "خشب الورد", latin: "Rosewood", line: "كثيفٌ صلب، يمنح الصوت وضوحاً ورنيناً يطول." },
        { name: "الجوز", latin: "Walnut", line: "توازنٌ دافئ بين العمق والصفاء، وعِرقٌ متموّج هادئ." },
        { name: "الماهوغني", latin: "Mahogany", line: "دفءٌ مستدير وحضورٌ ناعم في الطبقات الوسطى." },
        { name: "الأبنوس", latin: "Ebony", line: "الأكثف بينها؛ يُختار للملامس ومفاتيح الضبط." },
      ],
    },
    bowl: {
      n: "02",
      label: "القصعة",
      line: "ضلعٌ إلى جانب ضلع، تُثنى الشرائح بالحرارة واليد حتى تصبح وجهاً يحمل الصدى.",
      counter: "ضلع",
      caption: "ظهر العود: أضلاعٌ متناوبة الألوان، مُلتقاها عند الرقبة",
      closing: "تسعة عشر ضلعاً… ووجهٌ واحد يحمل الصوت.",
    },
    rose: {
      n: "03",
      label: "الشمسية",
      line: "في قلب الوجه نافذة من هندسة؛ تحفظ الزخرفة، وتفتح للصوت طريقه إلى الهواء.",
      closing: "من هذه النافذة الصغيرة… يخرج الصوت إلى العالم.",
    },
    strings: {
      n: "04",
      label: "الأوتار",
      line: "ستّة أزواجٍ من الأوتار، وكل ما سبق كان من أجل هذه اللحظة.",
      play: "اعزف بنفسك",
      help: "مرّر المؤشر أو إصبعك على الأوتار، أو اضغط الأرقام 1–6.",
    },
  },
  collection: {
    n: "05",
    label: "المجموعة",
    title: "قطعٌ تنتظر يداً تعرفها",
    cta: "كل المجموعة",
    empty: "اسألنا عن القطعة التي تبحث عنها.",
    view: "اكتشف القطعة",
    onRequest: "السعر عند الطلب",
    drag: "مرّر لتتجوّل في المعرض",
    of: "من",
  },
  offers: {
    n: "06",
    label: "عروض مختارة",
    title: "مختارات البيت",
    cta: "كل العروض",
    view: "تفاصيل العرض",
    seal: "RARE OUD · اختيار البيت · ",
  },
  ritual: {
    n: "07",
    label: "الطريق إليك",
    title: "لا دفع إلكتروني. محادثةٌ تليق بالقطعة.",
    steps: [
      { t: "اختر", d: "تصفّح المجموعة واختر القطعة، أو اطلب ما تبحث عنه." },
      { t: "أرسل طلبك", d: "بيانات قليلة ووجهة الشحن، ونحسب لك التكلفة التقديرية." },
      { t: "نكمل عبر واتساب", d: "نؤكد التفاصيل والدفع والشحن معك مباشرة." },
    ],
    cta: "ابدأ طلبك",
    phone: {
      title: "RARE OUD",
      status: "متصل الآن",
      piece: "عود من خشب الجوز",
      pieceNote: "من صناعتنا",
      summary: "طلب جديد · الشحن إلى دمشق · تكلفة تقديرية محسوبة",
      reply: "أهلاً بك! القطعة متوفرة، نؤكد معك الدفع والشحن الآن.",
      typing: "يكتب…",
      note: "مثال توضيحي لمحادثة الطلب",
    },
  },
  traders: {
    label: "للتجّار",
    words: ["تجزئة", "صفقات", "جملة", "وساطة"],
    tracks: [
      { t: "تجزئة", d: "قطعة واحدة بسعرها المعلن، والطلب يُستكمل معك على واتساب." },
      { t: "صفقات", d: "اقترح سعرك وتفاوض مع الإدارة خطوة بخطوة حتى الاتفاق." },
      { t: "جملة", d: "كمياتٌ بعروض أسعار مخصّصة ومتابعة شحن واضحة." },
      { t: "وساطة", d: "نفحص لك قطعة من السوق، نشتريها ونشحنها إليك." },
    ],
    line: "بوابة مستقلة لكل مسار تجاري، بعقودٍ واضحة ومتابعةٍ خطوة بخطوة.",
    cta: "دخول التجّار",
  },
  finale: {
    line: "الصوت الذي تبحث عنه، صُنع ليبقى.",
    primary: "استكشف المجموعة",
    secondary: "تواصل معنا",
    lastNote: "اعزف النغمة الأخيرة",
  },
  cursor: { play: "اعزف", touch: "المس", view: "اكتشف", drag: "اسحب" },
};

const en: typeof ar = {
  soundOn: "Sound on",
  soundOff: "Turn sound on",
  soundHint: "Touch the string — turn sound on to hear it",
  scroll: "Scroll to begin",
  overture: {
    kicker: "RARE OUD · House of the rare oud",
    title: ["When wood", "becomes sound"],
    sub: "Ouds made by hand, their wood chosen piece by piece, to stay with you for a lifetime."
  },
  chapters: {
    wood: {
      n: "01",
      label: "Wood",
      line: "Every oud begins with patience: wood chosen by an expert eye, then left to settle before anyone asks it for a voice.",
      note: "Walnut · Rosewood · Mahogany · Ebony",
      pick: "Touch the wood, or choose its kind",
      species: [
        { name: "Rosewood", latin: "Dalbergia", line: "Dense and hard, giving the voice clarity and a long ring." },
        { name: "Walnut", latin: "Juglans", line: "A warm balance of depth and clarity, with a calm, wavy grain." },
        { name: "Mahogany", latin: "Swietenia", line: "A rounded warmth and a soft presence in the middle voices." },
        { name: "Ebony", latin: "Diospyros", line: "The densest of all; chosen for fingerboards and tuning pegs." },
      ],
    },
    bowl: {
      n: "02",
      label: "The bowl",
      line: "Rib beside rib, each strip bent by heat and hand until it becomes a face that holds the echo.",
      counter: "ribs",
      caption: "The back of an oud: alternating ribs that meet at the neck",
      closing: "Nineteen ribs… and one face to carry the sound.",
    },
    rose: {
      n: "03",
      label: "The rose",
      line: "At the heart of the face, a window of geometry: it keeps the ornament and gives the sound its way into the air.",
      closing: "Through this small window… the sound goes out into the world.",
    },
    strings: {
      n: "04",
      label: "Strings",
      line: "Six courses of strings — and everything before was for this moment.",
      play: "Play it yourself",
      help: "Sweep your pointer or finger across the strings, or press keys 1–6.",
    },
  },
  collection: {
    n: "05",
    label: "The collection",
    title: "Pieces waiting for hands that know them",
    cta: "Full collection",
    empty: "Ask us for the piece you are looking for.",
    view: "Discover the piece",
    onRequest: "Price on request",
    drag: "Scroll to walk the gallery",
    of: "of",
  },
  offers: {
    n: "06",
    label: "Curated offers",
    title: "The house selection",
    cta: "All offers",
    view: "View offer",
    seal: "RARE OUD · HOUSE SELECTION · ",
  },
  ritual: {
    n: "07",
    label: "The way to you",
    title: "No online payment. A conversation worthy of the piece.",
    steps: [
      { t: "Choose", d: "Browse the collection and pick a piece, or request what you are looking for." },
      { t: "Send your request", d: "A few details and your destination; we estimate the shipping for you." },
      { t: "We finish on WhatsApp", d: "Details, payment and shipping confirmed with you directly." },
    ],
    cta: "Start your request",
    phone: {
      title: "RARE OUD",
      status: "online",
      piece: "Walnut oud",
      pieceNote: "Made in our workshop",
      summary: "New request · shipping to Damascus · estimate calculated",
      reply: "Welcome! The piece is available; let us confirm payment and shipping with you now.",
      typing: "typing…",
      note: "Illustrative example of the order conversation",
    },
  },
  traders: {
    label: "For traders",
    words: ["Retail", "Deals", "Wholesale", "Brokerage"],
    tracks: [
      { t: "Retail", d: "One piece at its listed price; the order is completed with you on WhatsApp." },
      { t: "Deals", d: "Propose your price and negotiate with the house, step by step." },
      { t: "Wholesale", d: "Quantities with tailored quotations and clear shipping follow-up." },
      { t: "Brokerage", d: "We inspect a piece from the market, buy it and ship it to you." },
    ],
    line: "A separate portal for every trade track, with clear terms and step-by-step follow-up.",
    cta: "Trader sign-in",
  },
  finale: {
    line: "The sound you are looking for, made to last.",
    primary: "Explore the collection",
    secondary: "Contact us",
    lastNote: "Play the last note",
  },
  cursor: { play: "Play", touch: "Touch", view: "Discover", drag: "Drag" },
};

export type StoryCopy = typeof ar;

export function storyCopy(locale: Locale): StoryCopy {
  return locale === "en" ? en : ar;
}
