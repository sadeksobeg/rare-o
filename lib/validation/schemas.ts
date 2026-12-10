import { OFFER_TEMPLATES } from "@/lib/offers/templates";
import {
  FULL_NAME_MESSAGE,
  PHONE_MESSAGE,
  isFullName,
  isValidPhone,
} from "@/lib/validation/customer-identity";
import { z } from "zod";
import {
  PRODUCT_AVAILABILITIES,
  PRODUCT_SHIPPING_CLASSES,
  PRODUCT_STATUSES,
} from "@/lib/catalog/constants";
import { parseOudSpecs } from "@/lib/catalog/oud-specs";
import { isCurrencyCode } from "@/lib/catalog/currency";
import {
  RETAIL_REQUEST_CREATE_STATUSES,
  RETAIL_REQUEST_STATUSES,
} from "@/lib/retail-request/constants";
import {
  DEAL_KINDS,
  OPEN_DEAL_NEGOTIATION_ACTIONS,
  PUBLIC_OFFER_STATUSES,
} from "@/lib/deals/constants";
import {
  WHOLESALE_QTY_TECHNICAL_MAX,
  WHOLESALE_REQUEST_MODES,
  WHOLESALE_STATUSES,
} from "@/lib/wholesale/constants";

export const productUpsertSchema = z.object({
  /** Empty on create — server generates a unique protected slug. */
  slug: z
    .string()
    .trim()
    .max(120)
    .default("")
    .refine(
      (v) => v === "" || /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(v),
      "Invalid slug"
    ),
  nameAr: z.string().max(200).default(""),
  nameEn: z.string().max(200).default(""),
  modelNameAr: z.string().max(120).default(""),
  modelNameEn: z.string().max(120).default(""),
  modelNumber: z.string().max(40).default(""),
  descriptionAr: z.string().max(10000).default(""),
  descriptionEn: z.string().max(10000).default(""),
  specsTextAr: z.string().max(10000).default(""),
  specsTextEn: z.string().max(10000).default(""),
  oudSpecs: z
    .unknown()
    .optional()
    .transform((value) => parseOudSpecs(value)),
  categoryId: z.string().min(1),
  /** Empty = price on request (D28b); must pair with currency */
  retailPrice: z
    .union([z.literal(""), z.coerce.number().nonnegative()])
    .transform((v) => (v === "" || v === undefined ? null : v)),
  compareAtPrice: z
    .union([z.literal(""), z.coerce.number().nonnegative()])
    .optional()
    .transform((v) => (v === "" || v === undefined ? null : v)),
  currency: z
    .string()
    .trim()
    .transform((v) => {
      const c = v.toUpperCase();
      return c === "" ? null : c;
    }),
  status: z.enum(PRODUCT_STATUSES),
  availability: z.enum(PRODUCT_AVAILABILITIES),
  /** Empty = stock not tracked (unlimited). */
  stockQuantity: z
    .union([z.literal(""), z.coerce.number().int().min(0).max(1000000)])
    .optional()
    .transform((v) => (v === "" || v === undefined ? null : v)),
  lowStockThreshold: z.coerce.number().int().min(0).max(100000).default(3),
  wholesaleEligible: z.coerce.boolean().default(false),
  returnsExcluded: z.coerce.boolean().default(false),
  returnCustomWindowDays: z
    .union([z.literal(""), z.null(), z.coerce.number().int().min(0).max(365)])
    .optional()
    .transform((v) => (v === "" || v === undefined ? null : v)),
  badgeNew: z.coerce.boolean().default(false),
  badgeFeatured: z.coerce.boolean().default(false),
  badgeSale: z.coerce.boolean().default(false),
  weightKg: z
    .union([z.literal(""), z.coerce.number().positive().max(500)])
    .optional()
    .transform((v) => (v === "" || v === undefined ? null : v)),
  shippingClass: z.enum(PRODUCT_SHIPPING_CLASSES).default("other"),
  /** "" default cover | brand_stage cut-out plate | depth_field blur ellipse */
  mediaPresentation: z
    .enum(["", "brand_stage", "depth_field"])
    .default("brand_stage"),
  /** false hides oud specs, measures, and the anatomy model. true keeps them. */
  showOudAnatomy: z.boolean().default(true),
}).superRefine((data, ctx) => {
  const hasPrice = data.retailPrice != null;
  const hasCurrency = !!data.currency;
  if (hasPrice !== hasCurrency) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: "retailPrice and currency must both be set or both empty",
      path: hasPrice ? ["currency"] : ["retailPrice"],
    });
  }
  if (data.currency && !isCurrencyCode(data.currency)) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: "Currency must be a short uppercase code",
      path: ["currency"],
    });
  }
  // Catalog card shows model name · number — at least one mark is required
  // (name in either locale, or the number, or both).
  const hasModelName =
    data.modelNameAr.trim().length > 0 || data.modelNameEn.trim().length > 0;
  const hasModelNumber = data.modelNumber.trim().length > 0;
  if (!hasModelName && !hasModelNumber) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: "MODEL_MARK_REQUIRED",
      path: ["modelNumber"],
    });
  }
});

const PROMO_TONES = ["ink", "plum", "sand"] as const;
export const PROMO_AUDIENCES = ["public", "trader", "both"] as const;
export const PROMO_THEMES = ["", "christmas", "ramadan", "eid", "newyear", "blackfriday", "winter", "launch"] as const;
export const PROMO_LAYOUTS = ["split", "full", "center"] as const;
const PROMO_STATUSES = ["draft", "published"] as const;

export const promoBandUpsertSchema = z
  .object({
    slug: z
      .string()
      .trim()
      .min(1)
      .max(120)
      .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Invalid slug"),
    titleAr: z.string().max(200).default(""),
    titleEn: z.string().max(200).default(""),
    bodyAr: z.string().max(2000).default(""),
    bodyEn: z.string().max(2000).default(""),
    ctaLabelAr: z.string().max(80).default(""),
    ctaLabelEn: z.string().max(80).default(""),
    href: z
      .string()
      .trim()
      .min(1)
      .max(200)
      .regex(/^\/[a-zA-Z0-9/_-]*$/, "Href must be an internal path starting with /"),
    tone: z.enum(PROMO_TONES).default("ink"),
    imagePath: z
      .string()
      .trim()
      .max(300)
      .optional()
      .transform((v) => (v ? v : null))
      .refine(
        (v) => v == null || v.startsWith("/uploads/promos/"),
        "Promo image must live under /uploads/promos/"
      ),
    sortOrder: z.coerce.number().int().min(0).max(999).default(0),
    status: z.enum(PROMO_STATUSES).default("draft"),
    audience: z.enum(PROMO_AUDIENCES).default("public"),
    theme: z.enum(PROMO_THEMES).default(""),
    layout: z.enum(PROMO_LAYOUTS).default("split"),
    eyebrowAr: z.string().max(80).default(""),
    eyebrowEn: z.string().max(80).default(""),
    countdown: z
      .union([z.boolean(), z.string()])
      .optional()
      .transform((v) => v === true || v === "on" || v === "true" || v === "1"),
    startsAt: z
      .string()
      .optional()
      .transform((v) => {
        if (!v?.trim()) return null;
        const d = new Date(v);
        return Number.isNaN(d.getTime()) ? null : d;
      }),
    endsAt: z
      .string()
      .optional()
      .transform((v) => {
        if (!v?.trim()) return null;
        const d = new Date(v);
        return Number.isNaN(d.getTime()) ? null : d;
      }),
  })
  .refine(
    (v) => !v.startsAt || !v.endsAt || v.endsAt >= v.startsAt,
    { message: "endsAt must be after startsAt", path: ["endsAt"] }
  );

export type PromoBandUpsertInput = z.infer<typeof promoBandUpsertSchema>;

export const categoryLabelUpdateSchema = z.object({
  id: z.string().min(1),
  nameAr: z.string().trim().min(1).max(120),
  nameEn: z.string().trim().min(1).max(120),
  sortOrder: z.coerce.number().int().min(0).max(100),
});

export const categoryCreateSchema = z.object({
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .min(2)
    .max(80)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  nameAr: z.string().trim().min(1).max(120),
  nameEn: z.string().trim().min(1).max(120),
  sortOrder: z.coerce.number().int().min(0).max(100),
});

export const cartLineSchema = z.object({
  productId: z.string().min(1),
  quantity: z.coerce.number().int().min(1).max(99),
});

export const retailRequestCreateSchema = z
  .object({
  locale: z.enum(["ar", "en"]),
  customerName: z.string().trim().min(1).max(120),
  customerPhone: z.string().trim().min(5).max(40),
  customerNotes: z.string().trim().max(2000).optional().default(""),
  destinationCountry: z.string().trim().min(2).max(80),
  /** Country or Syria-governorate code into lib/shipping/rates.ts */
  destinationCode: z.string().trim().max(40).nullable().optional(),
  destinationArea: z.string().trim().max(120).optional(),
  shippingMethodCode: z.string().trim().max(40).nullable().optional(),
  shippingMethodLabel: z.string().trim().max(120).nullable().optional(),
  /** Customer WhatsApp shipping updates — omit/false when unchecked. */
  whatsappShippingOptIn: z.boolean().optional(),
  /** When true, destination/weight needs a manual quote (no public methods). */
  shippingInquiry: z.boolean().optional(),
  lines: z.array(cartLineSchema).min(1),
  status: z.enum(RETAIL_REQUEST_CREATE_STATUSES).default("ready_for_handoff"),
  /** Client-generated UUID — duplicate submits return the same request */
  idempotencyKey: z.string().uuid().optional(),
  /** Coupon code; honoured only in the coupons lab until launch (app/actions.ts). */
  couponCode: z.string().trim().max(24).optional(),
})
  .superRefine((val, ctx) => {
    if (!isFullName(val.customerName)) {
      ctx.addIssue({
        code: "custom",
        path: ["customerName"],
        message: FULL_NAME_MESSAGE[val.locale],
      });
    }
    if (!isValidPhone(val.customerPhone)) {
      ctx.addIssue({
        code: "custom",
        path: ["customerPhone"],
        message: PHONE_MESSAGE[val.locale],
      });
    }
    // International destinations: area holds "address · postal"; notes may carry Email.
    const code = (val.destinationCode || "").trim().toLowerCase();
    const looksIntl =
      Boolean(code) &&
      !code.includes("-") &&
      code.length === 2;
    if (looksIntl) {
      if (!val.destinationArea?.trim()) {
        ctx.addIssue({
          code: "custom",
          path: ["destinationArea"],
          message:
            val.locale === "ar"
              ? "العنوان التفصيلي والرمز البريدي مطلوبان للشحن الدولي"
              : "Detailed address and postal code are required for international shipping",
        });
      }
      const notes = val.customerNotes || "";
      if (!/Email:\s*\S+@\S+/i.test(notes)) {
        ctx.addIssue({
          code: "custom",
          path: ["customerNotes"],
          message:
            val.locale === "ar"
              ? "البريد الإلكتروني مطلوب للشحن الدولي"
              : "Email is required for international shipping",
        });
      }
    }
  });



export const retailRequestTransitionSchema = z.object({
  requestId: z.string().min(1),
  toStatus: z.enum(RETAIL_REQUEST_STATUSES),
  note: z.string().trim().max(500).optional().default(""),
});

export const retailRequestIdSchema = z.object({
  requestId: z.string().min(1),
});

export const adminLoginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8).max(200),
  totpCode: z.string().trim().max(32).optional(),
});

export const traderLoginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8).max(200),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1).max(200),
  newPassword: z.string().min(10).max(200),
  confirmPassword: z.string().min(1).max(200),
});

export const traderCreateSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8).max(200),
  displayName: z.string().trim().min(1).max(120),
  companyName: z.string().trim().max(160).optional().default(""),
  phone: z.string().trim().max(40).optional().default(""),
  adminNotes: z.string().trim().max(2000).optional().default(""),
});

export const customerUpdateSchema = z.object({
  customerId: z.string().trim().min(1).max(64),
  name: z.string().trim().min(1).max(160),
  phone: z.string().trim().min(5).max(40),
});

export const traderProfileUpdateSchema = z.object({
  traderId: z.string().trim().min(1).max(64),
  displayName: z.string().trim().min(1).max(120),
  companyName: z.string().trim().max(160).optional().default(""),
  phone: z.string().trim().max(40).optional().default(""),
  adminNotes: z.string().trim().max(2000).optional().default(""),
  interestNotes: z.string().trim().max(2000).optional().default(""),
});

const optionalMoney = z.preprocess((v) => {
  if (v === "" || v === null || v === undefined) return null;
  return v;
}, z.coerce.number().nonnegative().nullable().optional());

const optionalQty = z.preprocess((v) => {
  if (v === "" || v === null || v === undefined) return null;
  return v;
}, z.coerce.number().int().positive().max(999999).nullable().optional());

const optionalCurrency = z.preprocess((v) => {
  if (v === "" || v === null || v === undefined) return null;
  return String(v)
    .trim()
    .toUpperCase();
}, z
  .string()
  .nullable()
  .optional()
  .refine(
    (s) => s == null || isCurrencyCode(s),
    "Currency must be a short uppercase code"
  ));

const requiredMoney = z.preprocess((v) => {
  if (v === "" || v === null || v === undefined) return undefined;
  return v;
}, z.coerce.number().positive());

const requiredCurrency = z.preprocess((v) => {
  if (v === "" || v === null || v === undefined) return undefined;
  return String(v).trim().toUpperCase();
}, z
  .string()
  .min(1)
  .refine((s) => isCurrencyCode(s), "Currency must be a short uppercase code"));

export const dealProposalCreateSchema = z
  .object({
    dealKind: z.enum(DEAL_KINDS),
    title: z.string().trim().max(200).optional().default(""),
    productId: z.string().trim().min(1).optional().nullable(),
    modelNumber: z.string().trim().max(120).nullish().transform((v) => v ?? ""),
    proposedPrice: requiredMoney,
    currency: requiredCurrency,
    quantity: z.coerce.number().int().positive().max(999999),
    conditionsNotes: z.string().trim().max(5000).optional().default(""),
    message: z.string().trim().max(5000).optional().default(""),
    destinationCountry: z.string().trim().min(2, "اختر الدولة").max(80),
  })
  .superRefine((data, ctx) => {
    if (data.dealKind === "catalog" && !data.productId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Catalog deals require a product reference",
        path: ["productId"],
      });
    }
    if (data.dealKind === "non_catalog") {
      if (data.productId) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Non-catalog deals must not reference a product",
          path: ["productId"],
        });
      }
      if (!data.title.trim()) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Title is required for non-catalog deals",
          path: ["title"],
        });
      }
    }
  });

export const negotiationEntrySchema = z.object({
  dealId: z.string().min(1),
  action: z.enum(OPEN_DEAL_NEGOTIATION_ACTIONS),
  message: z.string().trim().max(5000).optional().default(""),
  proposedPrice: optionalMoney,
  currency: optionalCurrency,
  quantity: optionalQty,
  conditionsNotes: z.string().trim().max(5000).optional().nullable(),
});

export const publicOfferUpsertSchema = z.object({
  id: z.string().optional(),
  titleAr: z.string().max(200).optional().default(""),
  titleEn: z.string().max(200).optional().default(""),
  summaryAr: z.string().max(5000).optional().default(""),
  summaryEn: z.string().max(5000).optional().default(""),
  audience: z.enum(["public", "trader", "both"]).default("both"),
  imagePlate: z.boolean().optional().default(false),
  imagePath: z.preprocess(
    (v) => (v === "" || v == null ? null : v),
    z
      .string()
      .trim()
      .max(500)
      .regex(/^\/uploads\/[A-Za-z0-9/_.,+-]+$/, "Invalid image path")
      .nullable()
      .optional()
  ),
  dealProposalId: z.string().trim().min(1).optional().nullable(),
  productId: z.string().trim().min(1).optional().nullable(),
  sortOrder: z.coerce.number().int().min(0).max(9999).optional().default(0),
  template: z.enum(OFFER_TEMPLATES).optional().default("edition"),
  /** ISO moments from the admin form; empty = no limit. */
  startsAt: z.string().trim().max(40).optional().default(""),
  endsAt: z.string().trim().max(40).optional().default(""),
  badgeAr: z.string().max(60).optional().default(""),
  badgeEn: z.string().max(60).optional().default(""),
  highlightsAr: z.string().max(800).optional().default(""),
  highlightsEn: z.string().max(800).optional().default(""),
  imageAltAr: z.string().max(200).optional().default(""),
  imageAltEn: z.string().max(200).optional().default(""),
  countdown: z.boolean().optional().default(false),
});

export const publicOfferStatusSchema = z.object({
  id: z.string().min(1),
  status: z.enum(PUBLIC_OFFER_STATUSES),
});

export const wholesaleLineSchema = z.object({
  productId: z.string().min(1),
  quantity: z.coerce
    .number()
    .int()
    .min(1)
    .max(WHOLESALE_QTY_TECHNICAL_MAX),
  proposedUnitPrice: optionalMoney,
  currency: optionalCurrency,
});

export const wholesaleRequestCreateSchema = z
  .object({
    requestMode: z.enum(WHOLESALE_REQUEST_MODES),
    traderNotes: z.string().trim().max(5000).optional().default(""),
    destinationCountry: z.string().trim().max(80).nullable().optional(),
    /** Country or Syria-governorate code into lib/shipping/rates.ts */
    destinationCode: z.string().trim().max(40).nullable().optional(),
    destinationArea: z.string().trim().max(120).optional(),
    shippingMethodCode: z.string().trim().max(40).nullable().optional(),
    shippingMethodLabel: z.string().trim().max(120).nullable().optional(),
    lines: z.array(wholesaleLineSchema).min(1).max(50),
  })
  .superRefine((data, ctx) => {
    if (data.requestMode === "propose_price") {
      data.lines.forEach((line, i) => {
        if (line.proposedUnitPrice == null) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: "Proposed unit price required",
            path: ["lines", i, "proposedUnitPrice"],
          });
        }
        if (!line.currency) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: "Currency required with proposed price",
            path: ["lines", i, "currency"],
          });
        }
      });
    }
  });

export const wholesaleAdminTransitionSchema = z.object({
  requestId: z.string().min(1),
  toStatus: z.enum(WHOLESALE_STATUSES),
  note: z.string().trim().max(2000).optional().default(""),
});

export const wholesaleQuoteSchema = z.object({
  requestId: z.string().min(1),
  quoteMessage: z.string().trim().max(5000).optional().default(""),
  quoteCurrency: z
    .string()
    .trim()
    .transform((v) => v.toUpperCase())
    .refine(isCurrencyCode, "Invalid currency"),
  lineQuotesJson: z.string().min(2),
});

export const wholesaleTraderRespondSchema = z.object({
  requestId: z.string().min(1),
  accept: z.enum(["yes", "no"]),
  note: z.string().trim().max(2000).optional().default(""),
});

export const wholesaleRequestIdSchema = z.object({
  requestId: z.string().min(1),
});

export const returnRequestCreateSchema = z
  .object({
    productId: z.string().min(1),
    orderReference: z.string().trim().min(4).max(40),
    customerName: z.string().trim().min(2).max(120),
    customerPhone: z.string().trim().min(6).max(32),
    customerEmail: z
      .string()
      .trim()
      .max(120)
      .default("")
      .refine((v) => !v || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), "INVALID_EMAIL"),
    claimKind: z.enum(["CHANGE_OF_MIND", "DEFECT", "NOT_AS_DESCRIBED"]),
    reason: z.string().trim().min(2).max(200),
    detail: z.string().trim().max(2000).default(""),
    locale: z.enum(["ar", "en"]).default("ar"),
    conditionOk: z.boolean().default(false),
    packagingOk: z.boolean().default(false),
    accessoriesOk: z.boolean().default(false),
    photoPaths: z
      .array(z.string().startsWith("/api/media/returns/").max(400))
      .max(4)
      .default([]),
  })
  .superRefine((val, ctx) => {
    if (!isFullName(val.customerName)) {
      ctx.addIssue({
        code: "custom",
        path: ["customerName"],
        message: FULL_NAME_MESSAGE[val.locale],
      });
    }
    if (!isValidPhone(val.customerPhone)) {
      ctx.addIssue({
        code: "custom",
        path: ["customerPhone"],
        message: PHONE_MESSAGE[val.locale],
      });
    }
  });

export const returnRequestStatusSchema = z.object({
  id: z.string().min(1),
  status: z.enum([
    "PENDING",
    "AWAITING_INFO",
    "UNDER_REVIEW",
    "APPROVED",
    "AWAITING_ITEM",
    "REPLACEMENT_PENDING",
    "REFUNDED",
    "REJECTED",
    "COMPLETED",
    "CANCELLED",
  ]),
  adminNote: z.string().max(2000).default(""),
});

export const returnPolicyConfigSchema = z.object({
  enabled: z.boolean(),
  showOnPdp: z.boolean().optional().default(true),
  photosEnabled: z.boolean().optional().default(true),
  maxPhotos: z.coerce.number().int().min(0).max(12).optional().default(4),
  inspectSlaDays: z.coerce.number().int().min(1).max(30).optional().default(3),
  refundSlaDays: z.coerce.number().int().min(1).max(60).optional().default(14),
  slaWarnPercent: z.coerce.number().int().min(1).max(99).optional().default(80),
  alertBadgeEnabled: z.boolean().optional().default(true),
  alertEmailEnabled: z.boolean().optional().default(false),
  introAr: z.string().max(2000),
  introEn: z.string().max(2000),
  defectCoverAr: z.string().max(2000),
  defectCoverEn: z.string().max(2000),
  changeOfMindAr: z.string().max(2000),
  changeOfMindEn: z.string().max(2000),
  remedyAr: z.string().max(2000),
  remedyEn: z.string().max(2000),
  misuseAr: z.string().max(2000),
  misuseEn: z.string().max(2000),
  expertAr: z.string().max(2000),
  expertEn: z.string().max(2000),
  forceMajeureAr: z.string().max(2000),
  forceMajeureEn: z.string().max(2000),
  conditionAr: z.string().max(2000),
  conditionEn: z.string().max(2000),
  packagingAr: z.string().max(2000),
  packagingEn: z.string().max(2000),
  accessoriesAr: z.string().max(2000),
  accessoriesEn: z.string().max(2000),
  returnShippingPayer: z.enum(["customer", "merchant", "shared"]),
  returnShippingAr: z.string().max(2000),
  returnShippingEn: z.string().max(2000),
  responseSlaDays: z.coerce.number().int().min(1).max(30),
  responseSlaAr: z.string().max(2000),
  responseSlaEn: z.string().max(2000),
  noteAr: z.string().max(2000),
  noteEn: z.string().max(2000),
});

export const returnPolicyTierSchema = z.array(
  z.object({
    id: z.string().max(64).optional(),
    minUsd: z.number().min(0).max(1_000_000),
    maxUsd: z.number().min(0).max(1_000_000).nullable(),
    windowDays: z.number().int().min(0).max(365),
    sortOrder: z.number().int().min(0).max(10_000),
    active: z.boolean(),
    labelAr: z.string().max(120).default(""),
    labelEn: z.string().max(120).default(""),
  })
).min(1).max(20);

export const returnPolicyDraftPayloadSchema = z.object({
  enabled: z.boolean(),
  showOnPdp: z.boolean(),
  photosEnabled: z.boolean(),
  maxPhotos: z.number().int().min(0).max(12),
  inspectSlaDays: z.number().int().min(1).max(30),
  refundSlaDays: z.number().int().min(1).max(60),
  slaWarnPercent: z.number().int().min(1).max(99),
  alertBadgeEnabled: z.boolean(),
  alertEmailEnabled: z.boolean(),
  copy: returnPolicyConfigSchema.omit({
    enabled: true,
    showOnPdp: true,
    photosEnabled: true,
    maxPhotos: true,
    inspectSlaDays: true,
    refundSlaDays: true,
    slaWarnPercent: true,
    alertBadgeEnabled: true,
    alertEmailEnabled: true,
  }),
  tiers: returnPolicyTierSchema,
});

export const returnReplyTemplateSchema = z.object({
  id: z.string().max(64).optional(),
  key: z.string().max(64).optional(),
  labelAr: z.string().min(1).max(200),
  labelEn: z.string().max(200).default(""),
  bodyAr: z.string().min(1).max(4000),
  bodyEn: z.string().max(4000).default(""),
  sortOrder: z.coerce.number().int().min(0).max(10_000).optional(),
  active: z.boolean().optional(),
});

export const productReturnExceptionSchema = z.object({
  productId: z.string().min(1),
  returnsExcluded: z.boolean(),
  returnCustomWindowDays: z
    .union([z.null(), z.number().int().min(0).max(365)])
    .optional()
    .default(null),
});

export type ProductUpsertInput = z.infer<typeof productUpsertSchema>;
export type RetailRequestCreateInput = z.infer<typeof retailRequestCreateSchema>;
export type DealProposalCreateInput = z.infer<typeof dealProposalCreateSchema>;
export type NegotiationEntryInput = z.infer<typeof negotiationEntrySchema>;
export type WholesaleRequestCreateInput = z.infer<
  typeof wholesaleRequestCreateSchema
>;
export type ReturnRequestCreateInput = z.infer<typeof returnRequestCreateSchema>;

/** Phase C — opaque order eligibility preview (order ref + phone). */
export const returnEligibilityCheckSchema = z.object({
  orderReference: z.string().trim().min(4).max(40),
  customerPhone: z.string().trim().min(6).max(32),
  locale: z.enum(["ar", "en"]).default("ar"),
});

/** Phase C — track an existing return by RR reference + phone. */
export const returnTrackVerifySchema = z.object({
  returnReference: z.string().trim().min(4).max(40),
  customerPhone: z.string().trim().min(6).max(32),
  locale: z.enum(["ar", "en"]).default("ar"),
});

/** Phase C — customer reply on track page. */
export const returnCustomerMessageSchema = z.object({
  returnReference: z.string().trim().min(4).max(40),
  customerPhone: z.string().trim().min(6).max(32),
  body: z.string().trim().min(2).max(2000),
});
