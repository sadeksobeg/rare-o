/** Invoice documents: defaults from the request, an editable draft, a frozen issued copy. */
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import {
  BROKERAGE_COMMISSION_PERCENT,
  invoiceContentSchema,
  type InvoiceContent,
  type InvoiceKind,
  type InvoiceMeta,
} from "@/lib/invoices/content";
import { siteBaseUrl } from "@/lib/retail-request/order-page";
import { formatEta, paymentLabel } from "@/lib/retail-request/shipment-text";
import { resolveBusinessE164OrNull } from "@/lib/whatsapp/business-number";

type Base = {
  content: InvoiceContent;
  meta: InvoiceMeta;
  /** Money received or request over: the text is final. */
  locked: boolean;
  publicPath: string | null;
  adminPath: string;
  hidden: boolean;
};

const cur = (v: string | null | undefined): "USD" | "SYP" => (v === "SYP" ? "SYP" : "USD");
const TERMS_AR =
  "لا يوجد دفع إلكتروني على الموقع. يتم الدفع بالتحويل حسب الاتفاق، ثم تؤكد الإدارة الاستلام وتتابع الخطوة التالية.";

/** The invoice as the request itself describes it, before any edit. */
export async function invoiceBase(kind: InvoiceKind, id: string): Promise<Base | null> {
  const site = siteBaseUrl().replace(/^https?:\/\//, "");
  const wa = await resolveBusinessE164OrNull();
  const common = { site, whatsapp: wa ? `+${wa}` : null };
  const blank = {
    discount: { label: "خصم", amount: 0 },
    commissionPercent: 0,
    extras: [] as InvoiceContent["extras"],
    dueDate: "",
  };

  if (kind === "retail") {
    const r = await prisma.retailRequest.findUnique({
      where: { id },
      include: { lines: true, shipments: { orderBy: { createdAt: "desc" }, take: 1 } },
    });
    if (!r) return null;
    const ar = r.locale !== "en";
    return {
      content: {
        ...blank,
        discount: { label: ar ? "خصم" : "Discount", amount: 0 },
        locale: ar ? "ar" : "en",
        title: ar ? "فاتورة" : "Invoice",
        currency: cur(r.currency),
        billTo: { name: r.customerName, company: "", phone: r.customerPhone, address: [r.destinationCountry, r.destinationArea].filter(Boolean).join(" — ") },
        lines: r.lines.map((l) => ({
          description: (ar ? l.productNameAr || l.productNameEn : l.productNameEn || l.productNameAr) || "—",
          quantity: l.quantity,
          unit: Number(l.unitPriceSnapshot),
        })),
        shipping: {
          label: r.shippingMethodLabel ?? (ar ? "الشحن" : "Shipping"),
          amount: r.shippingCostAmount != null ? Number(r.shippingCostAmount) : null,
          currency: cur(r.shippingCostCurrency ?? r.currency),
        },
        paymentTerms: ar
          ? "الأسعار والشحن تقديرية ما لم يُؤكَّد خلاف ذلك من فريقنا، ولا يوجد دفع إلكتروني على الموقع. يتم الدفع بحسب الطريقة المتفق عليها."
          : "Prices and shipping are estimates unless confirmed by our team; there is no online payment. Payment follows the method agreed with you.",
        notes: r.customerNotes ?? "",
      },
      meta: {
        ...common,
        kind,
        recordId: r.id,
        number: r.reference.replace(/^RO-/, "INV-"),
        reference: r.reference,
        date: r.createdAt.toISOString(),
        paid: Boolean(r.paymentConfirmedAt),
        paymentLabel: paymentLabel(r.paymentMode, Boolean(r.paymentConfirmedAt), ar),
        carrier: null,
        tracking: r.shipments[0]?.trackingNumber ?? null,
        etaLabel: formatEta(r.etaMinDays, r.etaMaxDays, ar),
      },
      locked: Boolean(r.paymentConfirmedAt) || r.status === "completed" || r.status === "cancelled",
      publicPath: r.publicToken ? `/invoice/${r.publicToken}` : null,
      adminPath: `/admin/requests/${r.id}`,
      hidden: r.status === "draft",
    };
  }

  if (kind === "wholesale") {
    const r = await prisma.wholesaleRequest.findUnique({ where: { id }, include: { lines: true, trader: true } });
    if (!r) return null;
    const currency = cur(r.quoteCurrency || r.lines.find((l) => l.currency)?.currency);
    return {
      content: {
        ...blank,
        locale: "ar",
        title: "فاتورة جملة",
        currency,
        billTo: { name: r.trader.displayName, company: r.trader.companyName, phone: r.trader.phone, address: [r.destinationCountry, r.destinationArea].filter(Boolean).join(" — ") },
        lines: r.lines.map((l) => ({
          description: l.productNameAr || l.productNameEn || "—",
          quantity: l.quantity,
          unit: l.quotedUnitPrice != null ? Number(l.quotedUnitPrice) : l.proposedUnitPrice != null ? Number(l.proposedUnitPrice) : 0,
        })),
        shipping: {
          label: r.shippingMethodLabel ?? "الشحن",
          amount: r.shippingCostAmount != null ? Number(r.shippingCostAmount) : null,
          currency: cur(r.shippingCostCurrency ?? currency),
        },
        paymentTerms: TERMS_AR,
        notes: r.quoteMessage ?? "",
      },
      meta: {
        ...common,
        kind,
        recordId: r.id,
        number: `INV-${r.reference}`,
        reference: r.reference,
        date: (r.invoiceIssuedAt ?? r.createdAt).toISOString(),
        paid: Boolean(r.paymentConfirmedAt),
        paymentLabel: null,
        carrier: r.carrier,
        tracking: r.trackingReference,
        etaLabel: null,
      },
      locked: Boolean(r.paymentConfirmedAt) || r.status === "completed" || r.status === "cancelled",
      publicPath: r.invoiceToken ? `/wholesale-invoice/${r.invoiceToken}` : null,
      adminPath: `/admin/wholesale/${r.id}`,
      hidden: r.status === "cancelled",
    };
  }

  if (kind === "deal") {
    const d = await prisma.dealProposal.findUnique({ where: { id }, include: { trader: true } });
    if (!d) return null;
    return {
      content: {
        ...blank,
        locale: "ar",
        title: "فاتورة صفقة",
        currency: cur(d.currency),
        billTo: { name: d.trader.displayName, company: d.trader.companyName, phone: d.trader.phone, address: d.destinationCountry ?? "" },
        lines: [
          {
            description: [d.title, d.modelNumber].filter(Boolean).join(" · "),
            quantity: d.quantity && d.quantity > 0 ? d.quantity : 1,
            unit: d.proposedPrice != null ? Number(d.proposedPrice) : 0,
          },
        ],
        shipping: { label: "الشحن", amount: null, currency: cur(d.currency) },
        paymentTerms: TERMS_AR,
        notes: d.conditionsNotes,
      },
      meta: {
        ...common,
        kind,
        recordId: d.id,
        number: `INV-${d.reference}`,
        reference: d.reference,
        date: (d.invoiceIssuedAt ?? d.createdAt).toISOString(),
        paid: Boolean(d.paymentConfirmedAt),
        paymentLabel: null,
        carrier: d.carrier,
        tracking: d.trackingReference,
        etaLabel: null,
      },
      locked: Boolean(d.paymentConfirmedAt) || d.status === "rejected" || d.status === "closed",
      publicPath: d.invoiceToken ? `/deal-invoice/${d.invoiceToken}` : null,
      adminPath: `/admin/deals/${d.id}`,
      hidden: d.status === "rejected",
    };
  }

  const r = await prisma.brokerageRequest.findUnique({ where: { id }, include: { trader: true, quote: true } });
  if (!r) return null;
  const qty = Math.max(1, r.quantity);
  return {
    content: {
      ...blank,
      locale: "ar",
      title: "فاتورة وساطة",
      currency: r.quote ? "USD" : cur(r.statedPriceCurrency),
      billTo: { name: r.trader.displayName, company: r.trader.companyName, phone: r.trader.phone, address: r.cityAr },
      lines: [
        {
          description: [r.descriptionAr, r.modelNumber].filter(Boolean).join(" · ").slice(0, 400),
          quantity: qty,
          unit: r.quote ? r.quote.goodsValueUsd / qty : (r.statedPriceUsd ?? 0),
        },
      ],
      // An invoice that was already out before the commission existed keeps its amount.
      commissionPercent: r.quote ? r.quote.commissionRate : r.invoiceIssuedAt ? 0 : BROKERAGE_COMMISSION_PERCENT,
      shipping: {
        label: "الشحن",
        amount: r.quote && r.quote.shippingUsd > 0 ? r.quote.shippingUsd : null,
        currency: r.quote ? "USD" : cur(r.statedPriceCurrency),
      },
      paymentTerms: "لا يوجد دفع إلكتروني على الموقع. يتم الدفع بالتحويل حسب الاتفاق، ثم تؤكد الإدارة الاستلام وتجدول المعاينة.",
      notes: "",
    },
    meta: {
      ...common,
      kind,
      recordId: r.id,
      number: `INV-${r.reference}`,
      reference: r.reference,
      date: (r.invoiceIssuedAt ?? r.createdAt).toISOString(),
      paid: Boolean(r.paymentConfirmedAt),
      paymentLabel: null,
      carrier: r.carrier || null,
      tracking: r.trackingRef || null,
      etaLabel: null,
    },
    locked: Boolean(r.paymentConfirmedAt) || ["DECLINED", "REJECTED", "CANCELLED", "CLOSED"].includes(r.status),
    publicPath: r.invoiceToken ? `/brokerage-invoice/${r.invoiceToken}` : null,
    adminPath: `/admin/brokerage/${r.id}`,
    hidden: ["DECLINED", "REJECTED", "CANCELLED"].includes(r.status),
  };
}

const parse = (v: unknown): InvoiceContent | null => {
  const p = invoiceContentSchema.safeParse(v);
  return p.success ? p.data : null;
};

/** What the customer/trader sees: the issued copy, or the request itself when nothing was frozen. */
export async function publicInvoice(kind: InvoiceKind, id: string) {
  const base = await invoiceBase(kind, id);
  if (!base || base.hidden) return null;
  const doc = await prisma.invoiceDocument.findUnique({ where: { kind_recordId: { kind, recordId: id } } });
  return {
    content: parse(doc?.issued) ?? base.content,
    meta: { ...base.meta, date: kind === "retail" && doc?.issuedAt ? doc.issuedAt.toISOString() : base.meta.date },
  };
}

export async function editorInvoice(kind: InvoiceKind, id: string) {
  const base = await invoiceBase(kind, id);
  if (!base) return null;
  const doc = await prisma.invoiceDocument.findUnique({ where: { kind_recordId: { kind, recordId: id } } });
  const issued = parse(doc?.issued);
  return {
    ...base,
    original: base.content,
    content: parse(doc?.draft) ?? issued ?? base.content,
    hasDraft: Boolean(doc?.draft),
    issued: Boolean(issued),
    revision: doc?.revision ?? 0,
    updatedAt: doc?.updatedAt.toISOString() ?? null,
  };
}

export async function saveInvoiceDraft(kind: InvoiceKind, id: string, raw: unknown, adminId: string) {
  const base = await invoiceBase(kind, id);
  if (!base) throw new Error("NOT_FOUND");
  if (base.locked) throw new Error("INVOICE_LOCKED");
  const content = invoiceContentSchema.safeParse(raw);
  if (!content.success) throw new Error("INVALID");
  await prisma.invoiceDocument.upsert({
    where: { kind_recordId: { kind, recordId: id } },
    create: { kind, recordId: id, draft: content.data, updatedById: adminId },
    update: { draft: content.data, updatedById: adminId },
  });
}

export async function discardInvoiceDraft(kind: InvoiceKind, id: string, adminId: string) {
  await prisma.invoiceDocument.updateMany({
    where: { kind, recordId: id },
    data: { draft: Prisma.DbNull, updatedById: adminId },
  });
}

/**
 * Freezes what goes out: the draft if there is one, else the copy already issued,
 * else the request's own figures. After payment nothing changes any more.
 */
export async function freezeInvoice(kind: InvoiceKind, id: string, adminId: string): Promise<InvoiceContent> {
  const base = await invoiceBase(kind, id);
  if (!base) throw new Error("NOT_FOUND");
  const doc = await prisma.invoiceDocument.findUnique({ where: { kind_recordId: { kind, recordId: id } } });
  const issued = parse(doc?.issued);
  const draft = base.locked ? null : parse(doc?.draft);
  const content = draft ?? issued ?? base.content;
  if (issued && !draft) return issued;
  await prisma.invoiceDocument.upsert({
    where: { kind_recordId: { kind, recordId: id } },
    create: { kind, recordId: id, issued: content, issuedAt: new Date(), revision: 1, updatedById: adminId },
    update: { issued: content, issuedAt: new Date(), draft: Prisma.DbNull, revision: { increment: 1 }, updatedById: adminId },
  });
  return content;
}
