"use client";

import { useRouter } from "next/navigation";
import { useActionState, useEffect } from "react";
import { toast } from "sonner";
import type { ActionResult } from "@/app/actions";
import { saveStaffSubscriptionAction } from "@/app/staff-actions";
import { Button } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui-kit/field";
import type { StaffCopy } from "@/lib/staff/copy";

export type SubscriptionDraft = {
  title: string;
  monthlyFee: string;
  currency: string;
  startMonth: string;
  dueDay: number;
  active: boolean;
  note: string;
};

/** Owner sets up or edits a staff retainer (default 125 USD / month). */
export function SubscriptionForm({
  adminId,
  draft,
  c,
}: {
  adminId: string;
  draft: SubscriptionDraft;
  c: StaffCopy;
}) {
  const [state, action, pending] = useActionState<ActionResult | null, FormData>(
    saveStaffSubscriptionAction,
    null
  );
  const router = useRouter();
  useEffect(() => {
    if (state?.ok) {
      toast.success(c.save);
      router.refresh();
    }
  }, [state, c.save, router]);
  const err = state && !state.ok ? c.errors[state.error as keyof StaffCopy["errors"]] ?? c.errors.failed : null;

  return (
    <form action={action} className="grid gap-4 sm:grid-cols-2">
      <input type="hidden" name="adminId" value={adminId} />
      <Field label={c.titleField} className="sm:col-span-2">
        <Input name="title" defaultValue={draft.title} maxLength={120} />
      </Field>
      <Field label={c.fee}>
        <Input name="monthlyFee" type="number" min="1" step="0.01" required defaultValue={draft.monthlyFee} dir="ltr" />
      </Field>
      <Field label={c.currency}>
        <Input name="currency" defaultValue={draft.currency} maxLength={3} required dir="ltr" pattern="[A-Za-z]{3}" />
      </Field>
      <Field label={c.start}>
        <Input name="startMonth" type="month" required defaultValue={draft.startMonth} dir="ltr" />
      </Field>
      <Field label={c.dueDay}>
        <Input name="dueDay" type="number" min="1" max="28" required defaultValue={String(draft.dueDay)} dir="ltr" />
      </Field>
      <Field label={c.note} className="sm:col-span-2">
        <Textarea name="note" rows={2} defaultValue={draft.note} maxLength={500} />
      </Field>
      <label className="flex min-h-11 items-center gap-3 text-sm text-[color:var(--rad-tx)]">
        <input type="checkbox" name="active" defaultChecked={draft.active} className="size-4 accent-[var(--rad-ac)]" />
        {c.active}
      </label>
      <div className="flex items-center justify-end gap-3">
        {err ? (
          <p className="rad-ferr" role="alert">
            {err}
          </p>
        ) : null}
        <Button type="submit" size="sm" loading={pending}>
          {c.save}
        </Button>
      </div>
    </form>
  );
}
