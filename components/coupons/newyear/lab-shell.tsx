import "@/styles/newyear-lab.css";
import Link from "next/link";
import { Sparkles } from "lucide-react";
import { fontClass } from "@/app/fonts";

/** Frame for the small hidden pages (wallet, offers, coupon). */
export function LabShell({ lang, children, title, sub }: { lang: "ar" | "en"; children: React.ReactNode; title: string; sub?: string }) {
  const ar = lang === "ar";
  return (
    <div data-lab="newyear" dir={ar ? "rtl" : "ltr"} lang={lang} className={`${fontClass("ar")} ${fontClass("en")}`}>
      <div className="ny-sky" aria-hidden>
        <div className="ny-aurora a1" />
        <div className="ny-aurora a2" />
      </div>
      <div className="ny-content">
        <div className="ny-ribbon">
          <Sparkles size={14} strokeWidth={1.5} aria-hidden />
          {ar ? "معاينة مخفية · لا يراها العملاء حتى الاعتماد" : "Hidden preview · not visible to customers"}
        </div>
        <section className="ny-section">
          <Link href="/lab/newyear" className="text-sm text-[color:var(--plum-200)]">
            {ar ? "← خزائن 2027" : "← The 2027 chests"}
          </Link>
          <h1 className="ny-h2 ny-display mt-4">{title}</h1>
          {sub ? <p className="ny-sub">{sub}</p> : null}
          {children}
        </section>
      </div>
    </div>
  );
}
