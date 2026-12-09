import Link from "next/link";
import { notFound } from "next/navigation";
import { CouponStudio } from "@/components/coupons/lab/studio";
import { prisma } from "@/lib/db/prisma";

export default async function CouponStudioPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ print?: string }>;
}) {
  const { id } = await params;
  const { print } = await searchParams;
  const c = await prisma.couponCampaign.findUnique({
    where: { id },
    include: { codes: { where: { revokedAt: null }, orderBy: { serial: "asc" }, take: 200, select: { code: true, serial: true } } },
  });
  if (!c) notFound();
  return (
    <>
      <header className="rad-phead cl-noprint">
        <div>
          <Link href={`/admin/lab/coupons/${c.id}`} className="text-sm text-[color:var(--rad-tx2)]">
            ← {c.name}
          </Link>
          <h1>استوديو التصدير</h1>
          <p>منشورات وستوري وبانر بصيغة PNG أو SVG بالخطوط المضمّنة، وأوراق طباعة بعلامات القص.</p>
        </div>
      </header>
      <CouponStudio
        startPrint={print === "1"}
        origin="https://rareoud.com"
        codes={c.codes}
        campaign={{
          name: c.name,
          type: c.type,
          value: Number(c.value),
          maxDiscount: c.maxDiscount == null ? null : Number(c.maxDiscount),
          currency: c.currency,
          endsAt: c.endsAt?.toISOString() ?? null,
          template: c.template,
          theme: c.theme,
          headlineAr: c.headlineAr,
          headlineEn: c.headlineEn,
          sublineAr: c.sublineAr,
          sublineEn: c.sublineEn,
        }}
      />
    </>
  );
}
