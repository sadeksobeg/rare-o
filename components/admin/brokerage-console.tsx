"use client";

import { Check as CheckIcon } from "lucide-react";
import Link from "next/link";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  adminBrokerageTransitionAction,
  adminConfirmBrokeragePaymentAction,
  adminRequestBrokeragePhotosAction,
  adminSendBrokerageInvoiceAction,
} from "@/app/brokerage-actions";
import { InspectionStudio } from "@/components/admin/inspection-studio";
import type { TraderChatLinks } from "@/components/admin/trader-chat-actions";
import { ConfirmDialog } from "@/components/ui/dialog";
import { TextField } from "@/components/ui/text-field";
import { canAdminTransition } from "@/lib/brokerage/status";
import { buysAtScore, checklistScore, parseChecklist } from "@/lib/brokerage/inspection";
import { ScoreVerdict } from "@/components/brokerage/score-verdict";
import { formErrorClass } from "@/lib/ui/form-classes";

const ERR: Record<string, string> = {
  INVALID_TRANSITION: "هذا الانتقال غير متاح في المرحلة الحالية",
  TRADER_APPROVAL_REQUIRED: "بانتظار موافقة التاجر على نتيجة المعاينة",
  SCORE_BELOW_BUY: "السكور 60 أو أقل — لا نشتري هذه القطعة",
  INSPECTION_REPORT_REQUIRED: "احفظ تقرير المعاينة أولاً",
  INSPECTION_DATE_REQUIRED: "حدّد موعد المعاينة",
  PAYMENT_REQUIRED: "لا شحن قبل تأكيد الدفع",
  PURCHASE_REQUIRED: "سجّل شراء القطعة أولاً",
  CARRIER_REQUIRED: "اسم شركة الشحن مطلوب",
  INVOICE_REQUIRED: "أرسل الفاتورة للتاجر أولاً",
  ALREADY_PURCHASED: "اشتُريت القطعة، فلا يمكن إلغاء الطلب",
  NOTE_REQUIRED: "اكتب ما تحتاجه من التاجر",
  PHOTOS_NOT_ALLOWED: "لا يمكن طلب صور في هذه المرحلة",
  NOT_FOUND: "الطلب غير موجود",
};
const WA: Record<string, string> = {
  NO_CONVERSATION: "لا توجد محادثة واتساب مع التاجر",
  WHATSAPP_DOWN: "واتساب غير متصل",
  BLOCKED: "محادثة التاجر محظورة",
  RATE_LIMITED: "حد الإرسال — حاول لاحقاً",
  FAILED: "تعذّر الإرسال",
};

type Res = { ok: boolean; error?: string; data?: unknown };

export function BrokerageConsole({
  requestId,
  status,
  invoiceUrl,
  paidClaimed,
  inspection,
  hasPurchased,
  paymentConfirmed,
  inspectionApproved,
}: {
  requestId: string;
  status: string;
  invoiceUrl: string | null;
  paidClaimed: { via: string | null } | null;
  inspection: { grade: string; notesAr: string; verdictAr: string; checklist: string } | null;
  hasPurchased: boolean;
  paymentConfirmed: boolean;
  inspectionApproved: { via: string | null } | null;
  /** @deprecated chat lives once in the detail rail TraderChatCard */
  chat?: TraderChatLinks | null;
}) {
  const router = useRouter();
  const score = checklistScore(parseChecklist(inspection?.checklist) ?? []);
  const traderOk = Boolean(inspectionApproved);
  const canBuy = buysAtScore(score) && traderOk;
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<null | { to: string; title: string; body: string; label: string; destructive: boolean; needsReason?: boolean }>(null);
  const [reason, setReason] = useState("");
  const [photoNote, setPhotoNote] = useState("");
  const [photoOpen, setPhotoOpen] = useState(false);

  function report(res: Res, okText: string) {
    if (!res.ok) {
      const code = res.error ?? "";
      setError(ERR[code] ?? (code && code.length < 80 ? code : "تعذّر التنفيذ"));
      return;
    }
    const n = (res.data as { notified?: string } | undefined)?.notified;
    let tail = "";
    if (n) {
      const [plat, wa] = n.split(":");
      tail =
        plat === "platform" && wa === "sent"
          ? " — وأُرسلت للتاجر عبر المنصة وواتساب"
          : plat === "platform"
            ? ` — وأُرسلت للتاجر عبر المنصة (تعذّر واتساب: ${WA[wa ?? ""] ?? wa})`
            : "";
    }
    toast.success(okText + tail);
    router.refresh();
  }

  function run(fn: () => Promise<Res>, okText: string) {
    start(async () => {
      setError(null);
      report(await fn(), okText);
    });
  }

  function move(to: string, okText: string, extra: Record<string, string> = {}) {
    const fd = new FormData();
    fd.set("id", requestId);
    fd.set("toStatus", to);
    for (const [k, v] of Object.entries(extra)) if (v) fd.set(k, v);
    run(() => adminBrokerageTransitionAction(null, fd), okText);
  }

  const terminal = ["CLOSED", "DECLINED", "REJECTED", "CANCELLED"].includes(status);
  const blockPhotos = terminal || status === "DELIVERED";

  const btn = (label: string, onClick: () => void, kind: "pri" | "gh" = "pri", disabled = false) => (
    <button type="button" className={`rad-btn rad-${kind} rad-sm`} disabled={pending || disabled} onClick={onClick}>
      {label}
    </button>
  );

  const declineBtn = (label = "رفض الطلب") =>
    canAdminTransition(status, "DECLINED") && !hasPurchased
      ? btn(label, () => setConfirm({ to: "DECLINED", title: "رفض هذا الطلب؟", body: paymentConfirmed ? "سيُبلَّغ التاجر، ويُسجَّل المبلغ المستلم واجب الإعادة." : "سيُبلَّغ التاجر بالرفض. اكتب السبب (اختياري).", label: "رفض", destructive: true, needsReason: true }), "gh")
      : null;
  const cancelBtn = canAdminTransition(status, "CANCELLED") && !hasPurchased
    ? btn("إلغاء الطلب", () => setConfirm({ to: "CANCELLED", title: "إلغاء هذا الطلب؟", body: paymentConfirmed ? "سيُبلَّغ التاجر، ويُسجَّل المبلغ المستلم واجب الإعادة." : "سيُبلَّغ التاجر بالإلغاء.", needsReason: true, label: "إلغاء الطلب", destructive: true }), "gh")
    : null;

  return (
    <div className="space-y-5">
      {/* ---- stage-specific main action ---- */}
      {status === "SUBMITTED" || status === "NEEDS_INFO" ? (
        <div className="space-y-3">
          <p className="text-sm">
            <b>{status === "NEEDS_INFO" ? "بانتظار رد التاجر على طلب المعلومات." : "طلب جديد بانتظار قرارك."}</b>{" "}
            راجع التفاصيل والصور، ثم اقبل الطلب — الدفع الآمن يأتي قبل المعاينة.
          </p>
          <div className="flex flex-wrap gap-2">
            {btn("قبول الطلب", () => move("ACCEPTED", "قُبل الطلب"))}
            {status === "SUBMITTED" ? btn("طلب معلومات إضافية", () => setConfirm({ to: "NEEDS_INFO", title: "طلب معلومات من التاجر", body: "اكتب ما تحتاجه — يصل للتاجر على المنصة وواتساب.", label: "إرسال الطلب", destructive: false, needsReason: true }), "gh") : null}
            {declineBtn()}
          </div>
        </div>
      ) : null}

      {status === "ACCEPTED" ? (
        <div className="space-y-3">
          <p className="text-sm">
            <b>قُبل الطلب.</b> الدفع الآمن يتم من خلالنا قبل المعاينة. افتح مرحلة الدفع لتصدر الفاتورة.
          </p>
          {btn("فتح الدفع الآمن", () => move("AWAITING_PAYMENT", "فُتحت مرحلة الدفع الآمن"), "pri")}
          {declineBtn()}
        </div>
      ) : null}

      {status === "PAYMENT_CONFIRMED" && !hasPurchased ? (
        <form
          className="space-y-3"
          action={(fd) => {
            fd.set("id", requestId);
            fd.set("toStatus", "INSPECTION_SCHEDULED");
            run(() => adminBrokerageTransitionAction(null, fd), "حُدّد موعد المعاينة");
          }}
        >
          <p className="text-sm">
            <b>وصل الدفع.</b> حدّد موعد المعاينة. الشراء لا يُفتح إلا إذا تجاوز السكور 60.
          </p>
          <TextField name="inspectionAt" type="datetime-local" label="موعد المعاينة" required dense dir="ltr" />
          <TextField name="inspectionLocation" label="المكان" dense />
          <TextField name="inspectionAssignee" label="المعاين المسؤول" dense />
          <button type="submit" className="rad-btn rad-pri rad-sm" disabled={pending}>
            حفظ الموعد وإبلاغ التاجر
          </button>
        </form>
      ) : null}

      {status === "INSPECTION_SCHEDULED" || status === "INSPECTED" ? (
        <InspectionStudio
          requestId={requestId}
          initial={inspection}
          saved={status === "INSPECTED" || Boolean(inspection)}
          onSaved={(res) => report(res, "حُفظ تقرير المعاينة وأُبلغ التاجر")}
        />
      ) : null}

      {status === "INSPECTED" ? (
        <div className="space-y-3 border-t border-[color:var(--rad-bd)] pt-4">
          <ScoreVerdict score={score} />
          {traderOk ? (
            <p className="rounded-xl border border-[color:color-mix(in_srgb,#2e9d6a_35%,var(--rad-bd))] bg-[color:color-mix(in_srgb,#2e9d6a_10%,transparent)] px-3 py-2 text-sm font-medium text-[#2e9d6a]">
              وافق التاجر على تقرير المعاينة
              {inspectionApproved?.via ? ` عبر ${inspectionApproved.via === "whatsapp" ? "واتساب" : "المنصة"}` : ""}.
              الشراء يُفتح فقط إذا تجاوز السكور 60.
            </p>
          ) : (
            <p className="rounded-xl border border-[color:color-mix(in_srgb,#e0a030_40%,var(--rad-bd))] bg-[color:color-mix(in_srgb,#e0a030_12%,transparent)] px-3 py-2 text-sm font-medium text-[#c98a1a]">
              بانتظار موافقة التاجر على التقرير — الشراء مقفول حتى يعلن موافقته أو رفضه.
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            {btn(
              "تسجيل شراء القطعة",
              () => move("PURCHASED", "سُجّل شراء القطعة"),
              "pri",
              !canBuy
            )}
            {declineBtn(buysAtScore(score) ? "رفض بعد المعاينة" : "لا نشتري — إغلاق المعاينة")}
          </div>
        </div>
      ) : null}

      {status === "PURCHASED" && !paymentConfirmed ? (
        <div className="space-y-3">
          <p className="text-sm">
            <b>تم شراء القطعة.</b> إن لم يكن الدفع قد تم قبل المعاينة، افتح مرحلة الدفع الآن.
          </p>
          {btn("فتح مرحلة الدفع", () => move("AWAITING_PAYMENT", "فُتحت مرحلة الدفع"))}
        </div>
      ) : null}

      {status === "AWAITING_PAYMENT" ? (
        <div className="space-y-4">
          <p className="text-sm">
            <b>الدفع الآمن من خلالنا قبل المعاينة — لم تُشترَ القطعة بعد.</b> أرسل الفاتورة، ناقش آلية الدفع، وعند وصول التحويل أكّد الاستلام ثم جدول المعاينة.
          </p>
          {paidClaimed ? (
            <p
              role="status"
              className="rounded-lg border border-[color:var(--rad-bd)] p-3 text-sm"
              style={{ background: "color-mix(in srgb, var(--rad-ok, #2e9d6a) 12%, transparent)" }}
            >
              <CheckIcon className="me-1 inline size-4 align-text-bottom" aria-hidden />التاجر طلب مناقشة الدفع {paidClaimed.via === "whatsapp" ? "(عبر واتساب)" : "(عبر المنصة)"} — أكّد الاستلام عند وصول التحويل فقط.
            </p>
          ) : null}
          <div className="flex flex-wrap gap-2">
            {btn(invoiceUrl ? "إعادة إرسال الفاتورة في المحادثة" : "إرسال الفاتورة للتاجر في المحادثة", () => {
              const fd = new FormData();
              fd.set("id", requestId);
              run(() => adminSendBrokerageInvoiceAction(fd), "أُصدرت الفاتورة ووصلت رسالة للتاجر داخل المحادثة");
            })}
            <Link className="rad-btn rad-gh rad-sm" href={`/admin/invoices/brokerage/${requestId}`}>
              تحرير الفاتورة
            </Link>
            {invoiceUrl ? (
              <a className="rad-btn rad-gh rad-sm" href={invoiceUrl} target="_blank" rel="noopener noreferrer">
                عرض الفاتورة / طباعة
              </a>
            ) : null}
          </div>
          <div className="border-t border-[color:var(--rad-bd)] pt-4">
            {btn("تأكيد استلام الدفعة", () => setConfirm({ to: "__PAY__", title: "تأكيد استلام الدفعة؟", body: "تأكّد من وصول المبلغ قبل المتابعة. يُسجَّل الإجراء باسمك.", label: "تأكيد الاستلام", destructive: false }), "pri", !invoiceUrl)}
            {!invoiceUrl ? <p className="mt-1.5 text-xs opacity-70">يُفعَّل بعد إرسال الفاتورة.</p> : null}
          </div>
        </div>
      ) : null}

      {(status === "PAYMENT_CONFIRMED" && hasPurchased) || (status === "PURCHASED" && paymentConfirmed) ? (
        <form
          className="space-y-3"
          action={(fd) => {
            fd.set("id", requestId);
            fd.set("toStatus", "SHIPPED");
            run(() => adminBrokerageTransitionAction(null, fd), "سُجّل الشحن");
          }}
        >
          <p className="text-sm">
            <b>تم استلام الدفعة.</b> سجّل بيانات الشحن (رقم التتبع اختياري).
          </p>
          <TextField name="carrier" label="شركة الشحن" required dense />
          <TextField name="trackingRef" label="رقم التتبع (اختياري)" dense dir="ltr" />
          <button type="submit" className="rad-btn rad-pri rad-sm" disabled={pending}>
            حفظ الشحن وإبلاغ التاجر
          </button>
        </form>
      ) : null}

      {status === "SHIPPED" ? (
        <div className="space-y-3">
          <p className="text-sm">
            <b>الشحنة في الطريق.</b> أكّد التسليم عند وصولها للتاجر.
          </p>
          {btn("تأكيد التسليم", () => move("DELIVERED", "تم تأكيد التسليم"))}
        </div>
      ) : null}

      {status === "DELIVERED" ? (
        <div className="space-y-3">
          <p className="text-sm">
            <b>تم التسليم.</b> أغلق الطلب لإكماله.
          </p>
          {btn("إغلاق الطلب", () => move("CLOSED", "أُغلق الطلب"))}
        </div>
      ) : null}

      {/* legacy statuses keep their generic buttons */}
      {["APPROVED", "QUOTE_SENT"].includes(status) ? (
        <div className="flex flex-wrap gap-2">
          {canAdminTransition(status, "PURCHASED") ? btn("تسجيل الشراء", () => move("PURCHASED", "سُجّل الشراء")) : null}
          {declineBtn()}
        </div>
      ) : null}

      {terminal ? <p className="text-sm opacity-70">انتهى هذا الطلب.</p> : null}

      {/* ---- photo request (any open stage) ---- */}
      {!blockPhotos ? (
        <div className="space-y-3 border-t border-[color:var(--rad-bd)] pt-4">
          {photoOpen ? (
            <>
              <label className="block space-y-1.5 text-sm font-semibold">
                <span>ما الصور التي تحتاجها من التاجر؟</span>
                <textarea
                  rows={3}
                  value={photoNote}
                  onChange={(e) => setPhotoNote(e.target.value)}
                  placeholder="مثال: صورة للختم من الداخل، وصورتان للجسم من الجانبين"
                  className="w-full rounded-[10px] border border-[color:var(--rad-bd2)] bg-[color:var(--rad-surface)] px-3 py-2.5 text-sm font-medium"
                />
              </label>
              <div className="flex flex-wrap gap-2">
                {btn("إرسال طلب الصور للتاجر", () => {
                  const fd = new FormData();
                  fd.set("id", requestId);
                  fd.set("note", photoNote);
                  start(async () => {
                    setError(null);
                    const res = await adminRequestBrokeragePhotosAction(fd);
                    if (res.ok) {
                      setPhotoNote("");
                      setPhotoOpen(false);
                    }
                    report(res, "طُلبت الصور من التاجر");
                  });
                })}
                {btn("إلغاء", () => setPhotoOpen(false), "gh")}
              </div>
            </>
          ) : (
            btn("اطلب صوراً من التاجر", () => setPhotoOpen(true), "gh")
          )}
        </div>
      ) : null}

      {cancelBtn ? <div className="flex flex-wrap gap-2">{cancelBtn}</div> : null}

      {error ? (
        <p role="alert" className={formErrorClass}>
          {error}
        </p>
      ) : null}

      <ConfirmDialog
        open={confirm !== null}
        onClose={() => setConfirm(null)}
        onConfirm={() => {
          const c = confirm;
          if (!c) return;
          setConfirm(null);
          if (c.to === "__PAY__") {
            const fd = new FormData();
            fd.set("id", requestId);
            run(() => adminConfirmBrokeragePaymentAction(null, fd), "تم تأكيد استلام الدفعة");
          } else if (c.to === "NEEDS_INFO") {
            move("NEEDS_INFO", "طُلبت معلومات إضافية", { messageAr: reason });
          } else if (c.to === "DECLINED" || c.to === "CANCELLED") {
            move(c.to, c.to === "DECLINED" ? "رُفض الطلب" : "أُلغي الطلب", { declineReason: reason, messageAr: reason });
          } else {
            move(c.to, "تم");
          }
          setReason("");
        }}
        title={confirm?.title ?? ""}
        body={confirm?.body ?? ""}
        confirmLabel={confirm?.label ?? "تأكيد"}
        cancelLabel="رجوع"
        pending={pending}
        destructive={confirm?.destructive ?? false}
      >
        {confirm?.needsReason ? (
          <textarea
            rows={3}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            className="mt-3 w-full rounded-[10px] border border-[color:var(--rad-bd2)] bg-[color:var(--rad-surface)] px-3 py-2.5 text-sm"
            placeholder="السبب / التفاصيل"
          />
        ) : null}
      </ConfirmDialog>
    </div>
  );
}
