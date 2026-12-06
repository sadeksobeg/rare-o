import { ReturnPolicyConfigForm } from "@/components/admin/returns/policy-config-form";
import { requireAdminSession } from "@/lib/auth/admin-session";
import { getRequestDictionary } from "@/lib/i18n/server";
import {
  listProductsForReturnExceptions,
} from "@/lib/returns/admin-service";
import {
  loadReturnPolicyAdminBundle,
  listReturnReplyTemplates,
} from "@/lib/returns/ensure";
import { canEditReturnPolicy } from "@/lib/returns/permissions";
import { getAdminRole } from "@/lib/staff/roles";

export const dynamic = "force-dynamic";

export default async function AdminReturnsConfigPage() {
  const { locale } = await getRequestDictionary();
  const ar = locale === "ar";
  const session = await requireAdminSession();
  const role = await getAdminRole(session.sub);
  const canEdit = canEditReturnPolicy(role);

  const [adminBundle, products, templates] = await Promise.all([
    loadReturnPolicyAdminBundle(),
    listProductsForReturnExceptions(100),
    listReturnReplyTemplates(),
  ]);

  const initial = adminBundle.draft ?? adminBundle.live;

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <h1 className="text-xl font-medium text-[color:var(--rad-tx)]">
          {ar ? "مركز التحكم — السياسة والطبقات" : "Control Center — policy & tiers"}
        </h1>
        <p className="text-sm text-[color:var(--rad-tx2)]">
          {ar
            ? "مسودة ← نشر ← استعادة السابقة. المتجر لا يرى التعديل قبل النشر."
            : "Draft → publish → restore previous. Storefront never sees edits before publish."}
        </p>
      </header>
      <ReturnPolicyConfigForm
        locale={locale}
        canEdit={canEdit}
        initial={initial}
        hasPrevious={Boolean(adminBundle.previous)}
        hasUnpublishedDraft={adminBundle.hasUnpublishedDraft}
        draftUpdatedAt={adminBundle.draftUpdatedAt}
        publishedAt={adminBundle.publishedAt}
        products={products.map((p) => ({
          id: p.id,
          slug: p.slug,
          nameAr: p.nameAr,
          nameEn: p.nameEn,
          retailPrice: p.retailPrice == null ? null : Number(p.retailPrice),
          status: p.status,
          returnsExcluded: p.returnsExcluded,
          returnCustomWindowDays: p.returnCustomWindowDays,
        }))}
        templates={templates}
      />
    </div>
  );
}
