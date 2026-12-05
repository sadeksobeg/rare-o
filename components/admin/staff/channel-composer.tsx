"use client";

import { SendHorizontal } from "lucide-react";
import { useRouter } from "next/navigation";
import { useActionState, useEffect, useRef, useState } from "react";
import type { ActionResult } from "@/app/actions";
import { postStaffMessageAction } from "@/app/staff-actions";
import { Button } from "@/components/ui/button";
import type { StaffCopy } from "@/lib/staff/copy";

const KINDS = ["note", "issue", "done"] as const;

/** Composer for the team channel; also refreshes the thread every 10 s while visible and empty. */
export function ChannelComposer({
  c,
  initialKind,
  initialBody,
}: {
  c: StaffCopy;
  initialKind?: (typeof KINDS)[number];
  initialBody?: string;
}) {
  const [state, action, pending] = useActionState<ActionResult | null, FormData>(
    postStaffMessageAction,
    null
  );
  const [formKey, setFormKey] = useState(0);
  const [kind, setKind] = useState<(typeof KINDS)[number]>(initialKind && KINDS.includes(initialKind) ? initialKind : "note");
  const router = useRouter();
  const area = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (state?.ok) {
      setFormKey((k) => k + 1);
      setKind("note");
      router.refresh();
    }
  }, [state, router]);

  useEffect(() => {
    const id = window.setInterval(() => {
      if (document.visibilityState === "visible" && !area.current?.value) router.refresh();
    }, 10_000);
    return () => window.clearInterval(id);
  }, [router]);

  const err =
    state && !state.ok
      ? c.errors[state.error as keyof StaffCopy["errors"]] ?? c.errors.failed
      : null;

  return (
    <form key={formKey} action={action} className="space-y-3">
      <label htmlFor="staff-msg" className="sr-only">
        {c.placeholder}
      </label>
      <textarea
        ref={area}
        id="staff-msg"
        name="body"
        rows={3}
        required
        maxLength={4000}
        placeholder={c.placeholder}
        defaultValue={formKey === 0 ? initialBody ?? "" : ""}
        className="rad-inp min-h-[5.5rem] w-full resize-y py-3"
        onKeyDown={(e) => {
          if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
            e.preventDefault();
            e.currentTarget.form?.requestSubmit();
          }
        }}
      />
      <input type="hidden" name="kind" value={kind} />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div role="radiogroup" aria-label={c.kindLabel} className="rad-seg inline-flex">
          {KINDS.map((k) => (
            <button
              key={k}
              type="button"
              role="radio"
              aria-checked={kind === k}
              className={kind === k ? "rad-on" : undefined}
              onClick={() => setKind(k)}
            >
              {c.kinds[k]}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-3">
          {err ? (
            <p className="rad-ferr" role="alert">
              {err}
            </p>
          ) : null}
          <Button type="submit" size="sm" loading={pending}>
            <span className="inline-flex items-center gap-2">
              <SendHorizontal className="size-4 rtl:-scale-x-100" strokeWidth={1.5} aria-hidden />
              {c.send}
            </span>
          </Button>
        </div>
      </div>
    </form>
  );
}
