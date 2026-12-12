import { notFound } from "next/navigation";
import QRCode from "qrcode";
import { requireAdminSessionOrRedirect } from "@/lib/auth/admin-session";
import { prisma } from "@/lib/db/prisma";
import { PrintButton } from "@/components/admin/shipping/print-button";
import { formatListDate } from "@/lib/i18n/format";

export const dynamic = "force-dynamic";
export const metadata = { title: "Shipping document", robots: { index: false } };

const DOCS = ["waybill", "packing", "invoice"] as const;
type Doc = (typeof DOCS)[number];
const TITLE: Record<Doc, string> = {
  waybill: "بوليصة الشحن · Waybill",
  packing: "قسيمة التعبئة · Packing slip",
  invoice: "فاتورة تجارية · Commercial invoice",
};

export default async function PrintShipmentPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ doc?: string }>;
}) {
  await requireAdminSessionOrRedirect();
  const { id } = await params;
  const { doc: rawDoc } = await searchParams;
  const doc: Doc = (DOCS as readonly string[]).includes(rawDoc ?? "")
    ? (rawDoc as Doc)
    : "waybill";

  const s = await prisma.shipment.findUnique({
    where: { id },
    include: {
      wholesaleRequest: {
        select: {
          reference: true,
          quoteCurrency: true,
          lines: {
            select: { productNameAr: true, productNameEn: true, quantity: true, quotedUnitPrice: true, proposedUnitPrice: true, currency: true },
          },
        },
      },
      retailRequest: {
        select: {
          reference: true,
          currency: true,
          lines: { select: { productNameAr: true, productNameEn: true, quantity: true, unitPriceSnapshot: true, currency: true } },
        },
      },
      brokerageRequest: {
        select: {
          reference: true,
          descriptionAr: true,
          descriptionEn: true,
          modelNumber: true,
          quantity: true,
          statedPriceUsd: true,
          statedPriceCurrency: true,
          quote: { select: { goodsValueUsd: true } },
        },
      },
    },
  });
  if (!s) notFound();

  const base = process.env.NEXT_PUBLIC_SITE_URL || "https://rareoud.com";
  const qr = await QRCode.toDataURL(`${base}/track/${s.publicToken}`, { margin: 1, width: 160 });
  const ref = s.retailRequest?.reference ?? s.wholesaleRequest?.reference ?? s.brokerageRequest?.reference ?? "—";
  const okCur = (c: string | null | undefined) => (c && /^[A-Z]{3}$/.test(c) && c !== "TEST" ? c : null);
  // One shape for every kind of order: name, quantity, unit price and its currency (null = not priced yet).
  type Line = { name: string; qty: number; unit: number | null; cur: string | null };
  const lines: Line[] = s.retailRequest
    ? s.retailRequest.lines.map((l) => ({
        name: `${l.productNameAr} / ${l.productNameEn}`,
        qty: l.quantity,
        unit: Number(l.unitPriceSnapshot),
        cur: okCur(l.currency) ?? okCur(s.retailRequest!.currency),
      }))
    : s.wholesaleRequest
      ? s.wholesaleRequest.lines.map((l) => {
          const price = l.quotedUnitPrice ?? l.proposedUnitPrice;
          return {
            name: `${l.productNameAr} / ${l.productNameEn}`,
            qty: l.quantity,
            unit: price != null ? Number(price) : null,
            cur: okCur(l.currency) ?? okCur(s.wholesaleRequest!.quoteCurrency),
          };
        })
      : s.brokerageRequest
        ? (() => {
            const b = s.brokerageRequest;
            const qty = Math.max(1, b.quantity);
            const total = b.quote?.goodsValueUsd ?? (b.statedPriceUsd != null ? b.statedPriceUsd * qty : null);
            return [
              {
                name: [b.modelNumber, b.descriptionAr, b.descriptionEn && b.descriptionEn !== b.descriptionAr ? `/ ${b.descriptionEn}` : ""].filter(Boolean).join(" "),
                qty,
                unit: total != null ? Math.round((total / qty) * 100) / 100 : null,
                cur: b.quote ? "USD" : okCur(b.statedPriceCurrency) ?? "USD",
              },
            ];
          })()
        : [];
  const money = (n: number) => n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const goodsCur = lines.find((l) => l.cur)?.cur ?? null;
  const allPriced = lines.length > 0 && lines.every((l) => l.unit != null && l.cur === goodsCur);
  const goodsTotal = allPriced ? lines.reduce((t, l) => t + l.unit! * l.qty, 0) : null;
  const shipping = Number(s.priceCharged);
  const shipCur = okCur(s.currency);
  const grand = goodsTotal != null && shipCur === goodsCur ? goodsTotal + shipping : null;

  return (
    <main className="print-doc" dir="rtl">
      <style>{`
        @page { size: A4; margin: 14mm; }
        .print-doc{max-width:190mm;margin:0 auto;padding:16px;font:14px/1.5 system-ui,sans-serif;color:#111;background:#fff}
        .print-doc table{width:100%;border-collapse:collapse;margin-top:12px}
        .print-doc th,.print-doc td{border:1px solid #999;padding:6px 8px;text-align:start}
        .print-doc .row{display:flex;justify-content:space-between;gap:16px;align-items:flex-start}
        .print-doc .bar{margin-bottom:12px}
        @media print{.print-doc .bar{display:none}}
      `}</style>
      <div className="bar">
        <PrintButton />
      </div>
      <div className="row">
        <div>
          <h1 style={{ margin: 0, fontSize: 20 }}>RARE OUD</h1>
          <p style={{ margin: 0 }}>{TITLE[doc]}</p>
          <p style={{ margin: "8px 0 0" }}>
            <bdi dir="ltr">{ref}</bdi> · {formatListDate(s.createdAt)}
          </p>
          {s.trackingNumber ? (
            <p style={{ margin: 0 }}>
              Tracking: <bdi dir="ltr">{s.trackingNumber}</bdi>
            </p>
          ) : null}
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={qr} alt="QR" width={96} height={96} />
      </div>

      <table>
        <tbody>
          <tr><th>المستلم · Recipient</th><td>{s.recipientName || "—"}</td></tr>
          <tr><th>الهاتف · Phone</th><td><bdi dir="ltr">{s.recipientPhone || "—"}</bdi></td></tr>
          <tr><th>الوجهة · Destination</th><td>{[s.destCountry, s.destCity, s.destAddress].filter(Boolean).join(" · ") || "—"}</td></tr>
          <tr><th>الناقل · Carrier</th><td>{[s.carrierLabel, s.methodLabel].filter(Boolean).join(" · ") || "—"}</td></tr>
        </tbody>
      </table>

      {doc !== "waybill" ? (
        <table>
          <thead>
            <tr>
              <th>الصنف · Item</th>
              <th>الكمية · Qty</th>
              {doc === "invoice" ? (
                <>
                  <th>سعر الوحدة · Unit price</th>
                  <th>الإجمالي · Total</th>
                </>
              ) : null}
            </tr>
          </thead>
          <tbody>
            {lines.length ? (
              lines.map((l, i) => (
                <tr key={i}>
                  <td>{l.name || "—"}</td>
                  <td><bdi dir="ltr">{l.qty}</bdi></td>
                  {doc === "invoice" ? (
                    <>
                      <td><bdi dir="ltr">{l.unit != null && l.cur ? `${money(l.unit)} ${l.cur}` : "—"}</bdi></td>
                      <td><bdi dir="ltr">{l.unit != null && l.cur ? `${money(l.unit * l.qty)} ${l.cur}` : "—"}</bdi></td>
                    </>
                  ) : null}
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={doc === "invoice" ? 4 : 2}>—</td>
              </tr>
            )}
          </tbody>
        </table>
      ) : null}

      {doc === "invoice" ? (
        <table style={{ maxWidth: "95mm", marginInlineStart: "auto" }}>
          <tbody>
            <tr>
              <th>قيمة البضاعة · Goods</th>
              <td><bdi dir="ltr">{goodsTotal != null && goodsCur ? `${money(goodsTotal)} ${goodsCur}` : "—"}</bdi></td>
            </tr>
            <tr>
              <th>الشحن · Shipping</th>
              <td><bdi dir="ltr">{shipCur ? `${money(shipping)} ${shipCur}` : "—"}</bdi></td>
            </tr>
            {grand != null ? (
              <tr>
                <th>المجموع · Total</th>
                <td><b><bdi dir="ltr">{money(grand)} {goodsCur}</bdi></b></td>
              </tr>
            ) : null}
            {s.declaredValue != null ? (
              <tr>
                <th>القيمة المصرّح بها · Declared value</th>
                <td><bdi dir="ltr">{money(Number(s.declaredValue))} {shipCur ?? ""}</bdi></td>
              </tr>
            ) : null}
          </tbody>
        </table>
      ) : null}
    </main>
  );
}
