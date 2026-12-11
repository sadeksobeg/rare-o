"use client";

import { Check, Copy, KeyRound, ShieldOff, UserCheck, UserX } from "lucide-react";
import { useRouter } from "next/navigation";
import { useActionState, useEffect, useState } from "react";
import { toast } from "sonner";
import type { ActionResult } from "@/app/actions";
import {
  disableAdminAccountAction,
  enableAdminAccountAction,
  resetAdminPasswordAction,
  resetAdminTotpAction,
} from "@/app/support-account-actions";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui-kit/field";
import { Modal } from "@/components/ui-kit/modal";
import type { AccountCopy } from "@/lib/staff/account-copy";

type Mode = "resetPassword" | "resetTotp" | "disable" | "enable";
type Revealed = { tempPassword: string; email: string };

const ACTIONS: Record<Mode, (p: ActionResult | null, f: FormData) => Promise<ActionResult>> = {
  resetPassword: resetAdminPasswordAction,
  resetTotp: resetAdminTotpAction,
  disable: disableAdminAccountAction,
  enable: enableAdminAccountAction,
};
const ICONS = { resetPassword: KeyRound, resetTotp: ShieldOff, disable: UserX, enable: UserCheck } as const;

/** One form per mode, so each keeps its own pending/error state. */
function ModeForm({
  mode,
  adminId,
  needTotp,
  c,
  onDone,
  formId,
  onPending,
}: {
  mode: Mode;
  adminId: string;
  needTotp: boolean;
  c: AccountCopy;
  onDone: (r: ActionResult) => void;
  formId: string;
  onPending: (p: boolean) => void;
}) {
  const [state, action, pending] = useActionState<ActionResult | null, FormData>(ACTIONS[mode], null);
  useEffect(() => onPending(pending), [pending, onPending]);
  useEffect(() => {
    if (state?.ok) onDone(state);
  }, [state, onDone]);
  const err = state && !state.ok ? c.errors[state.error as keyof AccountCopy["errors"]] ?? c.errors.failed : null;
  return (
    <form id={formId} action={action} className="space-y-4">
      <p className="rad-dim text-sm leading-relaxed">{c.lead[mode]}</p>
      <input type="hidden" name="adminId" value={adminId} />
      <Field label={c.confirmEmail}>
        <Input name="confirmEmail" type="email" required dir="ltr" autoComplete="off" spellCheck={false} />
      </Field>
      <Field label={c.reason} hint={c.reasonHint}>
        <Input name="reason" required minLength={3} maxLength={300} autoComplete="off" />
      </Field>
      {needTotp ? (
        <Field label={c.totp} hint={c.totpHint}>
          <Input name="totp" inputMode="numeric" autoComplete="one-time-code" required maxLength={16} dir="ltr" />
        </Field>
      ) : null}
      {err ? (
        <p className="rad-ferr" role="alert">
          {err}
        </p>
      ) : null}
    </form>
  );
}

/**
 * Support's per-account tools on /admin/team: reset password, reset 2FA,
 * disable and re-enable — each confirmed by typing the email and a reason.
 */
export function AccountActions({
  adminId,
  name,
  email,
  disabled,
  hasTotp,
  needTotp,
  c,
}: {
  adminId: string;
  name: string;
  email: string;
  disabled: boolean;
  hasTotp: boolean;
  /** The signed-in support account has 2FA on, so its code is asked. */
  needTotp: boolean;
  c: AccountCopy;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<Mode | null>(null);
  const [pending, setPending] = useState(false);
  const [revealed, setRevealed] = useState<Revealed | null>(null);
  const [copied, setCopied] = useState(false);
  const [formKey, setFormKey] = useState(0);

  const modes: Mode[] = disabled ? ["enable"] : ["resetPassword", ...(hasTotp ? (["resetTotp"] as Mode[]) : []), "disable"];
  const close = () => {
    if (pending) return;
    setOpen(false);
    setMode(null);
    setFormKey((k) => k + 1);
  };
  const onDone = (r: ActionResult) => {
    const d = (r.data ?? {}) as Partial<Revealed>;
    setOpen(false);
    setMode(null);
    setFormKey((k) => k + 1);
    if (typeof d.tempPassword === "string" && typeof d.email === "string") {
      setRevealed({ tempPassword: d.tempPassword, email: d.email });
      setCopied(false);
    } else {
      toast.success(mode === "disable" ? c.doneDisable : c.doneReset);
      router.refresh();
    }
  };
  const formId = `acct-${adminId}`;

  return (
    <>
      <button
        type="button"
        className="rad-btn rad-gh rad-sm"
        onClick={() => setOpen(true)}
        aria-label={`${c.actions} — ${name}`}
      >
        {c.actions}
      </button>
      <Modal
        open={open}
        onClose={close}
        title={mode ? `${c[mode]} — ${name}` : `${c.actions} — ${name}`}
        className="max-w-[560px]"
        actions={
          mode ? (
            <>
              <Button type="button" variant="secondary" size="sm" onClick={() => setMode(null)} disabled={pending}>
                {c.cancel}
              </Button>
              <Button
                type="submit"
                form={formId}
                size="sm"
                variant={mode === "disable" ? "danger" : "primary"}
                loading={pending}
              >
                {c.confirm}
              </Button>
            </>
          ) : (
            <Button type="button" variant="secondary" size="sm" onClick={close}>
              {c.cancel}
            </Button>
          )
        }
      >
        <p className="rad-dim mb-3 text-xs" dir="ltr">
          {email}
        </p>
        {mode ? (
          <ModeForm
            key={`${mode}-${formKey}`}
            mode={mode}
            adminId={adminId}
            needTotp={needTotp}
            c={c}
            onDone={onDone}
            formId={formId}
            onPending={setPending}
          />
        ) : (
          <ul className="grid gap-2">
            {modes.map((m) => {
              const Icon = ICONS[m];
              return (
                <li key={m}>
                  <button
                    type="button"
                    onClick={() => setMode(m)}
                    className="flex min-h-11 w-full items-start gap-3 rounded-[12px] border border-[color:var(--rad-bd)] px-3 py-3 text-start hover:bg-[color:var(--rad-surface3)]"
                    data-danger={m === "disable" || undefined}
                  >
                    <Icon
                      className="mt-0.5 size-4 shrink-0"
                      strokeWidth={1.5}
                      aria-hidden
                      style={{ color: m === "disable" ? "var(--rad-err)" : "var(--rad-ac)" }}
                    />
                    <span className="min-w-0">
                      <span className="block text-sm font-medium text-[color:var(--rad-tx)]">{c[m]}</span>
                      <span className="rad-dim mt-0.5 block text-xs leading-relaxed">{c.lead[m]}</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </Modal>
      <Modal
        open={!!revealed}
        onClose={() => {
          setRevealed(null);
          router.refresh();
        }}
        title={c.tempTitle}
        actions={
          <Button
            type="button"
            size="sm"
            onClick={() => {
              setRevealed(null);
              router.refresh();
            }}
          >
            {c.confirm}
          </Button>
        }
      >
        {revealed ? (
          <>
          <p className="rad-dim mb-3 text-sm leading-relaxed">{c.tempLead}</p>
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
          </>
        ) : null}
      </Modal>
    </>
  );
}
