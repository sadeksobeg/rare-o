import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AtelierPageView } from "@/components/atelier/atelier-page-view";
import { buildAtelierPiece } from "@/lib/atelier/piece";
import {
  getAtelierByTokenForAdmin,
  getLiveAtelierByToken,
  recordAtelierView,
  type AtelierRow,
} from "@/lib/atelier/service";
import { getAdminSession } from "@/lib/auth/admin-session";
import { getWhatsAppNumberE164 } from "@/lib/config/contact";
import type { Locale } from "@/lib/i18n/config";
import { getRequestDictionary } from "@/lib/i18n/server";
import { getAdminRole } from "@/lib/staff/roles";
import { resolveBusinessE164OrNull } from "@/lib/whatsapp/business-number";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "طلب صناعة خاص · Bespoke commission — RARE OUD",
  robots: { index: false, follow: false, nocache: true },
};

function localeFromSearch(raw: string | string[] | undefined, fallback: Locale): Locale {
  const v = Array.isArray(raw) ? raw[0] : raw;
  if (v === "en" || v === "ar") return v;
  return fallback;
}

function fmtDate(d: Date | null, locale: Locale): string {
  if (!d) return "—";
  return new Intl.DateTimeFormat(locale === "ar" ? "ar" : "en-GB", {
    year: "numeric",
    month: "short",
    day: "numeric",
  }).format(d);
}

function fmtDeliveryEta(d: Date | null, locale: Locale): string {
  if (!d) {
    return locale === "ar" ? "يُحدَّد قريباً" : "To be confirmed soon";
  }
  return fmtDate(d, locale);
}

function pick(locale: Locale, ar: string, en: string) {
  const a = ar.trim();
  const e = en.trim();
  return locale === "ar" ? a || e : e || a;
}

async function resolveRow(
  token: string,
  preview: boolean
): Promise<{ row: AtelierRow; isPreview: boolean } | null> {
  const live = await getLiveAtelierByToken(token);
  if (live) return { row: live, isPreview: false };
  if (!preview) return null;
  const session = await getAdminSession();
  if (!session) return null;
  const role = await getAdminRole(session.sub);
  if (role !== "support" && role !== "owner" && role !== "admin") return null;
  const draft = await getAtelierByTokenForAdmin(token);
  if (!draft) return null;
  return { row: draft, isPreview: true };
}

export default async function AtelierPublicPage({
  params,
  searchParams,
}: {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ lang?: string; preview?: string }>;
}) {
  const { token } = await params;
  const sp = await searchParams;
  const preview = sp.preview === "1";
  const resolved = await resolveRow(token, preview);
  if (!resolved) notFound();
  const { row, isPreview } = resolved;

  if (!isPreview) {
    await recordAtelierView(row.id);
  }

  const { dict, locale: cookieLocale } = await getRequestDictionary();
  const locale = localeFromSearch(sp.lang, cookieLocale);
  const rtl = locale === "ar";
  const { piece, copy } = await buildAtelierPiece(row, locale, dict);

  const title =
    locale === "ar" ? row.clientTitleAr : row.clientTitleEn || row.clientTitleAr;
  const name =
    locale === "ar"
      ? row.clientNameAr || row.clientName
      : row.clientNameEn || row.clientNameAr;
  const madeFor =
    locale === "ar"
      ? `صُنع خصيصاً لـ${title} ${name}`.trim()
      : `Made especially for ${title} ${name}`.trim();

  const craftsman = pick(locale, row.craftsmanNameAr, row.craftsmanNameEn);
  const digits =
    row.whatsappE164.replace(/[^\d]/g, "") ||
    (await resolveBusinessE164OrNull()) ||
    getWhatsAppNumberE164();
  const modelName = pick(locale, row.modelNameAr, row.modelNameEn);
  const waText =
    locale === "ar"
      ? `مرحباً، بخصوص طلب الصناعة الخاص ${row.orderReference} (${modelName}).`
      : `Hello — regarding bespoke commission ${row.orderReference} (${modelName}).`;
  const whatsappHref = digits
    ? `https://wa.me/${digits}?text=${encodeURIComponent(waText)}`
    : null;

  const priceLabel = new Intl.NumberFormat(locale === "ar" ? "ar" : "en-US", {
    style: "currency",
    currency: row.currency || "USD",
    maximumFractionDigits: 0,
  }).format(row.priceUsd);

  const accepted =
    Boolean(row.clientAcceptedAt) &&
    row.clientAcceptedSpecsVersion === row.specsVersion;

  const acceptedBanner = accepted
    ? locale === "ar"
      ? `تم الاعتماد${row.clientAcceptedName ? ` — ${row.clientAcceptedName}` : ""} · الإصدار ${row.specsVersion}`
      : `Accepted${row.clientAcceptedName ? ` — ${row.clientAcceptedName}` : ""} · version ${row.specsVersion}`
    : "";

  const acceptSuccessTemplate =
    locale === "ar"
      ? `تم الاعتماد · الإصدار ${row.specsVersion}`
      : `Accepted · version ${row.specsVersion}`;

  const gallery = row.gallery.filter((p) => p && p !== row.heroImagePath);
  if (row.sideImagePath && row.sideImagePath !== row.heroImagePath) {
    if (!gallery.includes(row.sideImagePath)) gallery.unshift(row.sideImagePath);
  }

  const vm = {
    titleMadeFor: madeFor,
    kicker: locale === "ar" ? "طلب صناعة خاص" : "Bespoke commission",
    leadLine:
      locale === "ar"
        ? "بطلبٍ منه واعتماده، صنعته ورشتنا."
        : "At his request and approval, crafted in our atelier.",
    orderReference: row.orderReference || row.modelNumber,
    approvedLabel: locale === "ar" ? "تاريخ الاعتماد" : "Approved",
    deliveryLabel: locale === "ar" ? "التسليم المتوقع" : "Expected delivery",
    approvedValue: fmtDate(row.approvedAt, locale),
    deliveryValue: fmtDeliveryEta(row.deliveryEtaAt, locale),
    briefTitle: locale === "ar" ? "ما طلبتَه" : "What you asked for",
    briefLead:
      locale === "ar"
        ? "ملخص ما اعتمدتَه مع الورشة لهذا العود."
        : "A short record of what you approved with the atelier for this oud.",
    requestedItems: row.requestedItems,
    workshopNote: pick(locale, row.workshopNoteAr, row.workshopNoteEn),
    craftsmanSign: craftsman
      ? locale === "ar"
        ? `الأسطى ${craftsman}`
        : `Master ${craftsman}`
      : "",
    anatomyTitle: locale === "ar" ? "عودك" : "Your oud",
    anatomyLead:
      locale === "ar"
        ? "تشريح تفاعلي بمقاسات طلبك — بالنقر والسحب، دون تمرير الصفحة."
        : "Interactive anatomy from your measures — click and drag, no scroll scrubbing.",
    specsTitle: locale === "ar" ? "المواصفات المعتمدة" : "Approved specifications",
    specsLead:
      locale === "ar"
        ? "ورقة فنية بما اعتمدتَه: المقاسات والأخشاب والتفاصيل."
        : "A technical sheet of what you approved: measures, woods, and details.",
    specsVersionLabel:
      locale === "ar"
        ? `إصدار المواصفات ${row.specsVersion}`
        : `Specs version ${row.specsVersion}`,
    facePendingLabel: locale === "ar" ? "قيد التأكيد" : "Pending confirmation",
    journeyTitle: locale === "ar" ? "رحلة الصنع" : "Build journey",
    journeyLead:
      locale === "ar"
        ? "مراحل الورشة من الاعتماد إلى التسليم."
        : "Atelier stages from approval to delivery.",
    journey: row.journey.map((j) => ({
      ...j,
      etaAt: j.etaAt
        ? (() => {
            const d = new Date(j.etaAt);
            return Number.isNaN(d.getTime()) ? j.etaAt : fmtDate(d, locale);
          })()
        : null,
    })),
    agreementTitle: locale === "ar" ? "الاتفاق" : "Agreement",
    agreementLead:
      locale === "ar"
        ? "السعر والشروط كما اتُفق عليها لهذا الطلب الخاص."
        : "Price and terms as agreed for this private commission.",
    priceLabel,
    priceCaption: locale === "ar" ? "السعر المتفق عليه" : "Agreed price",
    paymentTerms: pick(locale, row.paymentTermsAr, row.paymentTermsEn),
    deliveryTerms: pick(locale, row.deliveryTermsAr, row.deliveryTermsEn),
    agreementBody: pick(locale, row.agreementAr, row.agreementEn),
    returnsHref: locale === "ar" ? "/ar/returns" : "/en/returns",
    returnsLinkLabel: locale === "ar" ? "سياسة الإرجاع" : "Returns policy",
    legalReviewFlag:
      locale === "ar" ? "للمراجعة القانونية" : "For legal review",
    acceptTitle: locale === "ar" ? "اعتماد العميل" : "Client acceptance",
    acceptLead:
      locale === "ar"
        ? "باعتمادك تؤكد مواصفات هذا الإصدار."
        : "By accepting you confirm this specs version.",
    acceptNamePlaceholder: locale === "ar" ? "الاسم (اختياري)" : "Name (optional)",
    acceptButton: locale === "ar" ? "أعتمد هذه المواصفات" : "I accept these specs",
    acceptedBanner,
    acceptSuccessTemplate,
    ctaWhatsApp:
      locale === "ar"
        ? `متابعة طلب ${row.orderReference || modelName}`
        : `Continue ${row.orderReference || modelName}`,
    whatsappHref,
    thanks: craftsman
      ? pick(locale, row.thanksAr, row.thanksEn) ||
        (locale === "ar"
          ? `شكراً لثقتك — ${craftsman}`
          : `Thank you — ${craftsman}`)
      : pick(locale, row.thanksAr, row.thanksEn),
    sealLabel: pick(locale, row.sealTextAr, row.sealTextEn) || "RARE OUD",
    pendingWood: row.faceWoodPending,
    partNotes: row.partNotes,
    heroPath: row.heroImagePath,
    gallery,
    isPreview,
  };

  return (
    <AtelierPageView
      locale={locale}
      rtl={rtl}
      token={token}
      vm={vm}
      piece={piece}
      copy={copy}
    />
  );
}
