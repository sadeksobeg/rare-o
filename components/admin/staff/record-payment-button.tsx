"use client";

import { Banknote, Building2, Receipt, Send } from "lucide-react";
import { useRouter } from "next/navigation";
import { useActionState, useEffect, useState } from "react";
import { toast } from "sonner";
import type { ActionResult } from "@/app/actions";
import { recordStaffPaymentAction } from "@/app/staff-actions";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui-kit/field";
import { Modal } from "@/components/ui-kit/modal";
import type { StaffCopy } from "@/lib/staff/copy";

/** Support records one month's payment (cash / bank / remittance) against the retainer. */
export function RecordPaymentButton({
  subscriptionId,
  unpaidMonths,
  defaultMonth,
  amount,
  currency,
  today,
  c,
  compact = false,
}: {
  subscriptionId: string;
  unpaidMonths: string[];
  defaultMonth: string;
  amount: string;
  currency: string;
  today: string;
  c: StaffCopy;
  compact?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [formKey, setFormKey] = useState(0);
  const [state, action, pending] = useActionState<ActionResult | null, FormData>(
    recordStaffPaymentAction,
    null
  );
  const router = useRouter();
  useEffect(() => {
    if (state?.ok) {
      setOpen(false);
      setFormKey((k) => k + 1);
      toast.success(c.record);
      router.refresh();
    }
  }, [state, c.record, router]);
  const err = state && !state.ok ? c.errors[state.error as keyof StaffCopy["errors"]] ?? c.errors.failed : null;
  if (unpaidMonths.length === 0) return null;

  return (
    <>
      <button
        type="button"
        className={compact ? "rad-btn rad-gh rad-sm" : "rad-btn rad-pri rad-sm"}
        onClick={() => setOpen(true)}
      >
        <Receipt className="size-4" strokeWidth={1.5} aria-hidden />
        {c.record}
      </button>
      <Modal
        open={open}
        onClose={() => !pending && setOpen(false)}
        title={c.recordTitle}
        className="max-w-[560px]"
        actions={
          <>
            <Button type="button" variant="secondary" size="sm" onClick={() => setOpen(false)} disabled={pending}>
              {c.cancel}
            </Button>
            <Button type="submit" form={`pay-${subscriptionId}`} size="sm" loading={pending}>
              {c.record}
            </Button>
          </>
        }
      >
        <p className="rad-dim mb-3 text-sm leading-relaxed">{c.recordLead}</p>
        <p className="rad-dim mb-4 text-sm leading-relaxed">{c.noOnlinePay}</p>
        <form id={`pay-${subscriptionId}`} key={formKey} action={action} className="grid gap-4 sm:grid-cols-2">
          <input type="hidden" name="subscriptionId" value={subscriptionId} />
          <Field label={c.month}>
            <Select name="periodMonth" defaultValue={defaultMonth} dir="ltr">
              {unpaidMonths.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </Select>
          </Field>
          <Field label={`${c.amount} (${currency})`}>
            <Input name="amount" type="number" min="0.01" step="0.01" required defaultValue={amount} dir="ltr" />
          </Field>
          <Field label={c.paidAt}>
            <Input name="paidAt" type="date" required defaultValue={today} dir="ltr" />
          </Field>
          <Field label={c.method}>
            <Select name="method" defaultValue="cash" required aria-describedby="pay-method-hint">
              <option value="cash">{c.methodCash}</option>
              <option value="bank">{c.methodBank}</option>
              <option value="remittance">{c.methodRemittance}</option>
            </Select>
          </Field>
          <p id="pay-method-hint" className="rad-dim sm:col-span-2 -mt-2 flex flex-wrap gap-3 text-xs">
            <span className="inline-flex items-center gap-1.5">
              <Banknote className="size-3.5" strokeWidth={1.5} aria-hidden />
              {c.methodCash}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Building2 className="size-3.5" strokeWidth={1.5} aria-hidden />
              {c.methodBank}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Send className="size-3.5" strokeWidth={1.5} aria-hidden />
              {c.methodRemittance}
            </span>
          </p>
          <Field label={c.reference} className="sm:col-span-2">
            <Input name="reference" maxLength={120} dir="ltr" placeholder={c.methodHint} />
          </Field>
          <Field label={c.note} className="sm:col-span-2">
            <Textarea name="note" rows={2} maxLength={500} />
          </Field>
          {err ? (
            <p className="rad-ferr sm:col-span-2" role="alert">
              {err}
            </p>
          ) : null}
        </form>
      </Modal>
    </>
  );
}
