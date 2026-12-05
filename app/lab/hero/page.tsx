import { OudArtLab } from "@/components/lab/oud-art/oud-art-lab";
import { getRequestLocale } from "@/lib/i18n/server";

export const dynamic = "force-dynamic";

export default async function LabHeroPage() {
  const locale = await getRequestLocale();
  return <OudArtLab locale={locale === "en" ? "en" : "ar"} />;
}
