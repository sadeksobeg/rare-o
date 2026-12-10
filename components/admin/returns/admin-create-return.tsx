"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import {
  adminCreateReturnFromRetailAction,
  searchRetailForReturnAction,
} from "@/app/returns-actions";
import type { AdminRetailMatchView } from "@/lib/returns/admin-create";
import { returnClaimLabel } from "@/lib/returns/admin-labels";
import { RETURN_CLAIM_KINDS } from "@/lib/returns/types";
import { Field, Select } from "@/components/ui-kit/field";
import { TextField } from "@/components/ui/text-field";
import { formErrorClass } from "@/lib/ui/form-classes";

export function AdminCreateReturnPanel({ locale }: { locale: string }) {
  const ar = locale === "ar";
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [match, setMatch] = useState<AdminRetailMatchView | null>(null);

  return (
    <section
      className="rad-card space-y-4 p-4"
      aria-labelledby="admin-create-return"
      data-returns-admin-create
    >
      <header className="space-y-1">
        <h3 id="admin-create-return" className="text-base font-medium">
          {ar ? "إنشاء طلب إرجاع من طلب تجزئة" : "Create return from retail order"}
        </h3>
        <p className="text-xs text-[color:var(--rad-tx2)]">
          {ar
            ? "ابحث برقم الطلب، اختر السطر، وأنشئ ReturnRequest مع رمز تتبع سري."
            : "Search by order reference, pick a line, create a ReturnRequest with a secret track token."}
        </p>
      </header>

      <form
        className="flex flex-wrap items-end gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          const fd = new FormData(e.currentTarget);
          setError(null);
          setMatch(null);
          start(async () => {
            const res = await searchRetailForReturnAction(fd);
            if (!res.ok) {
              setError(
                res.error === "NOT_FOUND"
                  ? ar
                    ? "لم يُعثر على الطلب"
                    : "Order not found"
                  : res.error
              );
              return;
            }
            setMatch(res.view);
          });
        }}
      >
        <TextField
          name="orderReference"
          label={ar ? "رقم طلب التجزئة" : "Retail order reference"}
          dense
          required
          dir="ltr"
          placeholder="RO-…"
        />
        <button
          type="submit"
          className="rad-btn rad-pri rad-sm min-h-11"
          disabled={pending}
        >
          {ar ? "بحث" : "Search"}
        </button>
      </form>

      {error ? (
        <p role="alert" className={formErrorClass}>
          {error}
        </p>
      ) : null}

      {match ? (
        <div className="space-y-4 border-t border-[color:var(--rad-bd)] pt-4">
          <dl className="grid gap-2 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-[color:var(--rad-tx2)]">
                {ar ? "الطلب" : "Order"}
              </dt>
              <dd>
                <bdi dir="ltr">{match.reference}</bdi>
                {" · "}
                <Linkish href={`/admin/requests/${match.retailRequestId}`} ar={ar} />
              </dd>
            </div>
            <div>
              <dt className="text-[color:var(--rad-tx2)]">
                {ar ? "العميل" : "Customer"}
              </dt>
              <dd>
                {match.customerName} ·{" "}
                <bdi dir="ltr">{match.customerPhone}</bdi>
              </dd>
            </div>
            <div>
              <dt className="text-[color:var(--rad-tx2)]">
                {ar ? "التسليم" : "Delivery"}
              </dt>
              <dd>
                <bdi dir="ltr">{match.deliveryStatus}</bdi>
                {match.deliveredAt ? (
                  <>
                    {" · "}
                    <bdi dir="ltr">{match.deliveredAt.slice(0, 10)}</bdi>
                  </>
                ) : null}
              </dd>
            </div>
          </dl>

          <form
            className="grid gap-3 sm:grid-cols-2"
            onSubmit={(e) => {
              e.preventDefault();
              const fd = new FormData(e.currentTarget);
              fd.set("retailRequestId", match.retailRequestId);
              fd.set("locale", locale === "en" ? "en" : "ar");
              setError(null);
              start(async () => {
                const res = await adminCreateReturnFromRetailAction(fd);
                if (!res.ok) {
                  if (res.error.startsWith("DUPLICATE_OPEN")) {
                    const ref = res.error.split(":")[1] || "";
                    setError(
                      ar
                        ? `يوجد ملف إرجاع مفتوح لهذه القطعة على الطلب نفسه (${ref}). أكمله أو أغلقه أولاً.`
                        : `An open return already exists for this piece on this order (${ref}). Finish or close it first.`
                    );
                  } else if (res.error === "PRODUCT_NOT_ON_ORDER") {
                    setError(ar ? "هذه القطعة ليست على الطلب." : "This piece is not on the order.");
                  } else {
                    setError(ar ? "تعذّر إنشاء الملف. حاول مجدداً." : "Could not create the file. Try again.");
                  }
                  return;
                }
                router.push(`/admin/returns/${res.id}`);
                router.refresh();
              });
            }}
          >
            <Field label={ar ? "سطر المنتج" : "Product line"}>
              <Select name="productId" required defaultValue={match.lines[0]?.productId}>
                {match.lines.map((line) => (
                  <option key={line.productId} value={line.productId}>
                    {(ar ? line.nameAr : line.nameEn) || line.slug} · $
                    {line.paidUsd}
                    {line.returnsExcluded
                      ? ar
                        ? " (مستثنى)"
                        : " (excluded)"
                      : ""}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label={ar ? "نوع المطالبة" : "Claim kind"}>
              <Select name="claimKind" defaultValue="DEFECT" required>
                {RETURN_CLAIM_KINDS.map((c) => (
                  <option key={c} value={c}>
                    {returnClaimLabel(c, ar)}
                  </option>
                ))}
              </Select>
            </Field>
            <TextField
              name="reason"
              label={ar ? "السبب" : "Reason"}
              dense
              required
              defaultValue={ar ? "إنشاء من الإدارة" : "Admin-created"}
            />
            <TextField
              name="detail"
              label={ar ? "تفاصيل" : "Detail"}
              dense
              defaultValue=""
            />
            <div className="sm:col-span-2">
              <button
                type="submit"
                className="rad-btn rad-pri rad-sm min-h-11"
                disabled={pending}
              >
                {ar ? "إنشاء طلب الإرجاع" : "Create return request"}
              </button>
            </div>
          </form>
        </div>
      ) : null}
    </section>
  );
}

function Linkish({
  href,
  ar,
}: {
  href: string;
  ar: boolean;
}) {
  return (
    <a
      href={href}
      className="underline-offset-2 hover:underline text-[color:var(--rad-ac)]"
    >
      {ar ? "فتح طلب التجزئة" : "Open retail request"}
    </a>
  );
}
