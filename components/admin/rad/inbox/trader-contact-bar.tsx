"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { MessageCircle, Phone, Smartphone } from "lucide-react";
import { toast } from "sonner";
import {
  adminRequestTraderPhoneAction,
  adminReviewTraderPhoneAction,
  adminSetContactPreferenceAction,
} from "@/app/trader-contact-actions";
import type { ActionResult } from "@/app/actions";
import { toInternationalDigits } from "@/lib/trader/phone";
import type { InboxCrmParty } from "@/lib/whatsapp/messaging/inbox";
import type { Locale } from "@/lib/i18n/config";

const ERR: Record<string, [string, string]> = {
  ALREADY_REQUESTED: ["طلبنا رقمه قبل قليل", "Already requested recently"],
  PHONE_TAKEN: ["هذا الرقم مرتبط بتاجر آخر", "This number belongs to another trader"],
  PHONE_INVALID: ["الرقم غير صالح", "Invalid number"],
};

/** How to reach this trader: their number, a number waiting for approval, or a way to ask for one. */
export function TraderContactBar({
  trader,
  waReachable,
  locale,
}: {
  trader: NonNullable<InboxCrmParty["trader"]>;
  waReachable: boolean;
  locale: Locale;
}) {
  const ar = locale === "ar";
  const L = (a: string, e: string) => (ar ? a : e);
  const router = useRouter();
  const [pending, start] = useTransition();
  const [pref, setPref] = useState(trader.contactPreference);
  const digits = toInternationalDigits(trader.phone);

  function run(fn: (fd: FormData) => Promise<ActionResult>, extra: Record<string, string>, ok: string, undo?: () => void) {
    const fd = new FormData();
    fd.set("traderId", trader.id);
    for (const [k, v] of Object.entries(extra)) fd.set(k, v);
    start(async () => {
      const res = await fn(fd);
      if (!res.ok) {
        undo?.();
        const e = ERR[res.error];
        toast.error(e ? L(e[0], e[1]) : L("تعذّر التنفيذ", "Could not do that"));
        return;
      }
      toast.success(ok);
      router.refresh();
    });
  }

  return (
    <div className="rad-ctb" aria-label={L("التواصل مع التاجر", "Reaching the trader")}>
      {trader.phoneSubmitted ? (
        <>
          <Smartphone width={15} height={15} strokeWidth={1.5} aria-hidden />
          <span>
            {L("زوّدنا برقمه:", "Number given:")} <bdi dir="ltr">{trader.phoneSubmitted}</bdi>
          </span>
          <button type="button" className="rad-btn rad-pri rad-sm" disabled={pending} onClick={() => run(adminReviewTraderPhoneAction, { approve: "1" }, L("اعتُمد الرقم", "Number approved"))}>
            {L("اعتماد", "Approve")}
          </button>
          <button type="button" className="rad-btn rad-gh rad-sm" disabled={pending} onClick={() => run(adminReviewTraderPhoneAction, { approve: "0" }, L("رُفض الرقم", "Number declined"))}>
            {L("رفض", "Decline")}
          </button>
        </>
      ) : digits ? (
        <>
          <Phone width={15} height={15} strokeWidth={1.5} aria-hidden />
          <span>{waReachable ? L("متاح على المنصة وواتساب", "On the platform and WhatsApp") : L("لدينا رقمه، ولم يراسلنا على واتساب بعد", "We have the number; no WhatsApp message yet")}</span>
          <a className="rad-btn rad-gh rad-sm" href={`https://wa.me/${digits}`} target="_blank" rel="noopener noreferrer">
            <MessageCircle width={14} height={14} strokeWidth={1.5} aria-hidden /> {L("فتح واتساب", "Open WhatsApp")}
          </a>
        </>
      ) : (
        <>
          <Smartphone width={15} height={15} strokeWidth={1.5} aria-hidden />
          <span>{trader.phoneRequestedAt ? L("طلبنا رقمه، وبانتظار رده", "Number requested") : L("على المنصة فقط، بلا رقم", "Platform only, no number")}</span>
          <button type="button" className="rad-btn rad-gh rad-sm" disabled={pending} onClick={() => run(adminRequestTraderPhoneAction, {}, L("أُرسل الطلب للتاجر", "Request sent"))}>
            {trader.phoneRequestedAt ? L("ذكّره", "Remind") : L("اطلب رقمه", "Ask for number")}
          </button>
        </>
      )}
      <label className="rad-ctb-pref">
        <span>{L("القناة", "Channel")}</span>
        <select
          value={pref}
          disabled={pending}
          onChange={(e) => {
            const before = pref;
            setPref(e.target.value);
            run(adminSetContactPreferenceAction, { preference: e.target.value }, L("حُفظت القناة", "Channel saved"), () => setPref(before));
          }}
        >
          <option value="auto">{L("تلقائي", "Auto")}</option>
          <option value="platform">{L("المنصة فقط", "Platform only")}</option>
          <option value="whatsapp">{L("واتساب أولاً", "WhatsApp first")}</option>
        </select>
      </label>
    </div>
  );
}
