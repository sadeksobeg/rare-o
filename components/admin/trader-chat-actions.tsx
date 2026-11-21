"use client";

import Link from "next/link";
import { MessageCircle, MessageSquare } from "lucide-react";

export type TraderChatLinks = {
  platformHref: string | null;
  waHref: string | null;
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
          <span className="text-xs opacity-60">لا يوجد رقم هاتف (من ملف التاجر أو محادثة واتساب مربوطة) لفتح واتساب.</span>
        )}
      </div>
    </div>
  );
}
