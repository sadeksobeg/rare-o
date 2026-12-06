/** What an invoice says and how it adds up. Pure: used by the server, the pages and the editor. */
import { z } from "zod";

export const INVOICE_KINDS = ["retail", "wholesale", "deal", "brokerage"] as const;
export type InvoiceKind = (typeof INVOICE_KINDS)[number];
export function isInvoiceKind(v: string): v is InvoiceKind {
  return (INVOICE_KINDS as readonly string[]).includes(v);
}

/** Our commission on brokerage requests, percent of the goods value. */
export const BROKERAGE_COMMISSION_PERCENT = 2;

const text = (max: number) => z.string().trim().max(max);
const amount = z.number().finite().min(0).max(1_000_000_000);

export const invoiceContentSchema = z.object({
  locale: z.enum(["ar", "en"]),
  title: text(80).min(1),
  currency: z.enum(["USD", "SYP"]),
  billTo: z.object({ name: text(160).min(1), company: text(160), phone: text(40), address: text(300) }),
  lines: z
    .array(
      z.object({
        description: text(400).min(1),
        quantity: z.number().finite().positive().max(1_000_000),
        unit: amount,
      })
    )
    .min(1)
    .max(60),
  discount: z.object({ label: text(80), amount }),
  commissionPercent: z.number().finite().min(0).max(30),
  /** null = not known yet; another currency is shown but never added to the total */
  shipping: z.object({ label: text(160), amount: amount.nullable(), currency: z.enum(["USD", "SYP"]) }),
  extras: z.array(z.object({ label: text(120).min(1), amount })).max(12),
  dueDate: z.union([z.literal(""), z.string().regex(/^\d{4}-\d{2}-\d{2}$/)]),
  paymentTerms: text(600),
  notes: text(1500),
});
export type InvoiceContent = z.infer<typeof invoiceContentSchema>;

const cents = (v: number) => Math.round((v + Number.EPSILON) * 100);

export type InvoiceTotals = {
  goods: number;
  discount: number;
  commission: number;
  shipping: number | null;
  extras: number;
  total: number;
};

/** Every figure is rounded to cents before it is added, so the lines always sum to the total. */
export function invoiceTotals(c: InvoiceContent): InvoiceTotals {
  const goods = c.lines.reduce((s, l) => s + cents(l.quantity * l.unit), 0);
  const discount = Math.min(goods, cents(c.discount.amount));
  const commission = Math.round(((goods - discount) * c.commissionPercent) / 100);
  const shipping =
    c.shipping.amount != null && c.shipping.currency === c.currency ? cents(c.shipping.amount) : null;
  const extras = c.extras.reduce((s, e) => s + cents(e.amount), 0);
  return {
    goods: goods / 100,
    discount: discount / 100,
    commission: commission / 100,
    shipping: shipping == null ? null : shipping / 100,
    extras: extras / 100,
    total: (goods - discount + commission + (shipping ?? 0) + extras) / 100,
  };
}

export type InvoiceMeta = {
  kind: InvoiceKind;
  recordId: string;
  number: string;
  reference: string;
  date: string;
  paid: boolean;
  paymentLabel: string | null;
  carrier: string | null;
  tracking: string | null;
  etaLabel: string | null;
  site: string;
  whatsapp: string | null;
};
