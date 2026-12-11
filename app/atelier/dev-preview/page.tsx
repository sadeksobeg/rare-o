import { notFound } from "next/navigation";
import { AtelierPageView } from "@/components/atelier/atelier-page-view";
import {
  ATHEER_CHAMP_COPY,
  ATHEER_CHAMP_DELIVERY_ETA_ISO,
  ATHEER_CHAMP_SPECS,
} from "@/lib/atelier/defaults";
import { pickAtelierTheme } from "@/lib/atelier/service";
import { defaultJourneyStages } from "@/lib/atelier/types";
import { DEFAULT_DEPTH_ELLIPSE } from "@/lib/catalog/depth-field";
import { oudParams } from "@/lib/catalog/oud-geometry";
import {
  collectOudSpecItems,
  type OudSpecs,
} from "@/lib/catalog/oud-specs";
import type { Piece } from "@/lib/catalog/piece";
import { getRequestDictionary } from "@/lib/i18n/server";
import { pieceCopy } from "@/lib/storefront/piece-copy";

export const dynamic = "force-dynamic";

/**
 * Local visual review without DB — only in development.
 * Open: http://localhost:3000/atelier/dev-preview
 */
export default async function AtelierDevPreviewPage({
  searchParams,
}: {
  searchParams: Promise<{ look?: string }>;
}) {
  if (process.env.NODE_ENV === "production") notFound();
  const { look } = await searchParams;

  const { dict } = await getRequestDictionary();
  const locale = "ar" as const;
  const copy = pieceCopy(locale);
  const oudCopy = dict.product.oudSpecs;
  const specsRaw: OudSpecs = { ...ATHEER_CHAMP_SPECS };
  const specs = collectOudSpecItems(
    specsRaw,
    locale,
    oudCopy.mm,
    oudCopy.standardNeckYes,
    oudCopy.standardNeckNo,
    { fixed: oudCopy.bridgeMountFixed, floating: oudCopy.bridgeMountFloating }
  ).map((s) => ({ ...s, label: oudCopy[s.key] }));
  const oud = oudParams(specsRaw);
  oud.mark = {
    name: ATHEER_CHAMP_COPY.modelNameAr,
    number: ATHEER_CHAMP_COPY.modelNumber,
  };

  const piece: Piece = {
    id: "dev-preview",
    slug: "ro-ath-01",
    name: ATHEER_CHAMP_COPY.modelNameAr,
    modelName: ATHEER_CHAMP_COPY.modelNameAr,
    modelNumber: ATHEER_CHAMP_COPY.modelNumber,
    category: "طلب صناعة خاص",
    categorySlug: null,
    isOud: true,
    presentation: "brand_stage",
    views: [
      {
        path: ATHEER_CHAMP_COPY.heroImagePath,
        blurPath: null,
        alt: ATHEER_CHAMP_COPY.modelNameAr,
        label: "لقطة 1",
        note: null,
        tone: { width: 4, height: 5, edge: "#0d0910", light: false },
        ellipse: { ...DEFAULT_DEPTH_ELLIPSE },
        stageScale: 100,
      },
      {
        path: ATHEER_CHAMP_COPY.sideImagePath,
        blurPath: null,
        alt: ATHEER_CHAMP_COPY.modelNameAr,
        label: "لقطة 2",
        note: null,
        tone: { width: 4, height: 5, edge: "#0d0910", light: false },
        ellipse: { ...DEFAULT_DEPTH_ELLIPSE },
        stageScale: 100,
      },
    ],
    video: null,
    audio: null,
    description: ATHEER_CHAMP_COPY.workshopNoteAr,
    extras: [],
    specs,
    oud,
  };

  const journey = defaultJourneyStages().map((j, i) => ({
    ...j,
    status: (i < 2 ? "done" : i === 2 ? "active" : j.status) as typeof j.status,
  }));
  const vm = {
    look: pickAtelierTheme(look),
    deliveryLabel: "التسليم المتوقع",
    deliveryValue: new Intl.DateTimeFormat("ar", { year: "numeric", month: "long", day: "numeric" }).format(
      new Date(ATHEER_CHAMP_DELIVERY_ETA_ISO)
    ),
    deliveryHint: "بعد ٧٩ يوماً تقريباً",
    deliveryTerms: ATHEER_CHAMP_COPY.deliveryTermsAr,
    journeyPct: Math.round((2.5 / journey.length) * 100),
    journeyPctLabel: `اكتمل ${Math.round((2.5 / journey.length) * 100)}٪ من رحلة الصنع`,
    titleLead: "صُنع خصيصاً",
    titleName: `للسيد ${ATHEER_CHAMP_COPY.clientNameAr}`,
    kicker: "طلب صناعة خاص",
    leadLine: "بطلبٍ منه واعتماده، تصنعه ورشتنا.",
    orderReference: ATHEER_CHAMP_COPY.orderReference,
    approvedLabel: "تاريخ الاعتماد",
    workshopCraftLabel: "تصنعه ورشتنا",
    approvedValue: new Intl.DateTimeFormat("ar", {
      year: "numeric",
      month: "long",
      day: "numeric",
    }).format(new Date()),
    briefTitle: "ما طلبتَه",
    briefLead: "ملخص ما اعتمدتَه مع الورشة لهذا العود.",
    requestedItems: [...ATHEER_CHAMP_COPY.requestedItems],
    workshopNote: ATHEER_CHAMP_COPY.workshopNoteAr,
    craftsmanSign: "",
    anatomyTitle: "عودك",
    anatomyLead: "مقاسات عودك كما اعتمدتَها — اختر جزءاً لاستكشافه.",
    specsTitle: "المواصفات المعتمدة",
    specsLead: "المقاسات والأخشاب والتفاصيل كما اتُفق عليها.",
    specsVersionLabel: "إصدار المواصفات 1",
    facePendingLabel: "قيد التأكيد",
    journeyTitle: "رحلة الصنع",
    journeyLead: "مراحل الورشة من الاعتماد حتى اكتمال القطعة.",
    journey,
    agreementTitle: "الاتفاق",
    agreementLead: "السعر والشروط كما اتُفق عليها لهذا الطلب الخاص.",
    priceLabel: `${new Intl.NumberFormat("ar", { maximumFractionDigits: 0 }).format(ATHEER_CHAMP_COPY.priceUsd)} $`,
    priceCaption: "السعر المتفق عليه",
    paymentTerms: ATHEER_CHAMP_COPY.paymentTermsAr,
    agreementBody: ATHEER_CHAMP_COPY.agreementAr,
    confirmTitle: "تأكيد المواصفات",
    confirmLead: "بتأكيدك توثّق مواصفات هذا الإصدار.",
    confirmNamePlaceholder: "الاسم (اختياري)",
    confirmButton: "تأكيد",
    acceptedBanner: "",
    acceptSuccessTemplate: "تم التأكيد · الإصدار 1",
    thanks: ATHEER_CHAMP_COPY.thanksAr,
    sealLabel: ATHEER_CHAMP_COPY.sealTextAr,
    pendingWood: true,
    heroPath: ATHEER_CHAMP_COPY.heroImagePath,
    gallery: [ATHEER_CHAMP_COPY.sideImagePath],
    isPreview: true,
  };

  return (
    <AtelierPageView
      locale={locale}
      rtl
      token="dev-preview"
      vm={vm}
      piece={piece}
      copy={copy}
    />
  );
}
