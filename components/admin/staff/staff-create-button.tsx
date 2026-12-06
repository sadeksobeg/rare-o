"use client";

import { Check, Copy, UserPlus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useActionState, useEffect, useState } from "react";
import type { ActionResult } from "@/app/actions";
import { createStaffAccountAction } from "@/app/staff-actions";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui-kit/field";
import { Modal } from "@/components/ui-kit/modal";
import type { StaffCopy } from "@/lib/staff/copy";

type Revealed = { tempPassword: string; email: string };

/** Owner-only: create an admin/support account and reveal its temp password once. */
export function StaffCreateButton({ c }: { c: StaffCopy }) {
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState<ActionResult | null, FormData>(
    createStaffAccountAction,
    null
  );
  const [revealed, setRevealed] = useState<Revealed | null>(null);
  const [copied, setCopied] = useState(false);
  const [acked, setAcked] = useState(false);
  const [formKey, setFormKey] = useState(0);
  const router = useRouter();

  useEffect(() => {
    if (!state?.ok || !state.data) return;
    const d = state.data as Partial<Revealed>;
    if (typeof d.tempPassword === "string" && typeof d.email === "string") {
      setOpen(false);
      setRevealed({ tempPassword: d.tempPassword, email: d.email });
      setCopied(false);
      setAcked(false);
    }
  }, [state]);

  const err = state && !state.ok ? c.errors[state.error as keyof StaffCopy["errors"]] ?? c.errors.failed : null;

  return (
    <>
      <button type="button" className="rad-btn rad-pri rad-sm" onClick={() => setOpen(true)}>
        <UserPlus className="size-4" strokeWidth={1.5} aria-hidden />
        {c.newStaff}
      </button>
      <Modal
        open={open}
        onClose={() => !pending && setOpen(false)}
        title={c.newStaffTitle}
        className="max-w-[560px]"
        actions={
          <>
            <Button type="button" variant="secondary" size="sm" onClick={() => setOpen(false)} disabled={pending}>
              {c.cancel}
            </Button>
            <Button type="submit" form="staff-create" size="sm" loading={pending}>
              {c.create}
            </Button>
          </>
        }
      >
        <p className="rad-dim mb-4 text-sm leading-relaxed">{c.newStaffLead}</p>
        <form id="staff-create" key={formKey} action={action} className="space-y-4">
          <Field label={c.name}>
            <Input name="name" required minLength={2} maxLength={80} autoComplete="off" />
          </Field>
          <Field label={c.email}>
            <Input name="email" type="email" required dir="ltr" autoComplete="off" />
          </Field>
          <Field label={c.role}>
            <Select name="role" defaultValue="support">
              <option value="support">{c.roles.support}</option>
              <option value="admin">{c.roles.admin}</option>
            </Select>
          </Field>
          {err ? (
            <p className="rad-ferr" role="alert">
              {err}
            </p>
          ) : null}
        </form>
      </Modal>
      <Modal
        open={!!revealed}
        onClose={() => {
          if (!acked) return;
          setRevealed(null);
          setFormKey((k) => k + 1);
          router.refresh();
        }}
        title={c.tempTitle}
        actions={
          <Button
            type="button"
            size="sm"
            disabled={!acked}
            onClick={() => {
              setRevealed(null);
              setFormKey((k) => k + 1);
              router.refresh();
            }}
          >
            {c.done}
          </Button>
        }
      >
        {revealed ? (
          <div className="space-y-4">
            <p className="rad-dim text-sm leading-relaxed">{c.tempLead}</p>
            <div className="rounded-[12px] border border-[color:var(--rad-bd)] bg-[color:var(--rad-surface3)] p-4">
              <p className="text-sm font-medium text-[color:var(--rad-tx)]" dir="ltr">
                {revealed.email}
              </p>
              <p className="mt-3 break-all font-mono text-base tracking-wide text-[color:var(--rad-tx)]" dir="ltr">
                {revealed.tempPassword}
              </p>
              <Button
                type="button"
                size="sm"
                variant="secondary"
                className="mt-3"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(revealed.tempPassword);
                    setCopied(true);
                  } catch {
                    setCopied(false);
                  }
                }}
              >
                <span className="inline-flex items-center gap-2">
                  {copied ? (
                    <Check className="size-3.5" strokeWidth={1.5} aria-hidden />
                  ) : (
                    <Copy className="size-3.5" strokeWidth={1.5} aria-hidden />
                  )}
                  {copied ? c.copied : c.copy}
                </span>
              </Button>
            </div>
            <label className="flex min-h-11 cursor-pointer items-start gap-3 rounded-[12px] border border-[color:var(--rad-bd)] px-3 py-3 text-sm text-[color:var(--rad-tx)]">
              <input
                type="checkbox"
                checked={acked}
                onChange={(e) => setAcked(e.target.checked)}
                className="mt-1 size-4 shrink-0 accent-[var(--rad-ac)]"
              />
              <span>{c.ack}</span>
            </label>
          </div>
        ) : null}
      </Modal>
    </>
  );
}
