import type { Locale } from "@/lib/i18n/config";

/** Copy for support's account tools in /admin/team (disable, enable, resets). */
const ar = {
  actions: "إجراءات الحساب",
  resetPassword: "إعادة تعيين كلمة المرور",
  resetTotp: "تصفير التحقق بخطوتين",
  disable: "تعطيل الحساب",
  enable: "إعادة التفعيل",
  disabled: "معطَّل",
  disabledSince: "معطَّل منذ",
  lead: {
    resetPassword:
      "تُولَّد كلمة مرور مؤقتة تظهر مرة واحدة، ويخرج الحساب من كل الأجهزة، ويُجبَر صاحبه على تغييرها عند الدخول. تحقّق من هوية صاحب الطلب بمكالمة صوتية قبل التنفيذ.",
    resetTotp:
      "يُحذف تطبيق المصادقة ورموز الاسترداد، ويخرج الحساب من كل الأجهزة. على صاحبه تفعيل التحقق بخطوتين من جديد فور دخوله. تحقّق من هويته بمكالمة صوتية أولاً.",
    disable:
      "يتوقف الحساب فوراً: لا دخول، وكل جلساته تُغلق. لا يُحذف شيء مما فعله، ويبقى ظاهراً في سجل الأمان. يمكن إعادة تفعيله لاحقاً.",
    enable:
      "يعود الحساب للعمل بكلمة مرور مؤقتة جديدة تظهر مرة واحدة، وعلى صاحبه تغييرها عند الدخول.",
  },
  confirmEmail: "اكتب بريد الحساب للتأكيد",
  reason: "السبب (يُحفظ في سجل الأمان)",
  reasonHint: "مثلاً: غادر العمل، فقد هاتفه، طلب بمكالمة يوم كذا",
  totp: "رمز التحقق بخطوتين الخاص بك",
  totpHint: "لأن حسابك محمي بالتحقق بخطوتين، نحتاج رمزك الحالي لتنفيذ هذا الإجراء.",
  confirm: "تنفيذ",
  cancel: "إلغاء",
  tempTitle: "كلمة المرور المؤقتة",
  tempLead: "تظهر مرة واحدة فقط. سلّمها لصاحب الحساب عبر قناة آمنة (مكالمة أو لقاء)، لا في قناة الفريق.",
  copy: "نسخ",
  copied: "نُسخت",
  doneReset: "تم تصفير التحقق بخطوتين.",
  doneDisable: "تم تعطيل الحساب وإغلاق جلساته.",
  errors: {
    forbidden: "هذا الإجراء للدعم الفني فقط.",
    invalid: "تحقّق من الحقول.",
    self: "لا يمكنك تنفيذ هذا على حسابك أنت.",
    confirm: "البريد المكتوب لا يطابق بريد الحساب.",
    reason: "اكتب سبباً واضحاً (3 أحرف على الأقل).",
    totp: "رمز التحقق بخطوتين غير صحيح.",
    lastOwner: "لا يمكن تعطيل آخر مالك فعّال.",
    lastSupport: "لا يمكن تعطيل آخر حساب دعم فعّال.",
    notFound: "الحساب غير موجود.",
    already: "الحساب في هذه الحالة أصلاً.",
    failed: "تعذّر التنفيذ، حاول مجدداً.",
  },
};

type AccountCopy = typeof ar;

const en: AccountCopy = {
  actions: "Account actions",
  resetPassword: "Reset password",
  resetTotp: "Reset two-factor",
  disable: "Disable account",
  enable: "Re-enable",
  disabled: "Disabled",
  disabledSince: "Disabled since",
  lead: {
    resetPassword:
      "A temporary password is generated and shown once, the account is signed out everywhere, and its owner must change it at sign-in. Confirm who is asking with a voice call first.",
    resetTotp:
      "The authenticator and recovery codes are removed and the account is signed out everywhere. Its owner should turn two-factor on again right after signing in. Confirm who is asking with a voice call first.",
    disable:
      "The account stops at once: no sign-in, every session closed. Nothing it did is deleted and it stays in the security log. It can be re-enabled later.",
    enable: "The account works again with a new temporary password, shown once, that its owner must change at sign-in.",
  },
  confirmEmail: "Type the account's email to confirm",
  reason: "Reason (kept in the security log)",
  reasonHint: "e.g. left the company, lost their phone, asked by phone call on …",
  totp: "Your two-factor code",
  totpHint: "Your account uses two-factor, so this action needs your current code.",
  confirm: "Confirm",
  cancel: "Cancel",
  tempTitle: "Temporary password",
  tempLead: "Shown once only. Hand it to the account's owner over a safe channel (a call or in person), never in the team channel.",
  copy: "Copy",
  copied: "Copied",
  doneReset: "Two-factor was reset.",
  doneDisable: "The account was disabled and its sessions closed.",
  errors: {
    forbidden: "Support only.",
    invalid: "Check the fields.",
    self: "You cannot do this to your own account.",
    confirm: "The email you typed doesn't match the account.",
    reason: "Write a clear reason (at least 3 characters).",
    totp: "That two-factor code is not right.",
    lastOwner: "The last active owner cannot be disabled.",
    lastSupport: "The last active support account cannot be disabled.",
    notFound: "Account not found.",
    already: "The account is already in that state.",
    failed: "Could not do that — try again.",
  },
};

export type { AccountCopy };

export function accountCopy(locale: Locale): AccountCopy {
  return locale === "ar" ? ar : en;
}
