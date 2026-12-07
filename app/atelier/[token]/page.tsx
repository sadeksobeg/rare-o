import type { Metadata } from "next";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { AtelierPageView } from "@/components/atelier/atelier-page-view";
import { buildAtelierPiece } from "@/lib/atelier/piece";
import { getLiveAtelierByToken } from "@/lib/atelier/service";
import { getWhatsAppNumberE164 } from "@/lib/config/contact";
import type { Locale } from "@/lib/i18n/config";
import { getRequestDictionary } from "@/lib/i18n/server";
import { resolveBusinessE164OrNull } from "@/lib/whatsapp/business-number";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "ورشة خاصة · Private atelier — RARE OUD",
  robots: { index: false, follow: false, nocache: true },
};

function localeFromSearch(raw: string | string[] | undefined, fallback: Locale): Locale {
  const v = Array.isArray(raw) ? raw[0] : raw;
  if (v === "en" || v === "ar") return v;
  return fallback;
}

export default async function AtelierPublicPage({
  params,
  searchParams,
}: {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ lang?: string }>;
}) {
  const { token } = await params;
  const sp = await searchParams;
  const row = await getLiveAtelierByToken(token);
  if (!row) notFound();

  const { dict, locale: cookieLocale } = await getRequestDictionary();
  const locale = localeFromSearch(sp.lang, cookieLocale);
  const rtl = locale === "ar";

  // Keep cookie locale aligned when ?lang= is used.
  const jar = await cookies();
  const cookieLang = jar.get("ro_locale")?.value;
  if (sp.lang && (sp.lang === "ar" || sp.lang === "en") && cookieLang !== sp.lang) {
    // Cookie writes belong in a server action / route; here we only render.
  }

  const { piece, copy } = await buildAtelierPiece(row, locale, dict);
  const modelName =
    locale === "ar"
      ? row.modelNameAr || row.modelNameEn
      : row.modelNameEn || row.modelNameAr;

  const digits =
    row.whatsappE164.replace(/[^\d]/g, "") ||
    (await resolveBusinessE164OrNull()) ||
    getWhatsAppNumberE164();
  const waText =
    locale === "ar"
      ? `مرحباً، بخصوص طلب الورشة ${modelName} (${row.modelNumber}).`
      : `Hello — regarding my atelier commission ${modelName} (${row.modelNumber}).`;
  const whatsappHref = digits
    ? `https://wa.me/${digits}?text=${encodeURIComponent(waText)}`
    : null;

  const priceLabel = new Intl.NumberFormat(locale === "ar" ? "ar" : "en-US", {
    style: "currency",
    currency: row.currency || "USD",
    maximumFractionDigits: 0,
  }).format(row.priceUsd);

  const vm = {
    clientName: row.clientName,
    modelName,
    modelNumber: row.modelNumber,
    headline:
      locale === "ar"
        ? row.headlineAr || row.headlineEn
        : row.headlineEn || row.headlineAr,
    lead: locale === "ar" ? row.leadAr || row.leadEn : row.leadEn || row.leadAr,
    workshopNote:
      locale === "ar"
        ? row.workshopNoteAr || row.workshopNoteEn
        : row.workshopNoteEn || row.workshopNoteAr,
    priceLabel,
    priceCaption: locale === "ar" ? "السعر المتفق عليه" : "Agreed price",
    greeting: row.clientName
      ? locale === "ar"
        ? `مرحباً ${row.clientName}`
        : `Hello, ${row.clientName}`
      : "",
    privateBadge: locale === "ar" ? "عرض خاص · غير منشور للعامة" : "Private · not public",
    storyTitle: locale === "ar" ? "قصّة هذا الطلب" : "This commission",
    galleryTitle: locale === "ar" ? "القطعة كما هي" : "The piece as it stands",
    galleryLead:
      locale === "ar"
        ? "صورتان مرجعيتان من الورشة — الوجه والجانب."
        : "Two workshop reference photographs — face and profile.",
    anatomyTitle: locale === "ar" ? "تشريح القطعة" : "Anatomy",
    anatomyLead:
      locale === "ar"
        ? "نموذج ثلاثي الأبعاد بمقاسات طلبك. حرّك الأجزاء واقرأ الخشب والمقاسات."
        : "A 3D model from your measures. Explore the parts, woods, and dimensions.",
    ctaTitle: locale === "ar" ? "متابعة الطلب" : "Continue your order",
    ctaLead:
      locale === "ar"
        ? `تواصل مع الورشة عبر واتساب لأي تعديل أو استفسار حول ${modelName}.`
        : `Message the atelier on WhatsApp for any change or question about ${modelName}.`,
    ctaWhatsApp:
      locale === "ar"
        ? `متابعة طلب ${modelName}`
        : `Continue ${modelName}`,
    whatsappHref,
    brand: "RARE OUD",
    faceCaption: locale === "ar" ? "الوجه" : "Face",
    sideCaption: locale === "ar" ? "الجانب" : "Profile",
    heroPath: row.heroImagePath,
    sidePath: row.sideImagePath,
  };

  return (
    <AtelierPageView
      locale={locale}
      rtl={rtl}
      vm={vm}
      piece={piece}
      copy={copy}
    />
  );
}
