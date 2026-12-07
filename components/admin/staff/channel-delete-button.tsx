"use client";

import { Trash2 } from "lucide-react";
import { deleteStaffMessageAction } from "@/app/staff-actions";

/** Support-only control: hard-delete a team-channel message after confirm. */
export function ChannelDeleteButton({
  messageId,
  label,
  confirmLabel,
}: {
  messageId: string;
  label: string;
  confirmLabel: string;
}) {
  return (
    <form
      action={deleteStaffMessageAction}
      className="rad-msg__act rad-msg__act--danger"
      onSubmit={(e) => {
        if (!window.confirm(confirmLabel)) e.preventDefault();
      }}
    >
      <input type="hidden" name="id" value={messageId} />
      <button type="submit">
        <Trash2 width={14} height={14} strokeWidth={1.75} aria-hidden />
        {label}
      </button>
    </form>
  );
}
