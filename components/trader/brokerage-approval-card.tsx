"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckCircle2, MessageCircle, MessagesSquare, ShieldCheck } from "lucide-react";
import { traderApproveBrokerageInspectionAction } from "@/app/brokerage-actions";

/**
 * After the inspection report the trader decides: approve (platform or WhatsApp) so the purchase goes ahead,
 * or ask a question first. Nothing is bought without this approval.
 */
export function BrokerageApprovalCard({
  requestId,
  whatsAppLink,
  approved,
  locale = "ar",
}: {
  requestId: string;
  whatsAppLink: string | null;
  approved: { via: string | null } | null;
  locale?: string;
}) {
  const en = locale === "en";
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function approve(via: "platform" | "whatsapp") {
    const fd = new FormData();
    fd.set("id", requestId);
    fd.set("via", via);
    start(async () => {
      setError(null);
      const res = await traderApproveBrokerageInspectionAction(fd);
      if (!res.ok) return void setError(en ? "Couldn’t record your approval — please try again" : "تعذّر تسجيل موافقتك، أعد المحاولة");
      router.refresh();
    });
  }

  if (approved) {
    return (
      <section className="rounded-3xl border p-5" style={{ borderColor: "rgba(46,157,106,.5)", background: "rgba(46,157,106,.1)" }}>
        <p className="flex items-center gap-2 text-sm font-semibold text-[#2e9d6a]">
          <CheckCircle2 className="size-5" aria-hidden />{" "}
          {en
            ? `You approved the inspection result ${approved.via === "whatsapp" ? "on WhatsApp" : "on the platform"} — the team is going ahead with the purchase.`
            : `وافقتَ على نتيجة المعاينة${approved.via === "whatsapp" ? " عبر واتساب" : " عبر المنصة"} — تتابع الإدارة شراء القطعة.`}
        </p>
      </section>
    );
  }

  const tile =
    "flex flex-col items-start gap-2 rounded-2xl border p-4 text-start transition-[transform,box-shadow] duration-150 hover:-translate-y-0.5 hover:shadow-lg disabled:opacity-60";

  return (
    <section
      className="rounded-3xl border p-5 sm:p-6"
      style={{
        borderColor: "color-mix(in srgb, #e0a030 55%, var(--rad-bd))",
        background: "linear-gradient(160deg, color-mix(in srgb, #e0a030 12%, var(--rad-surface, transparent)), var(--rad-surface, transparent))",
      }}
      aria-label={en ? "Your approval of the inspection" : "موافقتك على المعاينة"}
    >
      <p className="mb-2 inline-flex rounded-full px-3 py-1 text-xs font-bold ro-attn-chip">{en ? "Your decision is needed" : "قرارك مطلوب"}</p>
      <h2 className="text-lg font-semibold text-[color:var(--rad-tx)]">{en ? "Read the inspection report, then confirm so we can go ahead with the purchase" : "اطّلع على تقرير المعاينة ثم أكّد قبولك لنتابع الشراء"}</h2>
      <p className="mt-1 text-sm text-[color:var(--rad-tx2)]">
        {en ? "We buy the piece only after you approve. Choose the way you prefer, or ask us first if you have a question about the report." : "لا نشتري القطعة إلا بعد موافقتك. اختر الطريقة التي تفضّلها، أو اسألنا أولاً إن كان لديك أي استفسار عن التقرير."}
      </p>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <button
          type="button"
          disabled={pending}
          onClick={() => approve("platform")}
          className={tile}
          style={{ borderColor: "var(--rad-ac, #8a52c4)", background: "color-mix(in srgb, var(--rad-ac, #8a52c4) 12%, transparent)" }}
        >
          <ShieldCheck className="size-6 text-[var(--rad-ac,#8a52c4)]" aria-hidden />
          <b className="text-[15px] text-[color:var(--rad-tx)]">{en ? "Approve on the platform" : "أوافق عبر المنصة"}</b>
          <span className="text-xs text-[color:var(--rad-tx2)]">{en ? "One click, recorded in the request history." : "بنقرة واحدة، موثّقة في سجل الطلب."}</span>
        </button>
        {whatsAppLink ? (
          <a href={whatsAppLink} target="_blank" rel="noopener noreferrer" onClick={() => approve("whatsapp")} className={tile} style={{ borderColor: "var(--rad-bd)" }}>
            <MessageCircle className="size-6 text-[#25a366]" aria-hidden />
            <b className="text-[15px] text-[color:var(--rad-tx)]">{en ? "Approve on WhatsApp" : "أوافق عبر واتساب"}</b>
            <span className="text-xs text-[color:var(--rad-tx2)]">{en ? "Opens WhatsApp with a ready approval message." : "يفتح واتساب برسالة موافقة جاهزة."}</span>
          </a>
        ) : null}
      </div>
      <Link href="/trader/messages" className="rad-btn rad-gh mt-4 inline-flex items-center gap-2">
        <MessagesSquare className="size-4" aria-hidden /> {en ? "I have a question before approving" : "لديّ استفسار قبل الموافقة"}
      </Link>
      {error ? (
        <p role="alert" className="mt-3 text-sm font-medium text-[color:var(--ro-danger-700)]">
          {error}
        </p>
      ) : null}
    </section>
  );
}
