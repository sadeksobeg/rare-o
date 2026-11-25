import { notFound } from "next/navigation";
import { InvoiceEditor } from "@/components/admin/invoice-editor";
import { DetailBack, DetailHeader } from "@/components/ui-kit";
import { prisma } from "@/lib/db/prisma";
import { isInvoiceKind } from "@/lib/invoices/content";
import { editorInvoice } from "@/lib/invoices/service";
import { wholesalePhase } from "@/lib/wholesale/constants";
import { dealPhase } from "@/lib/deals/constants";

export const dynamic = "force-dynamic";

/** Issuing has its own moment in each flow; before it the invoice can be prepared as a draft. */
async function canIssue(kind: string, id: string): Promise<boolean> {
  if (kind === "retail") return true;
  if (kind === "brokerage") {
    const r = await prisma.brokerageRequest.findUnique({ where: { id }, select: { status: true } });
    return r?.status === "AWAITING_PAYMENT";
  }
  if (kind === "deal") {
    const d = await prisma.dealProposal.findUnique({ where: { id } });
    return Boolean(d && dealPhase(d) === "payment");
  }
  const w = await prisma.wholesaleRequest.findUnique({ where: { id } });
  return Boolean(w && wholesalePhase(w) === "payment");
}

export default async function AdminInvoiceEditorPage({ params }: { params: Promise<{ kind: string; id: string }> }) {
  const { kind, id } = await params;
  if (!isInvoiceKind(kind)) notFound();
  const inv = await editorInvoice(kind, id);
  if (!inv) notFound();
  return (
    <section className="pb-10">
      <DetailBack href={inv.adminPath}>{inv.meta.reference}</DetailBack>
      <DetailHeader
        reference={inv.meta.number}
        status={inv.locked ? "نهائية" : inv.hasDraft ? "مسودة" : inv.issued ? "صادرة" : "لم تُصدر"}
        statusTone={inv.locked ? "ok" : inv.hasDraft ? "warn" : inv.issued ? "ok" : "new"}
        meta={inv.revision > 0 ? `النسخة ${inv.revision}` : "حرّر المحتوى وراجعه قبل الإصدار"}
      />
      <InvoiceEditor
        kind={kind}
        id={id}
        content={inv.content}
        original={inv.original}
        meta={inv.meta}
        locked={inv.locked}
        issued={inv.issued}
        hasDraft={inv.hasDraft}
        canIssue={await canIssue(kind, id)}
        publicPath={inv.publicPath}
      />
    </section>
  );
}
