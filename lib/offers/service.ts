import { prisma } from "@/lib/db/prisma";
import { slugifyLatin } from "@/lib/catalog/slug";
import type { PublicOfferStatus } from "@/lib/deals/constants";
import type { OfferAudience, OfferFrame } from "@/lib/offers/gallery";
import { offerSlugCandidate } from "@/lib/offers/slug";
import { offerTemplateOf, type OfferTemplate } from "@/lib/offers/templates";
import { offerWindowWhere } from "@/lib/offers/window";
import { STOREFRONT_OFFER_EXCLUDE } from "@/lib/offers/fixtures";
import { publicInStockWhere, traderInStockWhere } from "@/lib/offers/sold-out";

export type UpsertPublicOfferInput = {
  /** Ignored on update. On create, a passed value is uniquified; otherwise the title is used. */
  slug?: string;
  titleAr?: string;
  titleEn?: string;
  summaryAr?: string;
  summaryEn?: string;
  imagePath?: string | null;
  imagePlate?: boolean;
  gallery?: OfferFrame[];
  audience?: OfferAudience;
  dealProposalId?: string | null;
  productId?: string | null;
  sortOrder?: number;
  template?: OfferTemplate;
  startsAt?: Date | null;
  endsAt?: Date | null;
  badgeAr?: string;
  badgeEn?: string;
  highlightsAr?: string;
  highlightsEn?: string;
  imageAltAr?: string;
  imageAltEn?: string;
  countdown?: boolean;
  /** Hide the offer when the linked piece runs out (see lib/offers/sold-out.ts). */
  endsWhenSoldOut?: boolean;
  /** Wholesale unit price for traders; null clears it. Undefined keeps the stored value. */
  traderPrice?: number | null;
  traderCurrency?: string | null;
};

/** Never sent to the public store: the wholesale price is for signed-in traders only. */
const TRADER_ONLY = { traderPrice: true, traderCurrency: true } as const;

/** Look, window and extra words, shared by create and update. Undefined keeps the stored value. */
type PresentationData = {
  traderPrice?: number | null;
  traderCurrency?: string | null;
  template?: OfferTemplate;
  startsAt?: Date | null;
  endsAt?: Date | null;
  countdown?: boolean;
  endsWhenSoldOut?: boolean;
  badgeAr?: string;
  badgeEn?: string;
  highlightsAr?: string;
  highlightsEn?: string;
  imageAltAr?: string;
  imageAltEn?: string;
};

function presentationData(input: UpsertPublicOfferInput): PresentationData {
  const text = (v: string | undefined) => (v === undefined ? undefined : v.trim());
  const data: PresentationData = {
    ...(input.template !== undefined ? { template: offerTemplateOf(input.template) } : {}),
    ...(input.startsAt !== undefined ? { startsAt: input.startsAt } : {}),
    ...(input.endsAt !== undefined ? { endsAt: input.endsAt } : {}),
    ...(input.countdown !== undefined ? { countdown: input.countdown } : {}),
    ...(input.endsWhenSoldOut !== undefined ? { endsWhenSoldOut: input.endsWhenSoldOut } : {}),
    ...(input.traderPrice !== undefined
      ? {
          traderPrice: input.traderPrice,
          traderCurrency: input.traderPrice === null ? null : (input.traderCurrency ?? "USD"),
        }
      : {}),
  };
  for (const key of [
    "badgeAr",
    "badgeEn",
    "highlightsAr",
    "highlightsEn",
    "imageAltAr",
    "imageAltEn",
  ] as const) {
    const v = text(input[key]);
    if (v !== undefined) data[key] = v;
  }
  return data;
}

function assertWindow(startsAt?: Date | null, endsAt?: Date | null) {
  if (startsAt && endsAt && endsAt.getTime() <= startsAt.getTime()) {
    throw new Error("OFFER_WINDOW_ORDER");
  }
}

const PUBLIC_AUDIENCE = ["public", "both"] as const;
const TRADER_AUDIENCE = ["trader", "both"] as const;

async function ensureUniqueOfferSlug(base: string): Promise<string> {
  const root = slugifyLatin(base) || "offer";
  for (let i = 0; i < 50; i++) {
    const candidate = (i === 0 ? root : `${root}-${i + 1}`).slice(0, 80);
    const clash = await prisma.publicCuratedOffer.findUnique({
      where: { slug: candidate },
      select: { id: true },
    });
    if (!clash) return candidate;
  }
  return `${root}-${Date.now().toString(36)}`.slice(0, 80);
}

export async function createPublicCuratedOffer(input: UpsertPublicOfferInput) {
  const requested = slugifyLatin(input.slug ?? "");
  const fromTitle = offerSlugCandidate(input.titleAr ?? "", input.titleEn ?? "");
  const slug = await ensureUniqueOfferSlug(requested || fromTitle);

  if (input.dealProposalId) {
    const deal = await prisma.dealProposal.findUnique({
      where: { id: input.dealProposalId },
    });
    if (!deal) throw new Error("DEAL_NOT_FOUND");
  }
  if (input.productId) {
    const product = await prisma.product.findUnique({
      where: { id: input.productId },
    });
    if (!product) throw new Error("PRODUCT_NOT_FOUND");
  }
  assertWindow(input.startsAt, input.endsAt);

  return prisma.publicCuratedOffer.create({
    data: {
      slug,
      titleAr: input.titleAr?.trim() || "",
      titleEn: input.titleEn?.trim() || "",
      summaryAr: input.summaryAr?.trim() || "",
      summaryEn: input.summaryEn?.trim() || "",
      imagePath: input.imagePath?.trim() || null,
      imagePlate: input.imagePlate === true,
      gallery: input.gallery ?? [],
      audience: input.audience ?? "both",
      dealProposalId: input.dealProposalId || null,
      productId: input.productId || null,
      sortOrder: input.sortOrder ?? 0,
      status: "draft",
      ...presentationData(input),
    },
  });
}

export async function updatePublicCuratedOffer(
  id: string,
  input: UpsertPublicOfferInput
) {
  const current = await prisma.publicCuratedOffer.findUnique({
    where: { id },
    select: { status: true, startsAt: true, endsAt: true },
  });
  if (!current) throw new Error("OFFER_NOT_FOUND");
  // A published offer keeps the words a customer needs; publishing checks the same.
  if (current.status === "published") {
    if (!input.titleAr?.trim()) throw new Error("PUBLISH_NEEDS_TITLE_AR");
    if (!input.summaryAr?.trim()) throw new Error("PUBLISH_NEEDS_SUMMARY_AR");
  }
  assertWindow(
    input.startsAt !== undefined ? input.startsAt : current.startsAt,
    input.endsAt !== undefined ? input.endsAt : current.endsAt
  );
  return prisma.publicCuratedOffer.update({
    where: { id },
    data: {
      titleAr: input.titleAr?.trim() || "",
      titleEn: input.titleEn?.trim() || "",
      summaryAr: input.summaryAr?.trim() || "",
      summaryEn: input.summaryEn?.trim() || "",
      ...(input.imagePath !== undefined
        ? { imagePath: input.imagePath?.trim() || null }
        : {}),
      ...(input.imagePlate !== undefined ? { imagePlate: input.imagePlate } : {}),
      ...(input.gallery !== undefined ? { gallery: input.gallery } : {}),
      ...(input.audience !== undefined ? { audience: input.audience } : {}),
      dealProposalId: input.dealProposalId || null,
      productId: input.productId || null,
      sortOrder: input.sortOrder ?? 0,
      ...presentationData(input),
    },
  });
}

/**
 * Remove an offer for good. Nothing else points at an offer row (deal and
 * product links live on the offer itself), so this cannot orphan anything.
 * Uploaded pictures stay on disk.
 */
export async function deletePublicCuratedOffer(id: string) {
  const offer = await prisma.publicCuratedOffer.findUnique({
    where: { id },
    select: { id: true, slug: true, titleAr: true, titleEn: true, status: true },
  });
  if (!offer) throw new Error("OFFER_NOT_FOUND");
  await prisma.publicCuratedOffer.delete({ where: { id } });
  return offer;
}

export async function setPublicOfferStatus(
  id: string,
  status: PublicOfferStatus,
  opts?: { plateAck?: boolean }
) {
  if (status === "published") {
    const offer = await prisma.publicCuratedOffer.findUnique({
      where: { id },
      include: {
        dealProposal: { select: { id: true, status: true, reference: true } },
      },
    });
    if (!offer) throw new Error("OFFER_NOT_FOUND");
    if (!offer.titleAr.trim()) throw new Error("PUBLISH_NEEDS_TITLE_AR");
    if (!offer.summaryAr.trim()) throw new Error("PUBLISH_NEEDS_SUMMARY_AR");
    const extraFrames = Array.isArray(offer.gallery) ? offer.gallery.length : 0;
    if (!offer.productId && !offer.imagePath && extraFrames === 0 && !opts?.plateAck) {
      throw new Error("PUBLISH_NEEDS_PRODUCT_OR_PLATE");
    }
    // Publishing an offer whose end has passed would show nothing; say so instead.
    if (offer.endsAt && offer.endsAt.getTime() <= Date.now()) {
      throw new Error("PUBLISH_ENDED");
    }
    // 3.7 — linked trader deal must be accepted before storefront publish.
    // The payment-first flow moves a deal accepted → awaiting_payment →
    // payment_confirmed in one step (it no longer rests at a literal
    // "accepted" status), so every post-acceptance state is allowed here.
    if (offer.dealProposalId) {
      const okStatuses = ["accepted", "awaiting_payment", "payment_confirmed"];
      if (
        !offer.dealProposal ||
        !okStatuses.includes(offer.dealProposal.status)
      ) {
        throw new Error("PUBLISH_NEEDS_ACCEPTED_DEAL");
      }
    }
  }

  return prisma.publicCuratedOffer.update({
    where: { id },
    data: {
      status,
      publishedAt: status === "published" ? new Date() : null,
    },
  });
}

export async function listPublishedPublicOffers() {
  return prisma.publicCuratedOffer.findMany({
    omit: TRADER_ONLY,
    where: {
      status: "published",
      audience: { in: [...PUBLIC_AUDIENCE] },
      NOT: STOREFRONT_OFFER_EXCLUDE,
      AND: [...offerWindowWhere().AND, publicInStockWhere()],
    },
    orderBy: [{ sortOrder: "asc" }, { publishedAt: "desc" }],
    include: {
      product: {
        select: {
          id: true,
          slug: true,
          nameAr: true,
          nameEn: true,
          currency: true,
          retailPrice: true,
          category: { select: { slug: true, nameAr: true, nameEn: true } },
          images: {
            orderBy: { sortOrder: "asc" },
            take: 1,
            select: { path: true },
          },
        },
      },
    },
  });
}

export async function listPublishedTraderOffers() {
  return prisma.publicCuratedOffer.findMany({
    where: {
      status: "published",
      audience: { in: [...TRADER_AUDIENCE] },
      NOT: STOREFRONT_OFFER_EXCLUDE,
      AND: [...offerWindowWhere().AND, traderInStockWhere()],
    },
    orderBy: [{ sortOrder: "asc" }, { publishedAt: "desc" }],
    include: {
      product: {
        select: {
          id: true,
          slug: true,
          nameAr: true,
          nameEn: true,
          currency: true,
          retailPrice: true,
          category: { select: { slug: true, nameAr: true, nameEn: true } },
          images: {
            orderBy: { sortOrder: "asc" },
            take: 1,
            select: { path: true },
          },
        },
      },
    },
  });
}

export async function getPublishedPublicOfferBySlug(slug: string) {
  const offer = await prisma.publicCuratedOffer.findFirst({
    omit: TRADER_ONLY,
    where: {
      slug,
      status: "published",
      audience: { in: [...PUBLIC_AUDIENCE] },
      NOT: STOREFRONT_OFFER_EXCLUDE,
      AND: [...offerWindowWhere().AND, publicInStockWhere()],
    },
    include: {
      product: {
        select: {
          id: true,
          slug: true,
          nameAr: true,
          nameEn: true,
          descriptionAr: true,
          descriptionEn: true,
          currency: true,
          retailPrice: true,
          category: { select: { slug: true, nameAr: true, nameEn: true } },
          images: {
            orderBy: { sortOrder: "asc" },
            take: 1,
            select: { path: true },
          },
        },
      },
    },
  });
  return offer;
}

export async function getPublishedTraderOfferBySlug(slug: string) {
  return prisma.publicCuratedOffer.findFirst({
    where: {
      slug,
      status: "published",
      audience: { in: [...TRADER_AUDIENCE] },
      NOT: STOREFRONT_OFFER_EXCLUDE,
      AND: [...offerWindowWhere().AND, traderInStockWhere()],
    },
    include: {
      product: {
        select: {
          id: true,
          slug: true,
          nameAr: true,
          nameEn: true,
          descriptionAr: true,
          descriptionEn: true,
          currency: true,
          retailPrice: true,
          category: { select: { slug: true, nameAr: true, nameEn: true } },
          images: {
            orderBy: { sortOrder: "asc" },
            take: 1,
            select: { path: true },
          },
        },
      },
    },
  });
}

export async function listPublicOffersForAdmin() {
  return prisma.publicCuratedOffer.findMany({
    orderBy: [{ sortOrder: "asc" }, { updatedAt: "desc" }],
    include: {
      dealProposal: { select: { id: true, reference: true, title: true } },
      product: {
        select: {
          id: true,
          slug: true,
          nameEn: true,
          stockQuantity: true,
          stockOffer: true,
          wholesaleFromOffer: true,
          images: { orderBy: { sortOrder: "asc" }, take: 1, select: { path: true } },
        },
      },
    },
  });
}
