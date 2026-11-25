import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { InvoicePageBody } from "@/components/invoice/invoice-page";
import { publicInvoice } from "@/lib/invoices/service";
import { getDealInvoiceByToken } from "@/lib/deals/service";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "فاتورة صفقة · Deal invoice — RARE OUD",
  robots: { index: false, follow: false, nocache: true },
};

export default async function InvoiceRoute({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const row = await getDealInvoiceByToken(token);
  const inv = row ? await publicInvoice("deal", row.id) : null;
  if (!row || !inv) notFound();
  return <InvoicePageBody content={inv.content} meta={inv.meta} backHref={`/trader/deals/${row.id}`} />;
}
