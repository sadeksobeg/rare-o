"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import {
  adminCreateReturnFromRetailAction,
  searchRetailForReturnAction,
} from "@/app/returns-actions";
import type { AdminRetailMatchView } from "@/lib/returns/admin-create";
import { returnClaimLabel, returnDeliveryLabel } from "@/lib/returns/admin-labels";
import { RETURN_CLAIM_KINDS } from "@/lib/returns/types";
import { Field, Select } from "@/components/ui-kit/field";
import { TextField } from "@/components/ui/text-field";
import { formErrorClass } from "@/lib/ui/form-classes";

export function AdminCreateReturnPanel({
  locale,
  bare = false,
}: {
  locale: string;
  /** Inside a modal: no card frame or heading of its own. */
  bare?: boolean;
}) {
  const ar = locale === "ar";
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [match, setMatch] = useState<AdminRetailMatchView | null>(null);

  return (
    <section
      className={bare ? "space-y-4" : "rad-card space-y-4 p-4"}
      aria-labelledby={bare ? undefined : "admin-create-return"}
      data-returns-admin-create
    >
      {bare ? (
        <p className="text-sm leading-relaxed text-[color:var(--rad-tx2)]">
          {ar
            ? "حين تصلك رسالة إرجاع على واتساب، اكتب رقم الطلب الذي فيها (RO-…). اختر القطعة ونوع المشكلة، فيُفتح ملف برابط تتبّع خاص ترسله للعميل."
            : "When a return message reaches WhatsApp, type its order number (RO-…). Pick the piece and the problem; a file opens with a private track link to send the customer."}
        </p>
      ) : (
        <header className="space-y-1">
          <h3 id="admin-create-return" className="text-base font-medium">
            {ar ? "فتح ملف إرجاع" : "Open a return file"}
          </h3>
          <p className="text-xs text-[color:var(--rad-tx2)]">
            {ar
              ? "اكتب رقم الطلب من رسالة العميل، ثم اختر القطعة ونوع المشكلة."
              : "Type the order number from the customer's message, then pick the piece and the problem."}
          </p>
        </header>
      )}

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
                {returnDeliveryLabel(match.deliveryStatus, ar)}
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
            <Field label={ar ? "القطعة" : "Piece"}>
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
            <Field label={ar ? "نوع المشكلة" : "Problem"}>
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
              label={ar ? "السبب كما ذكره العميل" : "Reason, in the customer's words"}
              dense
              required
              defaultValue=""
            />
            <TextField
              name="detail"
              label={ar ? "تفاصيل (اختياري)" : "Details (optional)"}
              dense
              defaultValue=""
            />
            <div className="sm:col-span-2">
              <button
                type="submit"
                className="rad-btn rad-pri rad-sm min-h-11"
                disabled={pending}
              >
                {ar ? "فتح الملف" : "Open the file"}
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
