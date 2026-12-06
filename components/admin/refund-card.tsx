"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { adminRecordRefundAction } from "@/app/refund-actions";
import { Card, CardHeader } from "@/components/ui-kit";

/** Shown only when money came in and the request then ended. */
export function RefundCard({
  kind,
  id,
  due,
  refunded,
  note,
}: {
  kind: "retail" | "wholesale" | "deal" | "brokerage";
  id: string;
  due: boolean;
  refunded: boolean;
  note: string;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [text, setText] = useState("");
  if (!due) return null;
  return (
    <Card padded={false} className="mb-4">
      <CardHeader title={refunded ? "أُعيد المبلغ" : "مبلغ واجب الإعادة"} />
      <div className="rad-cb2 space-y-3 text-sm">
        {refunded ? (
          <p>سُجّلت إعادة المبلغ{note ? `: ${note}` : "."}</p>
        ) : (
          <>
            <p>استُلمت دفعة ثم أُنهي الطلب. أعد المبلغ خارج المنصة، ثم سجّل ذلك هنا.</p>
            <label className="block space-y-1 text-xs font-semibold">
              <span>طريقة الإعادة أو رقم الحوالة (اختياري)</span>
              <input
                value={text}
                maxLength={500}
                onChange={(e) => setText(e.target.value)}
                className="h-11 w-full rounded-[10px] border border-[color:var(--rad-bd2)] bg-[color:var(--rad-surface)] px-3 text-sm"
              />
            </label>
            <button
              type="button"
              className="rad-btn rad-pri rad-sm"
              disabled={pending}
              onClick={() => {
                const fd = new FormData();
                fd.set("kind", kind);
                fd.set("id", id);
                fd.set("note", text);
                start(async () => {
                  const res = await adminRecordRefundAction(fd);
                  if (res.ok) toast.success("سُجّلت إعادة المبلغ");
                  else toast.error("تعذّر التسجيل");
                  router.refresh();
                });
              }}
            >
              <RotateCcw className="size-4" aria-hidden /> تسجيل إعادة المبلغ
            </button>
          </>
        )}
      </div>
    </Card>
  );
}
