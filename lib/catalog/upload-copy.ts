/**
 * Upload limits and the words that explain a refused file — one place, so the
 * product studio, offers and the carousel say the same thing.
 */

export const UPLOAD_LIMIT_MB = { image: 25, video: 48, audio: 45 } as const;
/** Before the browser shrinks a picture; larger files are refused at once. */
export const IMAGE_PICK_LIMIT_MB = 60;

export type UploadKind = keyof typeof UPLOAD_LIMIT_MB;

/** For <input accept>. "image/*" lets iPhone hand over a JPEG copy of a HEIC picture. */
export const UPLOAD_ACCEPT: Record<UploadKind, string> = {
  image: "image/*",
  video: "video/mp4,video/webm,.mp4,.webm",
  audio: "audio/*,.mp3,.m4a,.aac,.wav,.ogg,.opus,.flac",
};

const FORMATS = {
  image: { ar: "JPG أو PNG أو WebP أو AVIF أو GIF", en: "JPG, PNG, WebP, AVIF or GIF" },
  video: { ar: "MP4 أو WebM", en: "MP4 or WebM" },
  audio: { ar: "MP3 أو M4A أو AAC أو WAV أو OGG/Opus أو FLAC", en: "MP3, M4A, AAC, WAV, OGG/Opus or FLAC" },
} as const;

export function uploadErrorText(
  code: string | undefined,
  kind: UploadKind,
  ar: boolean,
  opts?: { minLongSide?: number; max?: number }
): string {
  const L = (a: string, e: string) => (ar ? a : e);
  const mb = UPLOAD_LIMIT_MB[kind];
  const formats = FORMATS[kind];
  switch (code) {
    case "TYPE":
      if (kind === "video") {
        return L(
          `صيغة الفيديو غير مدعومة. المقبول: ${formats.ar}. فيديو iPhone بصيغة MOV: صدّره MP4 أو اضبط الكاميرا على «الأكثر توافقاً».`,
          `This video format is not supported. Use ${formats.en}. iPhone MOV clips: export as MP4 or set the camera to "Most Compatible".`
        );
      }
      return L(
        `صيغة الملف غير مدعومة. المقبول: ${formats.ar}.`,
        `This file format is not supported. Use ${formats.en}.`
      );
    case "HEIC":
      return L(
        "صورة iPhone بصيغة HEIC لا يقرؤها هذا المتصفح. ارفعها من iPhone مباشرة أو من متصفح Safari، أو حوّلها إلى JPG، أو اضبط iPhone: الإعدادات › الكاميرا › التنسيقات › «الأكثر توافقاً».",
        'This is an iPhone HEIC picture this browser cannot read. Upload it from the iPhone itself or from Safari, convert it to JPG, or set iPhone Settings › Camera › Formats › "Most Compatible".'
      );
    case "CORRUPT":
      return L(
        "تعذّر فتح الملف: يبدو تالفاً أو لم يكتمل تنزيله. افتحه على جهازك للتأكد، ثم احفظه من جديد وأعد رفعه.",
        "The file could not be opened: it looks damaged or not fully downloaded. Open it on your device, save it again and re-upload."
      );
    case "SIZE":
      return L(
        `الملف أكبر من الحد المسموح (${mb} ميغابايت). صغّر حجمه ثم أعد المحاولة.`,
        `The file is larger than the ${mb} MB limit. Make it smaller and try again.`
      );
    case "DIM": {
      const px = opts?.minLongSide ?? 600;
      return L(
        `الصورة صغيرة جداً: يجب أن يكون أطول ضلع ${px} بكسل على الأقل. استخدم الصورة الأصلية لا لقطة شاشة مصغّرة.`,
        `The picture is too small: its longest side must be at least ${px} px. Use the original photo, not a small copy.`
      );
    }
    case "MAX":
      return L(
        `وصل المنتج إلى الحد الأقصى (${opts?.max ?? 8} ملفات). احذف ملفاً أو استبدله.`,
        `This product already has the maximum of ${opts?.max ?? 8} files. Delete or replace one.`
      );
    case "NOT_FOUND":
      return L("لم يعد هذا العنصر موجوداً. حدّث الصفحة.", "This item no longer exists. Reload the page.");
    default:
      return L(
        "تعذّر حفظ الملف. تحقّق من الاتصال وأعد المحاولة؛ إن تكرّر الخطأ أرسل الملف للدعم.",
        "The file could not be saved. Check the connection and try again; if it keeps failing, send the file to support."
      );
  }
}

export function pickedTooLargeText(kind: UploadKind, ar: boolean): string {
  const mb = kind === "image" ? IMAGE_PICK_LIMIT_MB : UPLOAD_LIMIT_MB[kind];
  return ar
    ? `الملف أكبر من الحد المسموح (${mb} ميغابايت). صغّر حجمه ثم أعد المحاولة.`
    : `The file is larger than the ${mb} MB limit. Make it smaller and try again.`;
}
