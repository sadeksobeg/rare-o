import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ClientCopyReviewForm } from "@/components/client-copy/review-form";
import { buildStorefrontCopyCatalog } from "@/lib/client-copy/catalog";
import { clientCopyReviewTokenMatches } from "@/lib/client-copy/gate";
import { readClientCopySubmission } from "@/lib/client-copy/storage";

export const metadata: Metadata = {
  title: "مراجعة عبارات الموقع — RARE OUD",
  robots: { index: false, follow: false, nocache: true },
};

export const dynamic = "force-dynamic";

export default async function ClientCopyReviewPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  if (!clientCopyReviewTokenMatches(token)) notFound();

  const [rows, saved] = await Promise.all([
    Promise.resolve(buildStorefrontCopyCatalog()),
    readClientCopySubmission(),
  ]);

  return (
    <main className="min-h-screen bg-ro-canvas text-ro-ink" dir="rtl" lang="ar">
      <ClientCopyReviewForm token={token} rows={rows} initial={saved} />
    </main>
  );
}
