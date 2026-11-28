import { redirect } from "next/navigation";

export default async function AdminPromoDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  redirect(`/admin/offers/carousel/${id}`);
}
