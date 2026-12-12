"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Smartphone } from "lucide-react";
import { traderSubmitPhoneAction } from "@/app/trader-contact-actions";
import { toInternationalDigits } from "@/lib/trader/phone";

/** The trader gives a WhatsApp number in one step; the chat on this page stays the same chat. */
export function TraderContactCard({
  phone,
  submitted,
  requested,
  preference,
  locale,
}: {
  phone: string;
  submitted: string | null;
  requested: boolean;
  preference: string;
  locale: string;
}) {
  const ar = locale === "ar";
  const L = (a: string, e: string) => (ar ? a : e);
  const router = useRouter();
  const [pending, start] = useTransition();
  const [open, setOpen] = useState(requested && !submitted);
  const [value, setValue] = useState(submitted ?? phone);
  const [pref, setPref] = useState(preference);
  const [error, setError] = useState<string | null>(null);
  const current = submitted ?? phone;
  useEffect(() => setValue(submitted ?? phone), [submitted, phone]);
  useEffect(() => {
    if (requested && !submitted) setOpen(true);
  }, [requested, submitted]);

  function save() {
    if (!toInternationalDigits(value)) {
      setError(L("اكتب الرقم مع رمز الدولة، مثل +963…", "Include the country code, e.g. +963…"));
      return;
    }
    const fd = new FormData();
    fd.set("phone", value);
    fd.set("preference", pref);
    start(async () => {
      setError(null);
      const res = await traderSubmitPhoneAction(fd);
      if (!res.ok) {
        setError(res.error === "RATE_LIMITED" ? L("حاول بعد دقيقة", "Try again in a minute") : L("تعذّر الحفظ، تأكد من الرقم", "Could not save; check the number"));
        return;
      }
      setOpen(false);
      router.refresh();
    });
  }

  return (
    <div id="contact" className="rad-card mt-3 shrink-0 p-3 sm:p-4" data-tour="messages-contact">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-[13px]">
        {submitted ? (
          <CheckCircle2 className="size-4 text-[#2e9d6a]" aria-hidden />
        ) : (
          <Smartphone className="size-4 text-[color:var(--rad-ac)]" aria-hidden />
        )}
        <span className="min-w-0 flex-1 text-[color:var(--rad-tx2)]">
          {submitted ? (
            <>
              {L("وصلنا رقمك", "We received")} <bdi dir="ltr">{submitted}</bdi> {L("وهو قيد الاعتماد", "and are confirming it")}
            </>
          ) : phone ? (
            <>
              {L("رقم واتساب المعتمد:", "WhatsApp number:")} <bdi dir="ltr">{phone}</bdi>
            </>
          ) : requested ? (
            <b className="text-[color:var(--rad-tx)]">{L("تطلب الإدارة رقم واتساب الخاص بك لمتابعة طلباتك", "The team asks for your WhatsApp number")}</b>
          ) : (
            L("تفضّل المتابعة على واتساب أيضاً؟ أضف رقمك", "Prefer WhatsApp too? Add your number")
          )}
        </span>
        <button type="button" className="rad-btn rad-gh rad-sm" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
          {open ? L("إغلاق", "Close") : current ? L("تعديل", "Edit") : L("إضافة رقم", "Add number")}
        </button>
      </div>
      {open ? (
        <form
          className="mt-3 flex flex-wrap items-end gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            save();
          }}
        >
          <label className="min-w-[12rem] flex-1 space-y-1 text-xs font-semibold text-[color:var(--rad-tx2)]">
            <span>{L("رقم واتساب مع رمز الدولة", "WhatsApp number with country code")}</span>
            <input
              type="tel"
              dir="ltr"
              inputMode="tel"
              autoComplete="tel"
              value={value}
              onChange={(e) => setValue(e.target.value)}
              placeholder="+963 9…"
              aria-invalid={Boolean(error)}
              className="h-11 w-full rounded-xl border border-[color:var(--rad-bd2)] bg-[color:var(--rad-surface)] px-3 text-base text-[color:var(--rad-tx)]"
            />
          </label>
          <label className="space-y-1 text-xs font-semibold text-[color:var(--rad-tx2)]">
            <span>{L("كيف نتواصل معك؟", "How should we reach you?")}</span>
            <select
              value={pref}
              onChange={(e) => setPref(e.target.value)}
              className="block h-11 rounded-xl border border-[color:var(--rad-bd2)] bg-[color:var(--rad-surface)] px-3 text-sm text-[color:var(--rad-tx)]"
            >
              <option value="auto">{L("المنصة وواتساب", "Platform and WhatsApp")}</option>
              <option value="whatsapp">{L("واتساب أولاً", "WhatsApp first")}</option>
              <option value="platform">{L("المنصة فقط", "Platform only")}</option>
            </select>
          </label>
          <button type="submit" className="rad-btn rad-pri h-11" disabled={pending}>
            {L("حفظ", "Save")}
          </button>
          {error ? (
            <p role="alert" className="w-full text-xs font-medium text-[color:var(--ro-danger-700)]">
              {error}
            </p>
          ) : null}
        </form>
      ) : null}
    </div>
  );
}
