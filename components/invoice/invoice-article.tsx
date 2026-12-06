import { formatListDate, formatNumber } from "@/lib/i18n/format";
import { invoiceTotals, type InvoiceContent, type InvoiceMeta } from "@/lib/invoices/content";

/** The printed invoice. One layout for retail, wholesale, deals and brokerage, and for the editor's preview. */
export function InvoiceArticle({
  content: c,
  meta,
  qr,
  qrLabel,
}: {
  content: InvoiceContent;
  meta: InvoiceMeta;
  qr?: string | null;
  qrLabel?: string;
}) {
  const ar = c.locale === "ar";
  const L = (a: string, e: string) => (ar ? a : e);
  const n = (v: number) => formatNumber(v, c.locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const money = (v: number, cur: string = c.currency) => <bdi dir="ltr">{`${n(v)} ${cur}`}</bdi>;
  const t = invoiceTotals(c);
  const onlyGoods =
    !t.discount && !c.commissionPercent && !c.extras.length && c.shipping.amount == null && meta.kind !== "retail" && meta.kind !== "wholesale";
  const payment = meta.paid ? L("مدفوعة", "Paid") : meta.paymentLabel ?? L("تحويل خارج المنصة بحسب الاتفاق", "Offline transfer as agreed");

  return (
    <article className="inv-page" dir={ar ? "rtl" : "ltr"} lang={c.locale}>
      <header className="inv-head">
        <div className="inv-brand">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/logo-cream.png" alt="RARE OUD" />
          <div>
            <b>RARE OUD</b>
            <span>{L("عود وخشب نادر بذوق ثقافي معاصر", "Rare oud and wood, a contemporary cultural taste")}</span>
          </div>
        </div>
        <div className="inv-title">
          <h1>
            {c.title}
            {meta.paid ? <span className="inv-chip">{L("مدفوعة", "Paid")}</span> : null}
          </h1>
          <div className="inv-meta">
            <div>
              {L("رقم الفاتورة", "Invoice no.")}: <bdi dir="ltr">{meta.number}</bdi>
            </div>
            <div>
              {L("التاريخ", "Date")}: <bdi dir="ltr">{formatListDate(meta.date)}</bdi>
            </div>
            {c.dueDate ? (
              <div>
                {L("الاستحقاق", "Due")}: <bdi dir="ltr">{formatListDate(c.dueDate)}</bdi>
              </div>
            ) : null}
            <div>
              {L("المرجع", "Reference")}: <bdi dir="ltr">{meta.reference}</bdi>
            </div>
          </div>
        </div>
      </header>
      <div className="inv-gold" />

      <div className="inv-body">
        <div className="inv-cols">
          <section className="inv-card">
            <h3>{L("فاتورة إلى", "Billed to")}</h3>
            <p>
              <b>{c.billTo.name}</b>
            </p>
            {c.billTo.company ? <p>{c.billTo.company}</p> : null}
            {c.billTo.phone ? (
              <p>
                <bdi dir="ltr">{c.billTo.phone}</bdi>
              </p>
            ) : null}
            {c.billTo.address ? (
              <p>
                <span className="k">{L("الوجهة", "Destination")}: </span>
                {c.billTo.address}
              </p>
            ) : null}
          </section>
          <section className="inv-card">
            <h3>{L("تفاصيل الطلب", "Order details")}</h3>
            <p>
              <span className="k">{L("الدفع", "Payment")}: </span>
              {payment}
            </p>
            {meta.etaLabel ? (
              <p>
                <span className="k">{L("الوصول المتوقع", "Expected delivery")}: </span>
                {meta.etaLabel}
              </p>
            ) : null}
            {meta.carrier ? (
              <p>
                <span className="k">{L("الناقل", "Carrier")}: </span>
                {meta.carrier}
              </p>
            ) : null}
            {meta.tracking ? (
              <p>
                <span className="k">{L("رقم التتبع", "Tracking")}: </span>
                <bdi dir="ltr">{meta.tracking}</bdi>
              </p>
            ) : null}
          </section>
        </div>

        <table className="inv-table">
          <thead>
            <tr>
              <th style={{ width: 36 }}>#</th>
              <th>{L("الصنف", "Item")}</th>
              <th className="num">{L("الكمية", "Qty")}</th>
              <th className="num">{L("سعر الوحدة", "Unit price")}</th>
              <th className="num">{L("المجموع", "Total")}</th>
            </tr>
          </thead>
          <tbody>
            {c.lines.map((l, i) => (
              <tr key={i}>
                <td>{i + 1}</td>
                <td>{l.description}</td>
                <td className="num">{l.quantity}</td>
                <td className="num">{money(l.unit)}</td>
                <td className="num">{money(Math.round(l.quantity * l.unit * 100) / 100)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="inv-totals">
          {onlyGoods ? null : (
            <div>
              <span>{L("المجموع", "Subtotal")}</span>
              {money(t.goods)}
            </div>
          )}
          {t.discount > 0 ? (
            <div>
              <span>{c.discount.label || L("خصم", "Discount")}</span>
              <bdi dir="ltr">{`- ${n(t.discount)} ${c.currency}`}</bdi>
            </div>
          ) : null}
          {c.commissionPercent > 0 ? (
            <div>
              <span>
                {L("عمولة الوساطة", "Commission")} (<bdi dir="ltr">{c.commissionPercent}%</bdi>)
              </span>
              {money(t.commission)}
            </div>
          ) : null}
          {c.shipping.amount != null ? (
            <div>
              <span>{c.shipping.label || L("الشحن", "Shipping")}</span>
              {money(c.shipping.amount, c.shipping.currency)}
            </div>
          ) : meta.kind === "retail" || meta.kind === "wholesale" ? (
            <div>
              <span>{L("الشحن", "Shipping")}</span>
              <span>{L("يُحدَّد لاحقاً", "to be confirmed")}</span>
            </div>
          ) : null}
          {c.extras.map((e, i) => (
            <div key={i}>
              <span>{e.label}</span>
              {money(e.amount)}
            </div>
          ))}
          <div className="grand">
            <span>
              {c.shipping.amount != null && t.shipping == null ? L("الإجمالي (دون الشحن)", "Total (excl. shipping)") : L("الإجمالي", "Total")}
            </span>
            {money(t.total)}
          </div>
        </div>

        <div className="inv-notes">
          <div>
            {c.notes ? (
              <p style={{ whiteSpace: "pre-line" }}>
                <b>{L("ملاحظات", "Notes")}:</b> {c.notes}
              </p>
            ) : null}
            {c.paymentTerms ? <p style={{ whiteSpace: "pre-line" }}>{c.paymentTerms}</p> : null}
            <p>{L("شكراً لثقتك بـ RARE OUD.", "Thank you for choosing RARE OUD.")}</p>
          </div>
          {qr ? (
            <div className="inv-qr">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={qr} alt="QR" />
              {qrLabel}
            </div>
          ) : null}
        </div>
      </div>

      <footer className="inv-foot">
        <span>{meta.site}</span>
        {meta.whatsapp ? <span dir="ltr">WhatsApp {meta.whatsapp}</span> : null}
        <span>RARE OUD</span>
      </footer>
    </article>
  );
}
