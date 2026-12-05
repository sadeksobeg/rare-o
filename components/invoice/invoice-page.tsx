import QRCode from "qrcode";
import { InvoiceArticle } from "@/components/invoice/invoice-article";
import { INVOICE_CSS } from "@/components/invoice/invoice-css";
import { PrintInvoiceButton } from "@/components/storefront/print-button";
import type { InvoiceContent, InvoiceMeta } from "@/lib/invoices/content";
import { siteBaseUrl } from "@/lib/retail-request/order-page";

/** Public invoice page body (the token was checked by the route). */
export async function InvoicePageBody({
  content,
  meta,
  backHref,
}: {
  content: InvoiceContent;
  meta: InvoiceMeta;
  backHref: string;
}) {
  const ar = content.locale === "ar";
  const qr = await QRCode.toDataURL(`${siteBaseUrl()}${backHref}`, {
    margin: 1,
    width: 220,
    color: { dark: "#2a1340", light: "#ffffff" },
  });
  return (
    <div className="inv-wrap" dir={ar ? "rtl" : "ltr"} lang={content.locale}>
      <style dangerouslySetInnerHTML={{ __html: INVOICE_CSS }} />
      <div className="inv-bar">
        <a className="inv-back" href={backHref}>
          {ar ? "← العودة إلى طلبي" : "← Back to my request"}
        </a>
        <PrintInvoiceButton label={ar ? "طباعة / حفظ PDF" : "Print / Save PDF"} />
      </div>
      <InvoiceArticle content={content} meta={meta} qr={qr} qrLabel={ar ? "امسح لمتابعة طلبك" : "Scan to follow your order"} />
    </div>
  );
}
