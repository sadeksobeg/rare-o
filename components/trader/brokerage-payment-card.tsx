"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, CreditCard, FileText, MessageCircle, ShieldCheck } from "lucide-react";
import { DiscussLinks } from "@/components/trader/discuss-links";
import { traderClaimBrokeragePaymentAction } from "@/app/brokerage-actions";

/**
 * Payment-first brokerage: discuss how to pay, then admin confirms receipt and schedules inspection.
 * There is no «I completed payment» claim — the trader opens a conversation about the method.
 */
export function BrokeragePaymentCard({
  requestId,
  invoiceUrl,
  whatsAppDeepLink,
  claimed,
  amount,
}: {
  requestId: string;
  invoiceUrl: string | null;
  whatsAppDeepLink: string | null;
  claimed: boolean;
  amount: { goods: number; discount: number; commission: number; shipping: number | null; extras: number; total: number; percent: number; currency: string } | null;
}) {
  const money = (v: number) => (
    <bdi dir="ltr">
      {v.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} {amount?.currency}
    </bdi>
  );
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function claim(via: "platform" | "whatsapp") {
    const fd = new FormData();
    fd.set("id", requestId);
    fd.set("via", via);
    start(async () => {
      setError(null);
      const res = await traderClaimBrokeragePaymentAction(fd);
      if (!res.ok) return void setError("تعذّر الإرسال، أعد المحاولة");
      if (via === "platform") return void router.push("/trader/messages");
      router.refresh();
    });
  }

  const tile =
    "flex flex-col items-start gap-2 rounded-2xl border p-4 text-start transition-[transform,box-shadow] duration-150 hover:-translate-y-0.5 hover:shadow-lg disabled:opacity-60";

  return (
    <section
      className="rounded-3xl border p-5 sm:p-6"
      style={{
        borderColor: "color-mix(in srgb, var(--rad-ac, #8a52c4) 40%, var(--rad-bd))",
        background:
          "linear-gradient(160deg, color-mix(in srgb, var(--rad-ac, #8a52c4) 10%, var(--rad-surface, transparent)), var(--rad-surface, transparent))",
      }}
      aria-label="الدفع الآمن"
    >
      <h2 className="flex items-center gap-2 text-lg font-semibold text-[color:var(--rad-tx)]">
        <CreditCard className="size-5 text-[var(--rad-ac,#8a52c4)]" aria-hidden />
        الدفع الآمن قبل المعاينة
      </h2>
      <p className="mt-1 text-sm text-[color:var(--rad-tx2)]">
        {invoiceUrl
          ? "فاتورتك جاهزة. تواصل معنا لنناقش آلية الدفع — بعد استلام الدفعة نجدول المعاينة. لسنا في مرحلة الشحن بعد."
          : "نجهّز فاتورتك الآن وسيصلك رابطها في الرسائل فور إصدارها."}
      </p>
      {amount ? (
        <dl className="mt-4 grid max-w-md grid-cols-[1fr_auto] gap-x-6 gap-y-1.5 text-sm text-[color:var(--rad-tx2)]">
          <dt>قيمة البضاعة</dt>
          <dd className="text-end tabular-nums">{money(amount.goods)}</dd>
          {amount.discount > 0 ? (
            <>
              <dt>خصم</dt>
              <dd className="text-end tabular-nums">- {money(amount.discount)}</dd>
            </>
          ) : null}
          {amount.commission > 0 ? (
            <>
              <dt>
                عمولة فحص الجودة <bdi dir="ltr">({amount.percent}%)</bdi>
              </dt>
              <dd className="text-end tabular-nums">{money(amount.commission)}</dd>
            </>
          ) : null}
          {amount.shipping ? (
            <>
              <dt>الشحن</dt>
              <dd className="text-end tabular-nums">{money(amount.shipping)}</dd>
            </>
          ) : null}
          {amount.extras > 0 ? (
            <>
              <dt>رسوم إضافية</dt>
              <dd className="text-end tabular-nums">{money(amount.extras)}</dd>
            </>
          ) : null}
          <dt className="font-semibold text-[color:var(--rad-tx)]">الإجمالي</dt>
          <dd className="text-end font-semibold tabular-nums text-[color:var(--rad-tx)]">{money(amount.total)}</dd>
        </dl>
      ) : null}
      {invoiceUrl ? (
        <a
          className="rad-btn rad-pri mt-4 inline-flex"
          href={invoiceUrl}
          target="_blank"
          rel="noopener noreferrer"
        >
          <FileText className="size-4" aria-hidden /> عرض الفاتورة / تحميل PDF
        </a>
      ) : null}
      {invoiceUrl && !claimed ? (
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <button
            type="button"
            disabled={pending}
            onClick={() => claim("platform")}
            className={tile}
            style={{
              borderColor: "var(--rad-ac, #8a52c4)",
              background: "color-mix(in srgb, var(--rad-ac, #8a52c4) 12%, transparent)",
            }}
          >
            <ShieldCheck className="size-6 text-[var(--rad-ac,#8a52c4)]" aria-hidden />
            <b className="text-[15px] text-[color:var(--rad-tx)]">ناقش الدفع على المنصة</b>
            <span className="text-xs text-[color:var(--rad-tx2)]">
              يفتح محادثة الفريق لنتفق على طريقة التحويل.
            </span>
          </button>
          {whatsAppDeepLink ? (
            <a
              href={whatsAppDeepLink}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => claim("whatsapp")}
              className={tile}
              style={{ borderColor: "var(--rad-bd)" }}
            >
              <MessageCircle className="size-6 text-[#25a366]" aria-hidden />
              <b className="text-[15px] text-[color:var(--rad-tx)]">ناقش الدفع عبر واتساب</b>
              <span className="text-xs text-[color:var(--rad-tx2)]">
                يفتح واتساب برسالة جاهزة تتضمن رقم الطلب.
              </span>
            </a>
          ) : null}
        </div>
      ) : null}
      {claimed ? (
        <>
          <p role="status" className="mt-4 flex items-center gap-2 text-sm font-medium text-[#2e9d6a]">
            <CheckCircle2 className="size-4" aria-hidden /> وصلنا طلبك لمناقشة الدفع — الفريق يتابع معك.
          </p>
          <DiscussLinks whatsAppDeepLink={whatsAppDeepLink} />
        </>
      ) : null}
      {error ? (
        <p role="alert" className="mt-3 text-sm font-medium text-[color:var(--ro-danger-700)]">
          {error}
        </p>
      ) : null}
    </section>
  );
}
