"use client";

import Link from "next/link";
import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { MessageCircle, MessageSquare, Smartphone } from "lucide-react";
import { toast } from "sonner";
import { adminRequestTraderPhoneAction } from "@/app/trader-contact-actions";

export type TraderChatLinks = {
  platformHref: string | null;
  waHref: string | null;
  traderId?: string;
  /** Without a number: has the trader given one (awaiting approval), or been asked? */
  phoneState?: "none" | "requested" | "submitted";
};

/**
 * Admin continues an agreement — especially payment — by opening the trader conversation
 * on the platform inbox or in WhatsApp.
 */
export function TraderChatActions({
  links,
  lead,
}: {
  links: TraderChatLinks;
  lead?: string;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  if (!links.platformHref && !links.waHref) {
    return <p className="text-sm opacity-70">لا توجد محادثة أو رقم هاتف لفتح واتساب مع هذا التاجر.</p>;
  }

  return (
    <div className="space-y-3">
      <p className="text-sm leading-relaxed opacity-80">
        {lead ?? "أكمل الاتفاق من هنا وأرسل الرسائل التي تريدها، خاصة أمور الدفع. اختر القناة."}
      </p>
      <div className="flex flex-wrap gap-2">
        {links.platformHref ? (
          <Link href={links.platformHref} className="rad-btn rad-pri rad-sm inline-flex items-center gap-2">
            <MessageSquare className="size-4" aria-hidden /> محادثة المنصة
          </Link>
        ) : null}
        {links.waHref ? (
          <a href={links.waHref} target="_blank" rel="noopener noreferrer" className="rad-btn rad-gh rad-sm inline-flex items-center gap-2">
            <MessageCircle className="size-4" aria-hidden /> واتساب بالمعرّف
          </a>
        ) : (
          <>
            {links.phoneState === "submitted" && links.platformHref ? (
              <Link href={links.platformHref} className="rad-btn rad-gh rad-sm inline-flex items-center gap-2">
                <Smartphone className="size-4" aria-hidden /> زوّدنا برقمه — راجعه واعتمده
              </Link>
            ) : links.traderId ? (
              <button
                type="button"
                className="rad-btn rad-gh rad-sm inline-flex items-center gap-2"
                disabled={pending}
                onClick={() => {
                  const fd = new FormData();
                  fd.set("traderId", links.traderId!);
                  start(async () => {
                    const res = await adminRequestTraderPhoneAction(fd);
                    if (res.ok) toast.success("أُرسل للتاجر طلب إضافة رقمه");
                    else toast.error(res.error === "ALREADY_REQUESTED" ? "طلبنا رقمه قبل قليل" : "تعذّر الإرسال");
                    router.refresh();
                  });
                }}
              >
                <Smartphone className="size-4" aria-hidden /> {links.phoneState === "requested" ? "ذكّره بإضافة رقمه" : "اطلب رقم واتساب"}
              </button>
            ) : null}
            <span className="w-full text-xs opacity-60">لا رقم معتمد لهذا التاجر — التواصل عبر المنصة.</span>
          </>
        )}
      </div>
    </div>
  );
}
