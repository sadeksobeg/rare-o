import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { InvoicePageBody } from "@/components/invoice/invoice-page";
import { publicInvoice } from "@/lib/invoices/service";
import { prisma } from "@/lib/db/prisma";
import { isPlausibleOrderToken } from "@/lib/retail-request/order-page";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "فاتورة · Invoice — RARE OUD",
  robots: { index: false, follow: false, nocache: true },
};

export default async function InvoiceRoute({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const row = isPlausibleOrderToken(token)
    ? await prisma.retailRequest.findUnique({ where: { publicToken: token }, select: { id: true } })
    : null;
  const inv = row ? await publicInvoice("retail", row.id) : null;
  if (!row || !inv) notFound();
  return <InvoicePageBody content={inv.content} meta={inv.meta} backHref={`/order/${token}`} />;
}
