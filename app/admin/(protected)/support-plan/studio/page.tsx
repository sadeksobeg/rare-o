import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { AdminBannerEditor, SupportPlanContentEditor } from "@/components/admin/staff/plan-cms-editors";
import { PlanStudio } from "@/components/admin/staff/plan-studio";
import { requireAdminSessionOrRedirect } from "@/lib/auth/admin-session";
import { getRequestDictionary } from "@/lib/i18n/server";
import { getAdminAnnouncementBanner, getSupportPlanCms } from "@/lib/staff/plan-cms-db";
import { listPlanBanners } from "@/lib/staff/plan-banners-db";
import { getAdminRole } from "@/lib/staff/roles";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
  title: "استوديو صفحة الخطة · Plan page studio — RARE OUD Admin",
};

/** Support's workspace for the support-plan page: banners, look, copy. */
export default async function SupportPlanStudioPage() {
  const session = await requireAdminSessionOrRedirect();
  if ((await getAdminRole(session.sub)) !== "support") redirect("/admin/support-plan");
  const { locale } = await getRequestDictionary();
  const ar = locale === "ar";
  const loc = ar ? "ar" : "en";
  const [cms, banners, adminBanner] = await Promise.all([
    getSupportPlanCms(),
    listPlanBanners(),
    getAdminAnnouncementBanner(),
  ]);
  const Back = ar ? ArrowRight : ArrowLeft;

  return (
    <section data-admin-support-plan-studio="" className="sps">
      <header className="sps-head">
        <div>
          <Link href="/admin/support-plan" prefetch={false} className="sps-back">
            <Back width={14} height={14} strokeWidth={1.5} aria-hidden />
            {ar ? "خطة الدعم" : "Support plan"}
          </Link>
          <h1>{ar ? "استوديو صفحة الخطة" : "Plan page studio"}</h1>
          <p>
            {ar
              ? "كل ما يراه المالك في صفحة الخطة: اللافتات، القالب، ترتيب الأقسام، والنصوص."
              : "Everything the owner sees on the plan page: banners, look, section order and copy."}
          </p>
        </div>
        <Link href="/admin/support-plan" prefetch={false} className="rad-btn rad-gh">
          {ar ? "عرض الصفحة" : "View the page"}
        </Link>
      </header>
      <PlanStudio
        locale={loc}
        banners={banners}
        theme={cms.theme}
        sections={cms.sections}
        copyEditor={<SupportPlanContentEditor initial={cms} locale={loc} />}
        adminBannerEditor={<AdminBannerEditor initial={adminBanner} locale={loc} />}
      />
    </section>
  );
}
