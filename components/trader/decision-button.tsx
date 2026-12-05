"use client";

import { useState, useTransition, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import type { ActionResult } from "@/app/actions";
import { ConfirmDialog } from "@/components/ui/dialog";

/** One consequential step, confirmed first; an optional reason goes with it. */
export function DecisionButton({
  action,
  fields,
  label,
  title,
  body,
  confirmLabel,
  destructive = false,
  withReason = false,
  children,
}: {
  action: (fd: FormData) => Promise<ActionResult>;
  fields: Record<string, string>;
  label: string;
  title: string;
  body: string;
  confirmLabel: string;
  destructive?: boolean;
  withReason?: boolean;
  children?: ReactNode;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [error, setError] = useState(false);
  const [pending, start] = useTransition();
  return (
    <>
      <button type="button" className={`rad-btn ${destructive ? "rad-gh" : "rad-pri"} rad-sm min-h-11`} disabled={pending} onClick={() => setOpen(true)}>
        {children}
        {label}
      </button>
      {error ? (
        <p role="alert" className="w-full text-sm font-medium text-[color:var(--ro-danger-700)]">
          تعذّر التنفيذ، حدّث الصفحة وأعد المحاولة
        </p>
      ) : null}
      <ConfirmDialog
        open={open}
        onClose={() => setOpen(false)}
        onConfirm={() => {
          setOpen(false);
          const fd = new FormData();
          for (const [k, v] of Object.entries(fields)) fd.set(k, v);
          if (reason.trim()) fd.set("reason", reason.trim());
          start(async () => {
            setError(false);
            const res = await action(fd);
            if (!res.ok) setError(true);
            router.refresh();
          });
        }}
        title={title}
        body={body}
        confirmLabel={confirmLabel}
        cancelLabel="رجوع"
        pending={pending}
        destructive={destructive}
      >
        {withReason ? (
          <textarea
            rows={3}
            value={reason}
            maxLength={500}
            onChange={(e) => setReason(e.target.value)}
            aria-label="السبب (اختياري)"
            placeholder="السبب (اختياري)"
            className="mt-3 w-full rounded-[10px] border border-[color:var(--rad-bd2)] bg-[color:var(--rad-surface)] px-3 py-2.5 text-sm"
          />
        ) : null}
      </ConfirmDialog>
    </>
  );
}
