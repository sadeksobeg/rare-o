import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CouponCard, artFromCampaign } from "@/components/coupons/coupon-art";
import { CopyCode } from "@/components/coupons/newyear/copy-code";
import { LabShell } from "@/components/coupons/newyear/lab-shell";
import { prisma } from "@/lib/db/prisma";
import { normalizeCode } from "@/lib/coupons/engine";
import { requireLabAccess } from "@/lib/coupons/lab";
import { campaignState } from "@/lib/coupons/service";
import { LABELS } from "@/lib/coupons/constants";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { robots: { index: false, follow: false, nocache: true } };

export default async function LabCouponPage({ params, searchParams }: { params: Promise<{ code: string }>; searchParams: Promise<{ lang?: string }> }) {
  await requireLabAccess();
  const lang: "ar" | "en" = (await searchParams).lang === "en" ? "en" : "ar";
  const ar = lang === "ar";
  const code = normalizeCode(decodeURIComponent((await params).code));
  const row = await prisma.couponCode.findUnique({ where: { code }, include: { campaign: true } });
  if (!row || row.revokedAt || ["draft", "rejected", "archived"].includes(row.campaign.status)) notFound();
  const c = row.campaign;
  const state = campaignState(c);
  const art = artFromCampaign({ ...c, value: Number(c.value), maxDiscount: c.maxDiscount == null ? null : Number(c.maxDiscount) }, row, lang, "https://rareoud.com");
  const rules = [
    c.minSubtotal ? (ar ? `حد أدنى للسلة ${Number(c.minSubtotal)}$` : `Minimum cart $${Number(c.minSubtotal)}`) : null,
    c.excludeSale ? (ar ? "لا يشمل القطع المخفّضة" : "Not on pieces already on sale") : null,
    c.perPhoneLimit === 1 ? (ar ? "مرة واحدة لكل رقم هاتف" : "Once per phone number") : null,
    row.phoneKey ? (ar ? `مخصّص لرقم ينتهي بـ ${row.phoneKey.slice(-3)}` : `For a number ending ${row.phoneKey.slice(-3)}`) : null,
  ].filter(Boolean) as string[];
  const steps = ar
    ? ["أضف القطع التي تحبها إلى السلة.", "في نموذج الطلب اكتب رقم هاتفك ثم الكود، وسترى الخصم فوراً.", "أرسل الطلب على واتساب كالمعتاد، والخصم مذكور في الرسالة."]
    : ["Add the pieces you love to your cart.", "In the request form, enter your phone and then the code; the discount shows at once.", "Send the request on WhatsApp as usual; the discount is in the message."];

  return (
    <LabShell lang={lang} title={ar ? c.headlineAr || "هديتك" : c.headlineEn || "Your gift"} sub={`${LABELS.state[state][lang]}`}>
      <div className="ny-ticket mx-auto mt-10 max-w-3xl">
        <CouponCard d={art} id="one" />
      </div>
      <div className="mt-8 text-center">
        <CopyCode code={row.code} label={ar ? "انسخ" : "Copy"} done={ar ? "نُسخ" : "Copied"} />
        <ul className="mt-5 flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm text-[color:var(--plum-200)]">
          {rules.map((r) => (
            <li key={r}>✦ {r}</li>
          ))}
        </ul>
      </div>
      <ol className="ny-glass mx-auto mt-10 grid max-w-3xl gap-4 p-6 sm:grid-cols-3">
        {steps.map((s, i) => (
          <li key={s} className="text-sm leading-7">
            <b className="ny-num block text-3xl text-[color:var(--amber-400)]">{i + 1}</b>
            {s}
          </li>
        ))}
      </ol>
    </LabShell>
  );
}
