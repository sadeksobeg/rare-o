"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { setAdminRoleAction } from "@/app/staff-actions";
import type { StaffCopy } from "@/lib/staff/copy";
import type { AdminRole } from "@/lib/staff/roles";

/** Owner-only inline role switch on the team table. */
export function RoleSelect({
  adminId,
  role,
  label,
  c,
}: {
  adminId: string;
  role: AdminRole;
  label: string;
  c: StaffCopy;
}) {
  const [value, setValue] = useState(role);
  const [pending, start] = useTransition();
  const router = useRouter();

  return (
    <select
      className="rad-inp h-9 w-auto min-w-[8.5rem] text-sm"
      aria-label={label}
      value={value}
      disabled={pending}
      onChange={(e) => {
        const next = e.target.value as AdminRole;
        const prev = value;
        setValue(next);
        start(async () => {
          const fd = new FormData();
          fd.set("adminId", adminId);
          fd.set("role", next);
          const res = await setAdminRoleAction(fd);
          if (!res.ok) {
            setValue(prev);
            toast.error(c.errors[res.error as keyof StaffCopy["errors"]] ?? c.errors.failed);
            return;
          }
          toast.success(c.roles[next]);
          router.refresh();
        });
      }}
    >
      {(["owner", "admin", "support"] as const).map((r) => (
        <option key={r} value={r}>
          {c.roles[r]}
        </option>
      ))}
    </select>
  );
}
