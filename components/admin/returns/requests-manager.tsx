"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { updateReturnRequestStatusAction } from "@/app/returns-actions";
import { Field, Select } from "@/components/ui-kit/field";
import { TextField } from "@/components/ui/text-field";
import { RETURN_REQUEST_STATUSES } from "@/lib/returns/types";
import { formErrorClass } from "@/lib/ui/form-classes";

export type ReturnRequestRow = {
  id: string;
  reference: string;
  status: string;
  customerName: string;
  customerPhone: string;
  priceUsd: number;
  windowDays: number;
  createdAt: string;
  product: { id: string; slug: string; nameAr: string; nameEn: string };
};

export function ReturnsRequestsManager({
  rows,
  locale,
  statusFilter,
}: {
  rows: ReturnRequestRow[];
  locale: string;
  statusFilter: string;
}) {
  const ar = locale === "ar";
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {["", ...RETURN_REQUEST_STATUSES].map((s) => (
          <Link
            key={s || "all"}
            href={s ? `/admin/returns?status=${s}` : "/admin/returns"}
            prefetch={false}
            className={
              statusFilter === s
                ? "rounded-full bg-[color:var(--rad-accent)]/20 px-3 py-1.5 text-xs"
                : "rounded-full border border-[color:var(--rad-bd)] px-3 py-1.5 text-xs text-[color:var(--rad-tx2)]"
            }
          >
            {s || (ar ? "الكل" : "All")}
          </Link>
        ))}
      </div>

      {error ? (
        <p role="alert" className={formErrorClass}>
          {error}
        </p>
      ) : null}

      {!rows.length ? (
        <p className="text-sm text-[color:var(--rad-tx2)]">
          {ar ? "لا طلبات إرجاع بعد." : "No return requests yet."}
        </p>
      ) : (
        rows.map((row) => {
          const name = ar ? row.product.nameAr : row.product.nameEn;
          return (
            <form
              key={row.id}
              className="grid gap-3 rounded-lg border border-[color:var(--rad-bd)] p-4 sm:grid-cols-2"
              onSubmit={(e) => {
                e.preventDefault();
                const fd = new FormData(e.currentTarget);
                fd.set("id", row.id);
                setError(null);
                start(async () => {
                  const res = await updateReturnRequestStatusAction(fd);
                  if (!res.ok) setError(res.error);
                  else router.refresh();
                });
              }}
            >
              <div className="sm:col-span-2 text-sm space-y-1">
                <div className="flex flex-wrap gap-2 items-center">
                  <Link href={`/admin/returns/${row.id}`} className="font-medium underline-offset-2 hover:underline" prefetch={false}>
                    <bdi dir="ltr">{row.reference}</bdi>
                  </Link>
                  <span className="text-[color:var(--rad-tx2)]">· {name}</span>
                </div>
                <p className="text-[color:var(--rad-tx2)]">
                  {row.customerName} · <bdi dir="ltr">{row.customerPhone}</bdi> ·{" "}
                  <bdi dir="ltr">${row.priceUsd}</bdi> · {row.windowDays}
                  {ar ? " يوم" : "d"} ·{" "}
                  <bdi dir="ltr">{new Date(row.createdAt).toLocaleString()}</bdi>
                </p>
              </div>
              <Field label={ar ? "الحالة" : "Status"}>
                <Select name="status" defaultValue={row.status}>
                  {RETURN_REQUEST_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </Select>
              </Field>
              <TextField name="adminNote" label={ar ? "ملاحظة داخلية" : "Admin note"} dense defaultValue="" />
              <div className="sm:col-span-2">
                <button type="submit" className="rad-btn rad-pri rad-sm" disabled={pending}>
                  {ar ? "حفظ" : "Save"}
                </button>
              </div>
            </form>
          );
        })
      )}
    </div>
  );
}
