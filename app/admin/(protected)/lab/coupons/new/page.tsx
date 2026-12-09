import Link from "next/link";
import { CampaignForm } from "@/components/coupons/lab/forms";
import { loadScopeOptions } from "@/app/admin/(protected)/lab/coupons/scope-options";

export default async function NewCouponPage() {
  const { categories, products } = await loadScopeOptions();
  return (
    <>
      <header className="rad-phead">
        <div>
          <Link href="/admin/lab/coupons" className="text-sm text-[color:var(--rad-tx2)]">
            ← مركز الكوبونات
          </Link>
          <h1>حملة جديدة</h1>
          <p>تُحفظ مسودة. لا يعمل الكود حتى الاعتماد، ولا يراه أحد خارج المختبر.</p>
        </div>
      </header>
      <CampaignForm
        categories={categories}
        products={products}
        initial={{
          name: "",
          category: "seasonal",
          type: "percent",
          value: 10,
          maxDiscount: null,
          minSubtotal: null,
          scope: "all",
          scopeIds: [],
          excludeSale: true,
          eligibility: "everyone",
          usageLimit: null,
          perPhoneLimit: 1,
          startsAt: "",
          endsAt: "",
          template: "ticket",
          theme: "night",
          headlineAr: "هدية من رير عود",
          headlineEn: "A gift from Rare Oud",
          sublineAr: "",
          sublineEn: "",
          internalNote: "",
          listed: false,
          code: "",
        }}
      />
    </>
  );
}
