import type { Metadata } from "next";
import Link from "next/link";
import { CouponCard, artFromCampaign } from "@/components/coupons/coupon-art";
import { LabShell } from "@/components/coupons/newyear/lab-shell";
import { prisma } from "@/lib/db/prisma";
import { requireLabAccess } from "@/lib/coupons/lab";
import { campaignState } from "@/lib/coupons/service";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { robots: { index: false, follow: false, nocache: true } };

/** Public coupons marked "listed": what the offers page will show after launch. */
export default async function LabOffersPage({ searchParams }: { searchParams: Promise<{ lang?: string }> }) {
  await requireLabAccess();
  const lang: "ar" | "en" = (await searchParams).lang === "en" ? "en" : "ar";
  const ar = lang === "ar";
  const rows = await prisma.couponCampaign.findMany({
    where: { listed: true, status: "active", eligibility: "everyone" },
    include: { codes: { where: { phoneKey: null, revokedAt: null }, orderBy: { serial: "asc" }, take: 1 } },
    orderBy: { endsAt: "asc" },
  });
  const now = new Date();
  const live = rows.filter((c) => c.codes[0] && ["active", "scheduled"].includes(campaignState(c, now)));
  return (
    <LabShell lang={lang} title={ar ? "عروض الموسم" : "Season offers"} sub={ar ? "كوبونات للجميع، تُكتب في نموذج الطلب." : "Coupons for everyone, entered in the request form."}>
      {live.length === 0 ? (
        <p className="ny-note mt-10">{ar ? "لا عروض منشورة حالياً." : "No offers right now."}</p>
      ) : (
        <div className="mt-10 grid gap-6 md:grid-cols-2">
          {live.map((c) => (
            <Link key={c.id} href={`/lab/c/${encodeURIComponent(c.codes[0].code)}`} className="ny-glass block p-5">
              <CouponCard d={artFromCampaign({ ...c, value: Number(c.value), maxDiscount: c.maxDiscount == null ? null : Number(c.maxDiscount) }, c.codes[0], lang, null)} id={`o-${c.id}`} />
            </Link>
          ))}
        </div>
      )}
    </LabShell>
  );
}
