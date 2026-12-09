import "@/styles/coupons-lab.css";
import type { Metadata } from "next";
import { requireLabSupportPage } from "@/lib/coupons/lab";
import { fontClass } from "@/app/fonts";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Coupons lab",
  robots: { index: false, follow: false, nocache: true },
};

/**
 * Hidden coupons centre. Support (our company) only: the owner and the client's
 * admins get a plain 404, and nothing in the menu links here until launch.
 */
export default async function CouponsLabLayout({ children }: { children: React.ReactNode }) {
  await requireLabSupportPage();
  return (
    <div data-lab="coupons" className={`space-y-6 pb-10 ${fontClass("ar")} ${fontClass("en")}`}>
      {children}
    </div>
  );
}
