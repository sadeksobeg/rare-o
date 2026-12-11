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
import { getRequestDictionary } from "@/lib/i18n/server";
import { getAdminRole } from "@/lib/staff/roles";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "طلب صناعة خاص — RARE OUD",
  robots: { index: false, follow: false, nocache: true },
};

function fmtDate(d: Date | null): string {
  if (!d) return "—";
  return new Intl.DateTimeFormat("ar", {
    year: "numeric",
    month: "long",
    day: "numeric",
  }).format(d);
}

function pickAr(ar: string, en: string) {
  return ar.trim() || en.trim();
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

/** Private atelier dossier — Arabic only for the client surface. */
export default async function AtelierPublicPage({
  params,
  searchParams,
}: {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ preview?: string }>;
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

  const { dict } = await getRequestDictionary();
  const locale = "ar" as const;
  const { piece, copy } = await buildAtelierPiece(row, locale, dict);

  const title = (row.clientTitleAr || "السيد").trim();
  const name = (row.clientNameAr || row.clientName || "").trim();
  const titleLead = "صُنع خصيصاً";
  const titleNameClean =
    title === "السيد" || title === "سيد"
      ? `للسيد ${name}`.trim()
      : `${title} ${name}`.trim();

  const craftsman = pickAr(row.craftsmanNameAr, row.craftsmanNameEn);

  const priceAmount = new Intl.NumberFormat("ar", {
    maximumFractionDigits: 0,
  }).format(row.priceUsd);
  const priceLabel = `${priceAmount} $`;

  const accepted =
    Boolean(row.clientAcceptedAt) &&
    row.clientAcceptedSpecsVersion === row.specsVersion;

  const acceptedBanner = accepted
    ? `تم التأكيد${row.clientAcceptedName ? ` — ${row.clientAcceptedName}` : ""} · الإصدار ${row.specsVersion}`
    : "";

  const gallery = row.gallery.filter((p) => p && p !== row.heroImagePath);
  if (row.sideImagePath && row.sideImagePath !== row.heroImagePath) {
    if (!gallery.includes(row.sideImagePath)) gallery.unshift(row.sideImagePath);
  }

  const done = row.journey.filter((j) => j.status === "done").length;
  const active = row.journey.some((j) => j.status === "active") ? 0.5 : 0;
  const journeyPct = row.journey.length
    ? Math.round(((done + active) / row.journey.length) * 100)
    : 0;
  const daysLeft = row.deliveryEtaAt
    ? Math.ceil((row.deliveryEtaAt.getTime() - Date.now()) / 86_400_000)
    : null;
  const daysFmt = (n: number) => new Intl.NumberFormat("ar").format(n);

  const vm = {
    look: row.themeKey,
    deliveryLabel: "التسليم المتوقع",
    deliveryValue: row.deliveryEtaAt ? fmtDate(row.deliveryEtaAt) : "",
    deliveryHint:
      daysLeft === null
        ? ""
        : daysLeft > 0
          ? `بعد ${daysFmt(daysLeft)} يوماً تقريباً`
          : "في موعده الآن",
    deliveryTerms: pickAr(row.deliveryTermsAr, row.deliveryTermsEn),
    journeyPct,
    journeyPctLabel: `اكتمل ${daysFmt(journeyPct)}٪ من رحلة الصنع`,
    titleLead,
    titleName: titleNameClean,
    kicker: "طلب صناعة خاص",
    leadLine: "بطلبٍ منه واعتماده، تصنعه ورشتنا.",
    orderReference: row.orderReference || row.modelNumber,
    approvedLabel: "تاريخ الاعتماد",
    workshopCraftLabel: "تصنعه ورشتنا",
    approvedValue: fmtDate(row.approvedAt),
    briefTitle: "ما طلبتَه",
    briefLead: "ملخص ما اعتمدتَه مع الورشة لهذا العود.",
    requestedItems: row.requestedItems,
    workshopNote: pickAr(row.workshopNoteAr, row.workshopNoteEn),
    craftsmanSign: craftsman ? `الأسطى ${craftsman}` : "",
    anatomyTitle: "عودك",
    anatomyLead: "مقاسات عودك كما اعتمدتَها — اختر جزءاً لاستكشافه.",
    specsTitle: "المواصفات المعتمدة",
    specsLead: "المقاسات والأخشاب والتفاصيل كما اتُفق عليها.",
    specsVersionLabel: `إصدار المواصفات ${row.specsVersion}`,
    facePendingLabel: "قيد التأكيد",
    journeyTitle: "رحلة الصنع",
    journeyLead: "مراحل الورشة من الاعتماد حتى اكتمال القطعة.",
    journey: row.journey.map((j) => ({
      ...j,
      etaAt: j.etaAt
        ? (() => {
            const d = new Date(j.etaAt);
            return Number.isNaN(d.getTime()) ? j.etaAt : fmtDate(d);
          })()
        : null,
    })),
    agreementTitle: "الاتفاق",
    agreementLead: "السعر والشروط كما اتُفق عليها لهذا الطلب الخاص.",
    priceLabel,
    priceCaption: "السعر المتفق عليه",
    paymentTerms: pickAr(row.paymentTermsAr, row.paymentTermsEn),
    agreementBody: pickAr(row.agreementAr, row.agreementEn),
    confirmTitle: "تأكيد المواصفات",
    confirmLead: "بتأكيدك توثّق مواصفات هذا الإصدار.",
    confirmNamePlaceholder: "الاسم (اختياري)",
    confirmButton: "تأكيد",
    acceptedBanner,
    acceptSuccessTemplate: `تم التأكيد · الإصدار ${row.specsVersion}`,
    thanks: pickAr(row.thanksAr, row.thanksEn) || "شكراً لثقتك بورشتنا.",
    sealLabel: pickAr(row.sealTextAr, row.sealTextEn) || "ورشة RARE OUD",
    pendingWood: row.faceWoodPending,
    heroPath: row.heroImagePath,
    gallery,
    isPreview,
  };

  return (
    <AtelierPageView
      locale={locale}
      rtl
      token={token}
      vm={vm}
      piece={piece}
      copy={copy}
    />
  );
}
