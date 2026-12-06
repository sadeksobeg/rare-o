import { redirect } from "next/navigation";

/** The promo bands became the carousel, managed under Offers. */
export default function AdminPromosPage() {
  redirect("/admin/offers/carousel");
}
