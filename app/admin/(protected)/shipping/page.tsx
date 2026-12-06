import { DestinationBoard } from "@/components/admin/shipping/destination-board";
import { prisma } from "@/lib/db/prisma";
import { getRequestDictionary } from "@/lib/i18n/server";
import { loadDestinationBoard } from "@/lib/shipping/destination-board";
import Link from "next/link";

export const dynamic = "force-dynamic";

/** Shipping, simply: destinations, their currency, their methods and prices. */
export default async function AdminShippingHubPage({ searchParams }: { searchParams: Promise<{ c?: string }> }) {
  const { c } = await searchParams;
  const { locale } = await getRequestDictionary();
  const ar = locale === "ar";
  const [board, unverified, inquiries] = await Promise.all([
    loadDestinationBoard(),
    prisma.shippingRate.count({ where: { verified: false, active: true } }),
    prisma.shippingInquiry.count({ where: { status: "NEW" } }),
  ]);
  return (
    <div className="space-y-4">
      {unverified || inquiries ? (
        <div className="rad-dnotes" role="status">
          {inquiries ? (
            <Link href="/admin/shipping/inquiries" prefetch={false}>
              {ar ? `${inquiries} استفسار شحن جديد بانتظار رد` : `${inquiries} new shipping inquiries`}
            </Link>
          ) : null}
          {unverified ? (
            <Link href="/admin/shipping/rates" prefetch={false}>
              {ar ? `${unverified} سعر غير معتمد (مخفي عن العملاء)` : `${unverified} unapproved rates (hidden from customers)`}
            </Link>
          ) : null}
        </div>
      ) : null}
      <DestinationBoard countries={board.countries} methods={board.methods} locale={locale} initial={c ?? null} />
    </div>
  );
}
