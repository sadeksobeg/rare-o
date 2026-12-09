import { RequestForm } from "@/components/storefront/request-form";
import { PageBody, PageStage } from "@/components/storefront/page-stage";
import type { Metadata } from "next";
import { listAvailableAccessories } from "@/lib/catalog/service";
import { getPublishedPublicOfferBySlug } from "@/lib/offers/service";
import { getRequestDictionary } from "@/lib/i18n/server";
import { storefrontMetadata } from "@/lib/seo";
import { hasLabAccess } from "@/lib/coupons/lab";

export async function generateMetadata(): Promise<Metadata> {
  const { locale, dict } = await getRequestDictionary();
  return storefrontMetadata({
    locale,
    title: `${dict.request.title} — ${dict.brand}`,
    description: dict.request.handoffHint,
    path: "/request",
    noIndex: true,
  });
}

export default async function RequestPage({
  searchParams,
}: {
  searchParams: Promise<{ offer?: string }>;
}) {
  const { locale, dict } = await getRequestDictionary();
  const sp = await searchParams;
  let notesDefault = "";
  if (sp.offer) {
    const offer = await getPublishedPublicOfferBySlug(sp.offer);
    if (offer) {
      const title =
        locale === "ar"
          ? offer.titleAr || offer.titleEn
          : offer.titleEn || offer.titleAr;
      notesDefault =
        locale === "ar"
          ? `استفسار عن العرض: ${title}`
          : `Inquiry about offer: ${title}`;
    }
  }

  const accessoryRows = await listAvailableAccessories(8);
  // Coupons are still in the lab: only support and preview-pass holders see the field.
  const couponLab = await hasLabAccess().catch(() => false);
  const accessories = accessoryRows.map((p) => ({
    id: p.id,
    slug: p.slug,
    nameAr: p.nameAr,
    nameEn: p.nameEn,
    retailPrice: p.retailPrice != null ? Number(p.retailPrice) : null,
    compareAtPrice: p.compareAtPrice != null ? Number(p.compareAtPrice) : null,
    currency: p.currency,
    stockQuantity: p.stockQuantity,
    imagePath: p.images.find((i) => i.kind === "image")?.path ?? p.images[0]?.path ?? null,
  }));

  return (
    <div className="space-y-8 md:space-y-10">
      <PageStage
        locale={locale}
        mark="tune"
        level={2}
        eyebrow={dict.request.title}
        title={locale === "ar" ? "اضبط الكلمة الأولى." : "Tune the first word."}
        body={
          locale === "ar"
            ? "الاسم والهاتف يكفيان لنكمل على واتساب. إن كان السؤال عن عرض، فهو مذكور في الملاحظات."
            : "A name and a phone number are enough to continue on WhatsApp. If this is about an offer, it is already in the notes."
        }
      />
      <PageBody>
        <RequestForm
          couponLab={couponLab}
          locale={locale}
          notesDefault={notesDefault}
          accessories={accessories}
          priceCopy={{
            onRequest: dict.product.priceOnRequest,
            was: dict.product.priceWas,
            now: dict.product.priceNow,
            onSale: dict.product.onSale,
          }}
          labels={{
            title: dict.request.title,
            name: dict.request.name,
            phone: dict.request.phone,
            phonePlaceholder: dict.request.phonePlaceholder,
            phoneHelper: dict.request.phoneHelper,
            notes: dict.request.notes,
            country: dict.request.country,
            shippingNote: dict.request.shippingNote,
            submit: dict.request.submit,
            submitting: dict.request.submitting,
            success: dict.request.success,
            openWhatsApp: dict.request.openWhatsApp,
            opening: dict.request.opening,
            handoffHint: dict.request.handoffHint,
            messagePreview: dict.request.messagePreview,
            listEmpty: dict.request.listEmpty,
            privacyConsent: dict.request.privacyConsent,
            privacyLink: dict.request.privacyLink,
            successTitle: dict.request.successTitle,
            referenceLabel: dict.request.referenceLabel,
            copyReference: dict.request.copyReference,
            copyMessage: dict.request.copyMessage,
            copied: dict.request.copied,
            copyFailed: dict.request.copyFailed,
            nextStep: dict.request.nextStep,
            emptyTitle: dict.request.emptyTitle,
            emptyBody: dict.request.emptyBody,
            summaryTitle: dict.request.summaryTitle,
            backToCart: dict.request.backToCart,
            catalog: dict.nav.catalog,
            itemsCount: dict.cart.itemsCount,
          }}
        />
      </PageBody>
    </div>
  );
}
