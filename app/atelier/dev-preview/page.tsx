import { notFound } from "next/navigation";
import { AtelierPageView } from "@/components/atelier/atelier-page-view";
import { ATHEER_CHAMP_COPY, ATHEER_CHAMP_SPECS } from "@/lib/atelier/defaults";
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
export default async function AtelierDevPreviewPage() {
  if (process.env.NODE_ENV === "production") notFound();

  const { dict } = await getRequestDictionary();
  const locale = "ar" as const;
  const copy = pieceCopy(locale);
  const oudCopy = dict.product.oudSpecs;
  const specsRaw: OudSpecs = { ...ATHEER_CHAMP_SPECS, modelWood: undefined };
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

  const vm = {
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
    anatomyLead: "تشريح تفاعلي بمقاسات طلبك — اختر جزءاً واسحب لتدير العود.",
    specsTitle: "المواصفات المعتمدة",
    specsLead: "ورقة فنية بما اعتمدتَه: المقاسات والأخشاب والتفاصيل.",
    specsVersionLabel: "إصدار المواصفات 1",
    facePendingLabel: "قيد التأكيد",
    journeyTitle: "رحلة الصنع",
    journeyLead: "مراحل الورشة من الاعتماد حتى اكتمال القطعة.",
    journey: defaultJourneyStages(),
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
