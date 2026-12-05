"use client";

import { Check as CheckIcon } from "lucide-react";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  CreditCard,
  FileText,
  MessageCircle,
  PartyPopper,
  ShieldCheck,
  Truck,
} from "lucide-react";
import {
  traderCancelDealAction,
  traderClaimDealPaymentAction,
  traderConfirmDealPaymentAction,
  traderCompleteDealAction,
} from "@/app/deal-actions";
import type { DealPhase } from "@/lib/deals/constants";
import { DecisionButton } from "@/components/trader/decision-button";
import { DiscussLinks } from "@/components/trader/discuss-links";
import { cn } from "@/lib/utils";

const STEPS: { key: DealPhase; label: string; Icon: typeof ShieldCheck }[] = [
  { key: "payment", label: "الفاتورة والدفع", Icon: CreditCard },
  { key: "shipping", label: "تجهيز الشحن", Icon: ShieldCheck },
  { key: "ready_to_complete", label: "الشحن", Icon: Truck },
  { key: "completed", label: "اكتملت", Icon: PartyPopper },
];
const RANK: Record<string, number> = {
  payment: 0,
  shipping: 1,
  ready_to_complete: 2,
  completed: 3,
};

/**
 * Trader side after price agreement: discuss payment in chat (not «I paid»),
 * then follow shipping until the deal is closed.
 */
export function TraderDealPhaseCard({
  dealId,
  phase,
  invoiceUrl,
  whatsAppDeepLink,
  claimed,
  paymentConfirmed,
  paidReported,
  carrier,
  tracking,
}: {
  dealId: string;
  phase: DealPhase;
  invoiceUrl: string | null;
  whatsAppDeepLink: string | null;
  claimed: boolean;
  paymentConfirmed: boolean;
  paidReported: boolean;
  carrier: string | null;
  tracking: string | null;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function discuss(via: "platform" | "whatsapp") {
    const fd = new FormData();
    fd.set("dealId", dealId);
    fd.set("via", via);
    start(async () => {
      setError(null);
      const res = await traderClaimDealPaymentAction(fd);
      if (!res.ok) return void setError("تعذّر الإرسال، أعد المحاولة");
      if (via === "platform") return void router.push("/trader/messages");
      router.refresh();
    });
  }

  function confirmReceipt() {
    const fd = new FormData();
    fd.set("dealId", dealId);
    start(async () => {
      setError(null);
      const res = await traderConfirmDealPaymentAction(fd);
      if (!res.ok) return void setError("تعذّر الإرسال، أعد المحاولة");
      router.refresh();
    });
  }

  function closeDeal() {
    const fd = new FormData();
    fd.set("dealId", dealId);
    start(async () => {
      setError(null);
      const res = await traderCompleteDealAction(fd);
      if (!res.ok) return void setError("تعذّر إغلاق الصفقة، أعد المحاولة");
      router.refresh();
    });
  }

  const cur = RANK[phase] ?? 0;
  const tile =
    "group flex flex-col items-start gap-2 rounded-2xl border p-4 text-start transition-[transform,box-shadow] duration-150 hover:-translate-y-0.5 hover:shadow-lg disabled:opacity-60";

  return (
    <section
      className="rounded-3xl border p-5 sm:p-6"
      style={{
        borderColor: "color-mix(in srgb, var(--rad-ac, #8a52c4) 40%, var(--rad-bd))",
        background:
          "linear-gradient(160deg, color-mix(in srgb, var(--rad-ac, #8a52c4) 10%, var(--rad-surface, transparent)), var(--rad-surface, transparent))",
      }}
      aria-label="الخطوة التالية في صفقتك"
    >
      <ol className="mb-5 grid grid-cols-4 gap-1.5 text-center text-[11.5px] font-medium">
        {STEPS.map(({ key, label, Icon }) => {
          const r = RANK[key]!;
          const done = r < cur || phase === "completed";
          const now = r === cur && phase !== "completed";
          return (
            <li
              key={key}
              className={cn(
                "flex flex-col items-center gap-1 rounded-xl border px-1 py-2",
                !done && !now && "opacity-50"
              )}
              style={{
                borderColor: now ? "var(--rad-ac, #8a52c4)" : "var(--rad-bd)",
                background: now
                  ? "color-mix(in srgb, var(--rad-ac, #8a52c4) 14%, transparent)"
                  : "transparent",
              }}
            >
              {done ? (
                <CheckCircle2 className="size-4 text-[#2e9d6a]" aria-hidden />
              ) : (
                <Icon className="size-4" aria-hidden />
              )}
              {label}
            </li>
          );
        })}
      </ol>

      {phase === "payment" ? (
        <div className="space-y-4">
          <div>
            <h2 className="text-lg font-semibold text-[color:var(--rad-tx)]">
              تم الاتفاق — ناقش الدفع مع الإدارة
            </h2>
            <p className="mt-1 text-sm text-[color:var(--rad-tx2)]">
              {invoiceUrl
                ? "فاتورتك جاهزة. افتح المحادثة مع الإدارة للاتفاق على آلية التحويل — النقر هنا لا يُتمّ الدفع تلقائياً."
                : "نجهّز فاتورتك الآن وسيصلك رابطها في الرسائل فور إصدارها."}
            </p>
          </div>
          {invoiceUrl ? (
            <a
              className="rad-btn rad-pri inline-flex"
              href={invoiceUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              <FileText className="size-4" aria-hidden /> عرض الفاتورة / تحميل PDF
            </a>
          ) : null}
          {invoiceUrl && !claimed ? (
            <div className="grid gap-3 sm:grid-cols-2">
              <button
                type="button"
                disabled={pending}
                onClick={() => discuss("platform")}
                className={tile}
                style={{
                  borderColor: "var(--rad-ac, #8a52c4)",
                  background: "color-mix(in srgb, var(--rad-ac, #8a52c4) 12%, transparent)",
                }}
              >
                <ShieldCheck className="size-6 text-[var(--rad-ac,#8a52c4)]" aria-hidden />
                <b className="text-[15px] text-[color:var(--rad-tx)]">ناقش الدفع على المنصة</b>
                <span className="text-xs text-[color:var(--rad-tx2)]">
                  يفتح محادثة الفريق للاتفاق على التحويل.
                </span>
              </button>
              {whatsAppDeepLink ? (
                <a
                  href={whatsAppDeepLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => discuss("whatsapp")}
                  className={tile}
                  style={{ borderColor: "var(--rad-bd)" }}
                >
                  <MessageCircle className="size-6 text-[#25a366]" aria-hidden />
                  <b className="text-[15px] text-[color:var(--rad-tx)]">ناقش الدفع عبر واتساب</b>
                  <span className="text-xs text-[color:var(--rad-tx2)]">
                    يفتح واتساب برسالة جاهزة لفريق RARE OUD.
                  </span>
                </a>
              ) : null}
            </div>
          ) : null}
          {claimed && !paymentConfirmed ? (
            <div className="space-y-3">
              <p role="status" className="text-sm font-medium text-[#2e9d6a]">
                <CheckIcon className="me-1 inline size-4 align-text-bottom" aria-hidden />
                {paidReported ? "وصلنا إشعارك بالدفع — بانتظار تأكيد الإدارة لاستلامه." : "وصلنا طلبك لمناقشة الدفع — الفريق يتابع معك."}
              </p>
              <DiscussLinks whatsAppDeepLink={whatsAppDeepLink} />
              {paidReported ? null : (
                <button type="button" disabled={pending} onClick={confirmReceipt} className="rad-btn rad-gh">
                  أرسلتُ الدفعة
                </button>
              )}
            </div>
          ) : null}
        </div>
      ) : null}

      {phase === "payment" ? (
        <div className="mt-4 flex flex-wrap border-t border-[color:var(--rad-bd)] pt-4">
          <DecisionButton
            action={traderCancelDealAction}
            fields={{ dealId }}
            label="إلغاء الصفقة"
            title="إلغاء الصفقة؟"
            body="تُغلق الصفقة قبل الدفع ولا يمكن إعادة فتحها."
            confirmLabel="إلغاء الصفقة"
            destructive
            withReason
          />
        </div>
      ) : null}

      {phase === "shipping" ? (
        <div>
          <h2 className="text-lg font-semibold text-[color:var(--rad-tx)]">
            استلمنا دفعتك — نجهّز الشحن
          </h2>
          <p className="mt-1 text-sm text-[color:var(--rad-tx2)]">
            سنخبرك فور خروج الشحنة مع بيانات الناقل.
          </p>
          {invoiceUrl ? (
            <a
              className="rad-btn rad-gh mt-3 inline-flex"
              href={invoiceUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              <FileText className="size-4" aria-hidden /> الفاتورة
            </a>
          ) : null}
        </div>
      ) : null}

      {phase === "ready_to_complete" ? (
        <div className="space-y-3">
          <div>
            <h2 className="text-lg font-semibold text-[color:var(--rad-tx)]">
              {carrier === "تسليم مباشر" ? "جاهزة للإغلاق" : "شُحنت صفقتك"}
            </h2>
            <p className="mt-1 text-sm text-[color:var(--rad-tx2)]">
              {carrier && carrier !== "تسليم مباشر" ? `الناقل: ${carrier}` : ""}
              {tracking ? ` · رقم التتبع: ${tracking}` : ""}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {invoiceUrl ? (
              <a
                className="rad-btn rad-gh inline-flex"
                href={invoiceUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                <FileText className="size-4" aria-hidden /> الفاتورة
              </a>
            ) : null}
            <button
              type="button"
              disabled={pending}
              onClick={closeDeal}
              className="rad-btn rad-pri"
            >
              إغلاق الصفقة
            </button>
          </div>
        </div>
      ) : null}

      {phase === "completed" ? (
        <div>
          <h2 className="text-lg font-semibold text-[color:var(--rad-tx)]">
            أُغلقت الصفقة — شكراً لتعاملك معنا
          </h2>
          {invoiceUrl ? (
            <a
              className="rad-btn rad-gh mt-3 inline-flex"
              href={invoiceUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              <FileText className="size-4" aria-hidden /> الفاتورة
            </a>
          ) : null}
        </div>
      ) : null}

      {error ? (
        <p role="alert" className="mt-3 text-sm font-medium text-[color:var(--ro-danger-700)]">
          {error}
        </p>
      ) : null}
    </section>
  );
}
