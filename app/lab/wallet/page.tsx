import type { Metadata } from "next";
import Link from "next/link";
import { cookies } from "next/headers";
import { CouponCard, artFromCampaign } from "@/components/coupons/coupon-art";
import { LabShell } from "@/components/coupons/newyear/lab-shell";
import { requireLabAccess, verifyValue, WALLET_COOKIE } from "@/lib/coupons/lab";
import { walletForPhone } from "@/lib/coupons/service";
import { LABELS } from "@/lib/coupons/constants";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { robots: { index: false, follow: false, nocache: true } };

/**
 * The phone's coupons. Opened only with proof of the number: the signed cookie
 * set when a chest was opened on this device, or a signed link support sends
 * on WhatsApp (?w=…). Typing someone else's number shows nothing.
 */
export default async function LabWalletPage({ searchParams }: { searchParams: Promise<{ lang?: string; w?: string }> }) {
  await requireLabAccess();
  const sp = await searchParams;
  const lang: "ar" | "en" = sp.lang === "en" ? "en" : "ar";
  const ar = lang === "ar";
  const key = verifyValue("wallet", sp.w) ?? verifyValue("wallet", (await cookies()).get(WALLET_COOKIE)?.value);
  const items = key ? await walletForPhone(key) : [];

  return (
    <LabShell
      lang={lang}
      title={ar ? "محفظة الهدايا" : "Gift wallet"}
      sub={key ? (ar ? `هدايا الرقم المنتهي بـ ${key.slice(-3)}` : `Gifts for the number ending ${key.slice(-3)}`) : undefined}
    >
      {!key ? (
        <div className="ny-glass mx-auto mt-10 max-w-xl p-8 text-center leading-8">
          <p>{ar ? "افتح صندوقاً من هذا الجهاز لتظهر هداياك هنا، أو اطلب من فريق الدعم رابط محفظتك على واتساب." : "Open a chest from this device to see your gifts here, or ask support for your wallet link on WhatsApp."}</p>
          <Link href="/lab/newyear#chests" className="ny-cta">{ar ? "إلى الخزائن" : "To the chests"}</Link>
        </div>
      ) : items.length === 0 ? (
        <p className="ny-note mt-10">{ar ? "لا هدايا على هذا الرقم بعد." : "No gifts on this number yet."}</p>
      ) : (
        <div className="mt-10 grid gap-6 md:grid-cols-2">
          {items.map((i) => (
            <Link key={i.code} href={`/lab/c/${encodeURIComponent(i.code)}`} className={`ny-glass block p-5 ${i.state !== "active" ? "opacity-60" : ""}`}>
              <CouponCard
                d={artFromCampaign({ ...i.campaign, value: Number(i.campaign.value), maxDiscount: i.campaign.maxDiscount == null ? null : Number(i.campaign.maxDiscount) }, { code: i.code }, lang, null)}
                id={`w-${i.code}`}
              />
              <p className="mt-3 text-center text-sm text-[color:var(--plum-200)]">
                {i.state === "used" ? (ar ? "مستخدم" : "Used") : LABELS.state[i.state][lang]}
              </p>
            </Link>
          ))}
        </div>
      )}
    </LabShell>
  );
}
