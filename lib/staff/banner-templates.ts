export type BannerTemplateId = "luxury" | "plum" | "success" | "warn" | "minimal";
export type BannerMode = "marquee" | "static";
export type BannerTone = "info" | "success" | "warn";
export type BannerSpeed = "slow" | "normal" | "fast";

export type BannerTemplateDef = {
  id: BannerTemplateId;
  labelAr: string;
  labelEn: string;
  tone: BannerTone;
  defaultMode: BannerMode;
  /** lucide icon name key used by the renderer */
  icon: "sparkles" | "megaphone" | "check" | "alert" | "minus";
};

export const BANNER_TEMPLATES: BannerTemplateDef[] = [
  {
    id: "luxury",
    labelAr: "فاخر ذهبي",
    labelEn: "Luxury gold",
    tone: "info",
    defaultMode: "marquee",
    icon: "sparkles",
  },
  {
    id: "plum",
    labelAr: "بنفسجي معلومات",
    labelEn: "Plum info",
    tone: "info",
    defaultMode: "marquee",
    icon: "megaphone",
  },
  {
    id: "success",
    labelAr: "نجاح",
    labelEn: "Success",
    tone: "success",
    defaultMode: "static",
    icon: "check",
  },
  {
    id: "warn",
    labelAr: "تنبيه",
    labelEn: "Alert",
    tone: "warn",
    defaultMode: "static",
    icon: "alert",
  },
  {
    id: "minimal",
    labelAr: "أنيق بسيط",
    labelEn: "Minimal",
    tone: "info",
    defaultMode: "static",
    icon: "minus",
  },
];

export type BannerCopyPreset = {
  id: string;
  labelAr: string;
  labelEn: string;
  titleAr: string;
  titleEn: string;
  textAr: string;
  textEn: string;
  ctaAr: string;
  ctaEn: string;
  href: string;
  template: BannerTemplateId;
};

export const BANNER_COPY_PRESETS: BannerCopyPreset[] = [
  {
    id: "maintenance",
    labelAr: "صيانة مجدولة",
    labelEn: "Scheduled maintenance",
    titleAr: "صيانة قصيرة",
    titleEn: "Brief maintenance",
    textAr: "نقوم بتحسينات على المنصة خلال الساعات القادمة. الخدمة تبقى متاحة.",
    textEn: "We are applying platform improvements in the coming hours. Service stays available.",
    ctaAr: "تفاصيل",
    ctaEn: "Details",
    href: "/admin/channel",
    template: "warn",
  },
  {
    id: "release",
    labelAr: "تحديث منشور",
    labelEn: "Release live",
    titleAr: "تحديث جديد",
    titleEn: "New update",
    textAr: "نُشر تحديث للمنصة. راجع لوحة التحكم للأرقام الجديدة.",
    textEn: "A platform update is live. Check the dashboard for the latest figures.",
    ctaAr: "لوحة التحكم",
    ctaEn: "Dashboard",
    href: "/admin",
    template: "success",
  },
  {
    id: "welcome",
    labelAr: "ترحيب",
    labelEn: "Welcome",
    titleAr: "أهلاً بكم",
    titleEn: "Welcome",
    textAr: "فريق الدعم معكم. استخدموا قناة الفريق لأي ملاحظة.",
    textEn: "Support is with you. Use the team channel for any note.",
    ctaAr: "قناة الفريق",
    ctaEn: "Team channel",
    href: "/admin/channel",
    template: "luxury",
  },
  {
    id: "payment",
    labelAr: "تذكير دفع",
    labelEn: "Payment reminder",
    titleAr: "استحقاق الدعم",
    titleEn: "Support due",
    textAr: "حان موعد دفعة خطة الدعم. تواصلوا عبر القناة لإتمام التحويل.",
    textEn: "Your support plan payment is due. Reach out on the channel to complete the transfer.",
    ctaAr: "خطة الدعم",
    ctaEn: "Support plan",
    href: "/admin/support-plan",
    template: "plum",
  },
  {
    id: "security",
    labelAr: "أمان",
    labelEn: "Security",
    titleAr: "تحقق بخطوتين",
    titleEn: "Two-step check",
    textAr: "فعّلوا التحقق بخطوتين على حسابات الإدارة لحماية المنصة.",
    textEn: "Enable two-step verification on admin accounts to protect the platform.",
    ctaAr: "الإعدادات",
    ctaEn: "Settings",
    href: "/admin/settings",
    template: "minimal",
  },
];

export function templateById(id: string): BannerTemplateDef {
  return BANNER_TEMPLATES.find((t) => t.id === id) ?? BANNER_TEMPLATES[1]!;
}

export function pickTemplate(id: string): BannerTemplateId {
  if (id === "luxury" || id === "plum" || id === "success" || id === "warn" || id === "minimal") {
    return id;
  }
  return "plum";
}

export function pickMode(v: string): BannerMode {
  return v === "static" ? "static" : "marquee";
}
