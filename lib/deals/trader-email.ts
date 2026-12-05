/**
 * Trader sign-in addresses: made from the trader's name, always on
 * @rareoud.com, never the same twice. They are sign-in names only; no mail is
 * sent to them.
 */
import { prisma } from "@/lib/db/prisma";

export const TRADER_EMAIL_DOMAIN = "rareoud.com";

/** Common names keep their usual spelling instead of a letter-by-letter one. */
const KNOWN: Record<string, string> = {
  محمد: "mohammad",
  أحمد: "ahmad",
  احمد: "ahmad",
  محمود: "mahmoud",
  مصطفى: "mustafa",
  علي: "ali",
  عمر: "omar",
  عثمان: "othman",
  خالد: "khaled",
  حسن: "hasan",
  حسين: "hussein",
  حسام: "hussam",
  يوسف: "yousef",
  ابراهيم: "ibrahim",
  إبراهيم: "ibrahim",
  إسماعيل: "ismail",
  اسماعيل: "ismail",
  عبدالله: "abdullah",
  عبدالرحمن: "abdulrahman",
  عبدالعزيز: "abdulaziz",
  عبدالكريم: "abdulkarim",
  عبدالرحيم: "abdulrahim",
  عبدالقادر: "abdulqader",
  سعيد: "saeed",
  سعد: "saad",
  سامي: "sami",
  سامر: "samer",
  سليم: "salim",
  سليمان: "suleiman",
  سلمان: "salman",
  فهد: "fahad",
  فيصل: "faisal",
  فادي: "fadi",
  فراس: "firas",
  طارق: "tareq",
  ماجد: "majed",
  مازن: "mazen",
  مالك: "malek",
  مراد: "murad",
  ناصر: "nasser",
  نبيل: "nabil",
  نور: "nour",
  هاني: "hani",
  هشام: "hisham",
  وليد: "walid",
  وائل: "wael",
  ياسر: "yasser",
  يحيى: "yahya",
  زياد: "ziad",
  زيد: "zaid",
  رامي: "rami",
  رائد: "raed",
  رياض: "riyad",
  جمال: "jamal",
  جورج: "george",
  جميل: "jamil",
  كريم: "karim",
  كمال: "kamal",
  عادل: "adel",
  عماد: "imad",
  عمار: "ammar",
  عصام: "issam",
  غسان: "ghassan",
  بشار: "bashar",
  باسل: "basel",
  بلال: "bilal",
  أنس: "anas",
  انس: "anas",
  أيمن: "ayman",
  ايمن: "ayman",
  إياد: "iyad",
  اياد: "iyad",
  أسامة: "osama",
  اسامة: "osama",
  حمزة: "hamza",
  حازم: "hazem",
  حكمت: "hikmat",
  منير: "munir",
  منصور: "mansour",
  نزار: "nizar",
  صادق: "sadeq",
  صالح: "saleh",
  صلاح: "salah",
  شادي: "shadi",
  شريف: "sharif",
  فاطمة: "fatima",
  مريم: "maryam",
  سارة: "sara",
  ليلى: "layla",
  رنا: "rana",
  هدى: "huda",
  ريم: "reem",
  دانا: "dana",
  لينا: "lina",
  زينب: "zainab",
  آمنة: "amina",
  عائشة: "aisha",
  خديجة: "khadija",
  الشامي: "alshami",
  الحلبي: "alhalabi",
  المصري: "almasri",
  العراقي: "aliraqi",
  الخطيب: "alkhatib",
  النجار: "alnajjar",
  الحداد: "alhaddad",
};

const LETTER: Record<string, string> = {
  ا: "a", أ: "a", إ: "i", آ: "a", ء: "", ؤ: "o", ئ: "e", ى: "a", ة: "a",
  ب: "b", ت: "t", ث: "th", ج: "j", ح: "h", خ: "kh", د: "d", ذ: "dh", ر: "r", ز: "z",
  س: "s", ش: "sh", ص: "s", ض: "d", ط: "t", ظ: "z", ع: "a", غ: "gh", ف: "f", ق: "q",
  ك: "k", ل: "l", م: "m", ن: "n", ه: "h", و: "w", ي: "y",
  "٠": "0", "١": "1", "٢": "2", "٣": "3", "٤": "4", "٥": "5", "٦": "6", "٧": "7", "٨": "8", "٩": "9",
};

/** One word in Latin letters: a known name, or letter by letter with simple vowels. */
function word(raw: string): string {
  const w = raw.replace(/[ً-ْـ]/g, ""); // short vowels and tatweel
  if (KNOWN[w]) return KNOWN[w];
  if (w.startsWith("عبد") && w.length > 3) return `abd${word(w.slice(3)).replace(/^a(?=l)/, "u")}`;
  if (w.startsWith("ال") && w.length > 3) return `al${word(w.slice(2))}`;
  if (/^[a-z0-9]+$/i.test(w)) return w.toLowerCase();
  let out = "";
  const chars = [...w];
  chars.forEach((c, i) => {
    const prev = chars[i - 1];
    const next = chars[i + 1];
    // و and ي read as vowels between consonants and at a word's end
    if (c === "و" && prev && next !== "ا") out += "o";
    else if (c === "ي" && prev) out += next && "اوي".includes(next) ? "y" : "i";
    else out += LETTER[c] ?? "";
  });
  return out;
}

/** The address a name gives, before checking it is free: first.last@rareoud.com */
export function traderEmailBase(name: string): string {
  const tokens = name
    .normalize("NFKC")
    .trim()
    .split(/[\s\-_.]+/)
    .filter(Boolean);
  // "عبد الله" written apart is one name
  const merged: string[] = [];
  for (let i = 0; i < tokens.length; i++) {
    if (tokens[i] === "عبد" && tokens[i + 1]) merged.push(`عبد${tokens[++i]}`);
    else merged.push(tokens[i]!);
  }
  const joined = merged.map(word).map((w) => w.replace(/[^a-z0-9]/g, "")).filter(Boolean);
  const parts = joined.length > 1 ? [joined[0]!, joined[joined.length - 1]!] : joined;
  const local = parts.join(".").slice(0, 40).replace(/\.+$/, "") || "trader";
  return `${local}@${TRADER_EMAIL_DOMAIN}`;
}

/** The first free address for this name: name@, then name2@, name3@ … */
export async function uniqueTraderEmail(name: string): Promise<string> {
  const base = traderEmailBase(name);
  const [local] = base.split("@");
  const taken = new Set(
    (
      await prisma.traderAccount.findMany({
        where: { email: { startsWith: local!, mode: "insensitive" } },
        select: { email: true },
      })
    ).map((t) => t.email.toLowerCase())
  );
  if (!taken.has(base)) return base;
  for (let n = 2; ; n++) {
    const next = `${local}${n}@${TRADER_EMAIL_DOMAIN}`;
    if (!taken.has(next)) return next;
  }
}
