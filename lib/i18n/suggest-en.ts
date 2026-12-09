import { transliterateArabic } from "@/lib/catalog/slug";

/**
 * Draft Arabic → English suggestion for catalog admin fields.
 * Real translation only (Google, then MyMemory). Never a letter-by-letter
 * romanization — that is for slugs, not product copy. Admin still reviews.
 */
export async function suggestEnglishFromArabic(
  text: string
): Promise<{ ok: true; text: string } | { ok: false; error: string }> {
  const q = text.trim();
  if (!q) return { ok: false, error: "EMPTY" };
  if (q.length > 4500) return { ok: false, error: "TOO_LONG" };

  const translated = await translateLong(q, "ar", "en", "ar|en");
  if (translated) return { ok: true, text: translated };

  const known = exactGlossary(q, "ar-en");
  if (known) return { ok: true, text: known };

  return { ok: false, error: "UPSTREAM" };
}

/** Draft EN→AR suggestion (same upstreams; admin must review). */
export async function suggestArabicFromEnglish(
  text: string
): Promise<{ ok: true; text: string } | { ok: false; error: string }> {
  const q = text.trim();
  if (!q) return { ok: false, error: "EMPTY" };
  if (q.length > 4500) return { ok: false, error: "TOO_LONG" };

  const translated = await translateLong(q, "en", "ar", "en|ar");
  if (translated) return { ok: true, text: translated };

  const known = exactGlossary(q, "en-ar");
  if (known) return { ok: true, text: known };

  return { ok: false, error: "UPSTREAM" };
}

export type SuggestDir = "ar-en" | "en-ar";

export async function suggestTranslation(
  text: string,
  dir: SuggestDir
): Promise<{ ok: true; text: string } | { ok: false; error: string }> {
  return dir === "en-ar" ? suggestArabicFromEnglish(text) : suggestEnglishFromArabic(text);
}

/** Common catalog phrases / words — longest first for phrase replace. */
const GLOSSARY: [string, string][] = [
  ["آلات موسيقية وترية", "stringed musical instruments"],
  ["خشب الورد الهندي", "Indian rosewood"],
  ["خشب الورد", "rosewood"],
  ["جوز أمريكي", "American walnut"],
  ["خشب الجوز", "walnut"],
  ["خشب الصنوبر", "spruce"],
  ["خشب الأرز", "cedar"],
  ["خشب الأبنوس", "ebony"],
  ["خشب القيقب", "maple"],
  ["لوحة الأصابع", "fingerboard"],
  ["مربط الأوتار", "bridge"],
  ["طلاء لامع", "gloss finish"],
  ["طلاء مطفي", "matte finish"],
  ["عود كلاسيكي نادر", "rare classic oud"],
  ["عود كلاسيكي", "classic oud"],
  ["عود احترافي", "professional oud"],
  ["عود اقتصادي", "economy oud"],
  ["عود متوسط", "mid-range oud"],
  ["عود نادر", "rare oud"],
  ["عود VIP", "VIP oud"],
  ["موالف رقمي", "digital tuner"],
  ["حمالة جلد", "leather strap"],
  ["إكسسوارات", "accessories"],
  ["كلاسيكي", "classic"],
  ["احترافي", "professional"],
  ["اقتصادي", "economy"],
  ["متوسط", "mid-range"],
  ["رقمي", "digital"],
  ["موالف", "tuner"],
  ["نادر", "rare"],
  ["جلد", "leather"],
  ["حمالة", "strap"],
  ["الظهر", "back"],
  ["الوجه", "face"],
  ["المفاتيح", "pegs"],
  ["الطلاء", "finish"],
  ["طلاء", "finish"],
  ["لامع", "gloss"],
  ["مطفي", "matte"],
  ["صنوبر", "spruce"],
  ["أرز", "cedar"],
  ["أبنوس", "ebony"],
  ["قيقب", "maple"],
  ["جوز", "walnut"],
  ["عود", "oud"],
];

function exactGlossary(q: string, dir: SuggestDir): string | null {
  const key = q.trim();
  if (!key || key.length > 80) return null;
  if (dir === "ar-en") return GLOSSARY.find(([ar]) => ar === key)?.[1] ?? null;
  return GLOSSARY.find(([, en]) => en.toLowerCase() === key.toLowerCase())?.[0] ?? null;
}

/** True when the "translation" is a warning or the source spelled in Latin letters. */
export function translationIsUsable(source: string, translated: string): boolean {
  const t = translated.trim();
  if (!t || t === source.trim()) return false;
  if (/MYMEMORY WARNING|QUERY LENGTH LIMIT|INVALID LANGUAGE PAIR|USAGE LIMITS/i.test(t)) {
    return false;
  }
  const roman = transliterateArabic(source).replace(/-/g, "").toLowerCase();
  const got = t.toLowerCase().replace(/[^a-z0-9]/g, "");
  if (roman.length >= 12 && got === roman) return false;
  return true;
}

function splitForTranslation(text: string, size: number): string[] {
  const out: string[] = [];
  for (const block of text.split(/\n+/)) {
    let rest = block.trim();
    while (rest.length > size) {
      let cut = rest.lastIndexOf(" ", size);
      if (cut < Math.floor(size * 0.4)) cut = size;
      out.push(rest.slice(0, cut).trim());
      rest = rest.slice(cut).trim();
    }
    if (rest) out.push(rest);
  }
  return out;
}

async function translateLong(
  text: string,
  sl: string,
  tl: string,
  langpair: string
): Promise<string | null> {
  const parts = splitForTranslation(text, 420);
  const done: string[] = [];
  for (const part of parts) {
    const google = await tryGoogle(part, sl, tl);
    if (google && translationIsUsable(part, google)) {
      done.push(google);
      continue;
    }
    const memory = await tryMyMemory(part, langpair);
    if (memory && translationIsUsable(part, memory)) {
      done.push(memory);
      continue;
    }
    return null;
  }
  const joined = done.join(" ").replace(/[ \t]+/g, " ").trim();
  return joined || null;
}

async function tryMyMemory(q: string, langpair: string): Promise<string | null> {
  const url = new URL("https://api.mymemory.translated.net/get");
  url.searchParams.set("q", q.slice(0, 450));
  url.searchParams.set("langpair", langpair);
  try {
    const res = await fetch(url.toString(), {
      method: "GET",
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(8000),
      cache: "no-store",
    });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      responseStatus?: number;
      responseData?: { translatedText?: string };
    };
    const translated = data.responseData?.translatedText?.trim() ?? "";
    if (!translated || data.responseStatus !== 200) return null;
    if (!translationIsUsable(q, translated)) return null;
    return translated;
  } catch {
    return null;
  }
}

/** `gtx` is rate-limited (429). These public clients still return a translation. */
const GOOGLE_CLIENTS = ["dict-chrome-ex", "at"] as const;

async function tryGoogle(q: string, sl: string, tl: string): Promise<string | null> {
  for (const client of GOOGLE_CLIENTS) {
    const translated = await tryGoogleClient(q, sl, tl, client);
    if (translated) return translated;
  }
  return null;
}

async function tryGoogleClient(
  q: string,
  sl: string,
  tl: string,
  client: string
): Promise<string | null> {
  const url = new URL("https://translate.googleapis.com/translate_a/single");
  url.searchParams.set("client", client);
  url.searchParams.set("sl", sl);
  url.searchParams.set("tl", tl);
  url.searchParams.set("dt", "t");
  url.searchParams.set("q", q);
  try {
    const res = await fetch(url.toString(), {
      method: "GET",
      headers: { Accept: "application/json", "User-Agent": "Mozilla/5.0" },
      signal: AbortSignal.timeout(12000),
      cache: "no-store",
    });
    if (!res.ok) return null;
    const data = (await res.json()) as unknown;
    if (!Array.isArray(data) || !Array.isArray(data[0])) return null;
    const parts = (data[0] as unknown[])
      .map((row) => (Array.isArray(row) && typeof row[0] === "string" ? row[0] : ""))
      .join("");
    const translated = parts.trim();
    if (!translationIsUsable(q, translated)) return null;
    return translated;
  } catch {
    return null;
  }
}
