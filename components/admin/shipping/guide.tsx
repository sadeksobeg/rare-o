const STEPS = {
  ar: [
    {
      title: "فعّل الوجهة",
      body: "من «الدول». سوريا مقسّمة محافظات، ولكل محافظة سعرها. الوجهة المعطّلة لا يظهر لها سعر.",
    },
    {
      title: "اعتمد السعر",
      body: "من «الأسعار». يظهر للعميل والتاجر فقط إذا كان نشطاً ومعتمداً، والجمهور يطابقه: عميل، تاجر، أو الاثنان. غير المعتمد يبقى مخفياً.",
    },
    {
      title: "المنطقة عنوان",
      body: "إذا اختار محافظة سورية يكتب الحي. الحي للعنوان فقط، ولا يغيّر الرقم. الرقم سعر المحافظة.",
    },
    {
      title: "بلا سعر معتمد",
      body: "لا يظهر رقم. طلب المتجر الذي يُرسل هكذا يُسجَّل في «الاستفسارات». «جرّب السعر» تجربة لك، و«تضمين غير المعتمد» لا ينشر السعر.",
    },
  ],
  en: [
    {
      title: "Turn the destination on",
      body: "Under Countries. Syria is split into governorates, each with its own rate. An inactive destination shows no price.",
    },
    {
      title: "Verify the rate",
      body: "Under Rates. Customers and traders see it only when it is active, verified, and the audience matches: customer, trader, or both. Unverified stays hidden.",
    },
    {
      title: "The area is an address",
      body: "A Syrian governorate asks for the neighbourhood. That is the address only. It does not change the number. The number is the governorate rate.",
    },
    {
      title: "No verified rate",
      body: "No number is shown. A storefront request submitted that way is logged under Inquiries. The simulator is a private trial. Include unverified does not publish the rate.",
    },
  ],
} as const;

export function ShippingGuide({ ar }: { ar: boolean }) {
  const steps = ar ? STEPS.ar : STEPS.en;
  return (
    <section
      aria-label={ar ? "تعليمات الشحن" : "Shipping instructions"}
      className="rounded-2xl border border-[color:var(--rad-bd)] bg-[color:var(--rad-c1)] px-4 py-4"
    >
      <h2 className="text-sm font-semibold text-[color:var(--rad-tx)]">
        {ar ? "كيف يُدار الشحن" : "How shipping is run"}
      </h2>
      <p className="mt-1 max-w-3xl text-[13px] leading-relaxed text-[color:var(--rad-tx2)]">
        {ar
          ? "العميل والتاجر لا يكتبان سعر الشحن. يختاران الوجهة، والمنصة تجلب السعر النشط المعتمد من هذا الجدول وتحفظه مع الطلب."
          : "Customers and traders do not type a shipping price. They pick a destination, and the platform stores the active verified rate from this table on the request."}
      </p>
      <ol className="mt-3 grid gap-3 sm:grid-cols-2">
        {steps.map((step, index) => (
          <li key={step.title} className="flex items-start gap-3">
            <span className="grid size-6 shrink-0 place-items-center rounded-full bg-[color:var(--rad-ac)] text-[12px] font-semibold text-white">
              {index + 1}
            </span>
            <span className="min-w-0">
              <span className="block text-sm font-semibold text-[color:var(--rad-tx)]">{step.title}</span>
              <span className="mt-0.5 block text-[13px] leading-relaxed text-[color:var(--rad-tx2)]">
                {step.body}
              </span>
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}
