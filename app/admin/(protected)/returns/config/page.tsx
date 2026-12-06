import { ReturnPolicyConfigForm } from "@/components/admin/returns/policy-config-form";
import { getRequestDictionary } from "@/lib/i18n/server";
import { loadReturnPolicyBundle } from "@/lib/returns/ensure";

export const dynamic = "force-dynamic";

export default async function AdminReturnsConfigPage() {
  const { locale } = await getRequestDictionary();
  const ar = locale === "ar";
  const bundle = await loadReturnPolicyBundle();

  return (
    <div className="space-y-6">
      <aside
        className="rounded-xl border border-[color:var(--rad-bd)] bg-[color:var(--rad-panel,transparent)] p-4 text-sm leading-relaxed text-[color:var(--rad-tx2)]"
        role="note"
      >
        <p className="mb-2 font-medium text-[color:var(--rad-tx)]">
          {ar ? "قبل التفعيل أو التعديل" : "Before enabling or editing"}
        </p>
        <ul className="list-disc space-y-1.5 ps-5">
          <li>
            {ar
              ? "المتجر يعرض «ختم عناية» لا عبارة «سياسة إرجاع» صريحة — النصوص هنا تغذي التفاصيل بعد فتح الختم."
              : "The storefront shows a quiet care seal, not a shouted “return policy” — copy here feeds details after the seal opens."}
          </li>
          <li>
            {ar
              ? "الجدول على /returns يُولَّد من الطبقات أدناه مباشرة."
              : "The public /returns table is generated live from the tiers below."}
          </li>
          <li>
            {ar
              ? "إيقاف «تفعيل…» يخفي الختم فوراً دون حذف البيانات."
              : "Turning off enable hides the seal immediately without deleting data."}
          </li>
        </ul>
      </aside>
      <ReturnPolicyConfigForm
        locale={locale}
        enabled={bundle.enabled}
        copy={bundle.copy}
        tiers={bundle.tiers}
      />
    </div>
  );
}
