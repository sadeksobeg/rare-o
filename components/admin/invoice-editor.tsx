"use client";

import { useMemo, useState, useTransition, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { ExternalLink, Plus, RotateCcw, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { adminInvoiceAction } from "@/app/invoice-actions";
import { InvoiceArticle } from "@/components/invoice/invoice-article";
import { INVOICE_CSS } from "@/components/invoice/invoice-css";
import { Card, CardHeader } from "@/components/ui-kit";
import { ConfirmDialog } from "@/components/ui/dialog";
import {
  invoiceContentSchema,
  invoiceTotals,
  type InvoiceContent,
  type InvoiceKind,
  type InvoiceMeta,
} from "@/lib/invoices/content";
import { useUnsavedGuard } from "@/lib/ui/use-unsaved-guard";

const ERR: Record<string, string> = {
  INVOICE_LOCKED: "استُلمت الدفعة أو أُغلق الطلب — الفاتورة نهائية",
  INVALID: "أكمل الحقول المطلوبة وتأكد من الأرقام",
  INVALID_TRANSITION: "لا يمكن الإصدار في هذه المرحلة",
  UNAUTHORIZED: "انتهت الجلسة، سجّل الدخول من جديد",
};

const input =
  "h-11 w-full rounded-[10px] border border-[color:var(--rad-bd2)] bg-[color:var(--rad-surface)] px-3 text-sm text-[color:var(--rad-tx)] disabled:opacity-60";

function F({ label, children, className }: { label: string; children: ReactNode; className?: string }) {
  return (
    <label className={`block space-y-1 text-xs font-semibold text-[color:var(--rad-tx2)] ${className ?? ""}`}>
      <span>{label}</span>
      {children}
    </label>
  );
}

/** Number field that can be emptied while typing. */
function Num({
  value,
  onChange,
  disabled,
  label,
  integer,
}: {
  value: number | null;
  onChange: (v: number | null) => void;
  disabled?: boolean;
  label: string;
  integer?: boolean;
}) {
  const [raw, setRaw] = useState(value == null ? "" : String(value));
  return (
    <input
      className={`${input} tabular-nums`}
      dir="ltr"
      inputMode={integer ? "numeric" : "decimal"}
      aria-label={label}
      disabled={disabled}
      value={raw}
      onChange={(e) => {
        const v = e.target.value.replace(/[^\d.]/g, "");
        setRaw(v);
        onChange(v === "" || Number.isNaN(Number(v)) ? null : Number(v));
      }}
    />
  );
}

export function InvoiceEditor(p: {
  kind: InvoiceKind;
  id: string;
  content: InvoiceContent;
  original: InvoiceContent;
  meta: InvoiceMeta;
  locked: boolean;
  issued: boolean;
  hasDraft: boolean;
  canIssue: boolean;
  publicPath: string | null;
}) {
  const router = useRouter();
  const [c, setC] = useState(p.content);
  const [saved, setSaved] = useState(JSON.stringify(p.content));
  const [gen, setGen] = useState(0);
  const [pending, start] = useTransition();
  const [confirm, setConfirm] = useState<"issue" | "discard" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const dirty = JSON.stringify(c) !== saved;
  useUnsavedGuard(dirty);
  const valid = invoiceContentSchema.safeParse(c).success;
  const t = useMemo(() => invoiceTotals(c), [c]);
  const base = useMemo(() => invoiceTotals(p.original), [p.original]);
  const diff = Math.round((t.total - base.total) * 100) / 100;
  const off = p.locked || pending;
  const set = (patch: Partial<InvoiceContent>) => setC((x) => ({ ...x, ...patch }));
  const line = (i: number, patch: Partial<InvoiceContent["lines"][number]>) =>
    set({ lines: c.lines.map((l, k) => (k === i ? { ...l, ...patch } : l)) });

  function run(intent: "save" | "issue" | "discard") {
    start(async () => {
      setError(null);
      const res = await adminInvoiceAction(p.kind, p.id, intent, c);
      if (!res.ok) {
        setError(ERR[res.error] ?? (res.error.startsWith("NOT_READY") ? "لا يمكن الإصدار في هذه المرحلة" : "تعذّر التنفيذ"));
        return;
      }
      if (intent === "discard") {
        setC(p.original);
        setSaved(JSON.stringify(p.original));
        setGen((g) => g + 1);
        toast.success("عادت الفاتورة إلى بيانات الطلب");
      } else {
        setSaved(JSON.stringify(c));
        toast.success(
          intent === "save"
            ? "حُفظت المسودة"
            : p.kind === "retail"
              ? "اعتُمدت الفاتورة وهي ظاهرة للعميل"
              : "صدرت الفاتورة وأُرسلت للتاجر"
        );
      }
      router.refresh();
    });
  }

  return (
    <div className="grid gap-5 min-[1180px]:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
      <div className="space-y-4" key={gen}>
        {p.locked ? (
          <p role="status" className="rounded-xl border border-[color:var(--rad-bd)] p-3 text-sm">
            استُلمت الدفعة أو أُغلق الطلب، فالفاتورة نهائية ولا تُعدَّل.
          </p>
        ) : null}
        <Card padded={false}>
          <CardHeader title="الفاتورة والعميل" />
          <div className="rad-cb2 grid gap-3 sm:grid-cols-2">
            <F label="عنوان الفاتورة">
              <input className={input} disabled={off} maxLength={80} value={c.title} onChange={(e) => set({ title: e.target.value })} />
            </F>
            <F label="العملة">
              <select
                className={input}
                disabled={off}
                value={c.currency}
                onChange={(e) => set({ currency: e.target.value as InvoiceContent["currency"] })}
              >
                <option value="USD">USD</option>
                <option value="SYP">SYP</option>
              </select>
            </F>
            <F label="الاسم">
              <input className={input} disabled={off} maxLength={160} value={c.billTo.name} onChange={(e) => set({ billTo: { ...c.billTo, name: e.target.value } })} />
            </F>
            <F label="الشركة (اختياري)">
              <input className={input} disabled={off} maxLength={160} value={c.billTo.company} onChange={(e) => set({ billTo: { ...c.billTo, company: e.target.value } })} />
            </F>
            <F label="الهاتف">
              <input className={input} dir="ltr" disabled={off} maxLength={40} value={c.billTo.phone} onChange={(e) => set({ billTo: { ...c.billTo, phone: e.target.value } })} />
            </F>
            <F label="العنوان / الوجهة">
              <input className={input} disabled={off} maxLength={300} value={c.billTo.address} onChange={(e) => set({ billTo: { ...c.billTo, address: e.target.value } })} />
            </F>
            <F label="تاريخ الاستحقاق (اختياري)">
              <input className={input} type="date" dir="ltr" disabled={off} value={c.dueDate} onChange={(e) => set({ dueDate: e.target.value })} />
            </F>
          </div>
        </Card>

        <Card padded={false}>
          <CardHeader title="البنود" count={c.lines.length} />
          <div className="rad-cb2 space-y-3">
            {c.lines.map((l, i) => (
              <div key={`${i}-${c.lines.length}`} className="grid grid-cols-[1fr_1fr_44px] items-end gap-2 rounded-xl border border-[color:var(--rad-bd)] p-3 sm:grid-cols-[minmax(0,1fr)_92px_132px_44px]">
                <F label="الوصف" className="col-span-3 sm:col-span-1">
                  <input className={input} disabled={off} maxLength={400} value={l.description} onChange={(e) => line(i, { description: e.target.value })} />
                </F>
                <F label="الكمية">
                  <Num label={`كمية البند ${i + 1}`} disabled={off} value={l.quantity} onChange={(v) => line(i, { quantity: v ?? 0 })} />
                </F>
                <F label="سعر الوحدة">
                  <Num label={`سعر البند ${i + 1}`} disabled={off} value={l.unit} onChange={(v) => line(i, { unit: v ?? 0 })} />
                </F>
                <button
                  type="button"
                  className="rad-ib"
                  aria-label={`حذف البند ${i + 1}`}
                  disabled={off || c.lines.length === 1}
                  onClick={() => set({ lines: c.lines.filter((_, k) => k !== i) })}
                >
                  <Trash2 className="size-4" strokeWidth={1.5} aria-hidden />
                </button>
              </div>
            ))}
            <button type="button" className="rad-btn rad-gh rad-sm" disabled={off || c.lines.length >= 60} onClick={() => set({ lines: [...c.lines, { description: "", quantity: 1, unit: 0 }] })}>
              <Plus className="size-4" aria-hidden /> بند جديد
            </button>
          </div>
        </Card>

        <Card padded={false}>
          <CardHeader title="الخصم والرسوم" />
          <div className="rad-cb2 grid gap-3 sm:grid-cols-2">
            <F label="قيمة الخصم">
              <Num label="قيمة الخصم" disabled={off} value={c.discount.amount || null} onChange={(v) => set({ discount: { ...c.discount, amount: v ?? 0 } })} />
            </F>
            <F label="اسم الخصم">
              <input className={input} disabled={off} maxLength={80} value={c.discount.label} onChange={(e) => set({ discount: { ...c.discount, label: e.target.value } })} />
            </F>
            {p.kind === "brokerage" ? (
              <F label="عمولة الوساطة % (الأصل 2)" className="sm:col-span-2">
                <Num label="عمولة الوساطة" disabled={off} value={c.commissionPercent} onChange={(v) => set({ commissionPercent: v ?? 0 })} />
              </F>
            ) : null}
            <F label="الشحن (اتركه فارغاً إن لم يُحدَّد)">
              <Num label="قيمة الشحن" disabled={off} value={c.shipping.amount} onChange={(v) => set({ shipping: { ...c.shipping, amount: v } })} />
            </F>
            <F label="عملة الشحن">
              <select
                className={input}
                disabled={off}
                value={c.shipping.currency}
                onChange={(e) => set({ shipping: { ...c.shipping, currency: e.target.value as "USD" | "SYP" } })}
              >
                <option value="USD">USD</option>
                <option value="SYP">SYP</option>
              </select>
            </F>
            {c.extras.map((x, i) => (
              <div key={`${i}-${c.extras.length}`} className="col-span-full grid grid-cols-[minmax(0,1fr)_120px_44px] items-end gap-2">
                <F label="رسم إضافي">
                  <input className={input} disabled={off} maxLength={120} value={x.label} onChange={(e) => set({ extras: c.extras.map((y, k) => (k === i ? { ...y, label: e.target.value } : y)) })} />
                </F>
                <F label="القيمة">
                  <Num label={`قيمة الرسم ${i + 1}`} disabled={off} value={x.amount} onChange={(v) => set({ extras: c.extras.map((y, k) => (k === i ? { ...y, amount: v ?? 0 } : y)) })} />
                </F>
                <button type="button" className="rad-ib" aria-label={`حذف الرسم ${i + 1}`} disabled={off} onClick={() => set({ extras: c.extras.filter((_, k) => k !== i) })}>
                  <Trash2 className="size-4" strokeWidth={1.5} aria-hidden />
                </button>
              </div>
            ))}
            <div className="col-span-full">
              <button type="button" className="rad-btn rad-gh rad-sm" disabled={off || c.extras.length >= 12} onClick={() => set({ extras: [...c.extras, { label: "", amount: 0 }] })}>
                <Plus className="size-4" aria-hidden /> رسم إضافي
              </button>
            </div>
          </div>
        </Card>

        <Card padded={false}>
          <CardHeader title="الشروط والملاحظات" />
          <div className="rad-cb2 space-y-3">
            <F label="شروط الدفع">
              <textarea className={`${input} h-auto py-2.5`} rows={3} disabled={off} maxLength={600} value={c.paymentTerms} onChange={(e) => set({ paymentTerms: e.target.value })} />
            </F>
            <F label="ملاحظات تظهر على الفاتورة">
              <textarea className={`${input} h-auto py-2.5`} rows={3} disabled={off} maxLength={1500} value={c.notes} onChange={(e) => set({ notes: e.target.value })} />
            </F>
          </div>
        </Card>
      </div>

      <div className="space-y-3 min-[1180px]:sticky min-[1180px]:top-[76px] min-[1180px]:self-start">
        <div className="rad-card flex flex-wrap items-center gap-2 p-3">
          <div className="me-auto min-w-0">
            <p className="text-xs text-[color:var(--rad-tx3)]">الإجمالي</p>
            <p className="text-xl font-semibold tabular-nums">
              <bdi dir="ltr">
                {t.total.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} {c.currency}
              </bdi>
            </p>
            {diff !== 0 && c.currency === p.original.currency ? (
              <p className="text-xs text-[color:var(--rad-tx2)]">
                {diff > 0 ? "أعلى" : "أقل"} من بيانات الطلب بـ <bdi dir="ltr">{Math.abs(diff).toFixed(2)}</bdi>
              </p>
            ) : null}
          </div>
          {p.publicPath && p.issued ? (
            <a className="rad-btn rad-gh rad-sm" href={p.publicPath} target="_blank" rel="noopener noreferrer">
              <ExternalLink className="size-4" aria-hidden /> النسخة الصادرة
            </a>
          ) : null}
          {!p.locked ? (
            <>
              {p.hasDraft || dirty ? (
                <button type="button" className="rad-btn rad-gh rad-sm" disabled={pending} onClick={() => setConfirm("discard")}>
                  <RotateCcw className="size-4" aria-hidden /> بيانات الطلب
                </button>
              ) : null}
              <button type="button" className="rad-btn rad-gh rad-sm" disabled={pending || !valid || !dirty} onClick={() => run("save")}>
                حفظ مسودة
              </button>
              <button type="button" className="rad-btn rad-pri rad-sm" disabled={pending || !valid || !p.canIssue} onClick={() => setConfirm("issue")}>
                {p.kind === "retail" ? "اعتماد الفاتورة" : p.issued ? "إعادة الإصدار والإرسال" : "إصدار وإرسال"}
              </button>
            </>
          ) : null}
          {!p.locked && !p.canIssue ? (
            <p className="w-full text-xs text-[color:var(--rad-tx3)]">يُتاح الإصدار عند وصول الطلب إلى مرحلة الدفع. يمكنك تجهيز المسودة الآن.</p>
          ) : null}
          {!valid ? <p className="w-full text-xs text-[color:var(--rad-err)]">أكمل الاسم والعنوان ووصف كل بند وكميته.</p> : null}
          {error ? (
            <p role="alert" className="w-full text-sm text-[color:var(--rad-err)]">
              {error}
            </p>
          ) : null}
        </div>
        <div className="inv-preview" aria-label="معاينة الفاتورة">
          <style dangerouslySetInnerHTML={{ __html: INVOICE_CSS }} />
          <InvoiceArticle content={c} meta={p.meta} />
        </div>
      </div>

      <ConfirmDialog
        open={confirm !== null}
        onClose={() => setConfirm(null)}
        onConfirm={() => {
          const i = confirm;
          setConfirm(null);
          if (i) run(i);
        }}
        title={confirm === "discard" ? "العودة إلى بيانات الطلب؟" : "إصدار الفاتورة بهذا المحتوى؟"}
        body={
          confirm === "discard"
            ? "تُحذف تعديلات المسودة. النسخة الصادرة، إن وُجدت، تبقى كما هي."
            : `الإجمالي ${t.total.toFixed(2)} ${c.currency}. ${p.kind === "retail" ? "تظهر للعميل من صفحة طلبه." : "تصل للتاجر في محادثته، وتحلّ محل أي نسخة سابقة."}`
        }
        confirmLabel={confirm === "discard" ? "حذف المسودة" : "إصدار"}
        cancelLabel="رجوع"
        pending={pending}
        destructive={confirm === "discard"}
      />
    </div>
  );
}
