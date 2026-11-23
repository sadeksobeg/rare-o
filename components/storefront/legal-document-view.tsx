import type { LegalDocument } from "@/lib/content/legal";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import type { Locale } from "@/lib/i18n/config";
import { PageStage } from "@/components/storefront/page-stage";
import { LegalReader } from "@/components/storefront/pages/legal-reader";

type Props = {
  doc: LegalDocument;
  dict: Dictionary;
  locale: Locale;
  /** Fallback banner when markdown has no banner but placeholders remain. */
  placeholderBanner?: string;
};

/** Privacy / terms / cookies: cinematic opening + a calm, numbered reading layout. */
export function LegalDocumentView({ doc, dict, locale, placeholderBanner }: Props) {
  const sections = doc.sections.length
    ? doc.sections
    : doc.fallbackBody
      ? [{ id: "content", title: doc.title, body: doc.fallbackBody }]
      : [];

  const banner = doc.banner || (doc.isPlaceholder ? placeholderBanner : undefined);
  const updatedLabel = doc.lastUpdated || dict.privacy.updated;
  const many = sections.length > 1;

  return (
    <div>
      <PageStage
        locale={locale}
        mark="knot"
        image="/story/photos/trunk-lock.webp"
        eyebrow={updatedLabel}
        title={doc.title}
        body={
          doc.description ??
          (locale === "ar"
            ? "اقرأ على مهل؛ كل بند مرقّم لتعود إليه بسهولة."
            : "Read at your own pace; every clause is numbered so you can return to it.")
        }
      />

      <div className="ro-legal mx-auto grid max-w-6xl gap-12 lg:grid-cols-[240px_minmax(0,1fr)]">
        <aside className="hidden lg:block">
          <div className="sticky top-28">
            <LegalReader sections={sections.map((s) => ({ id: s.id, title: s.title }))} label={dict.privacy.tocLabel} />
          </div>
        </aside>

        <article data-legal-article className="ro-legal__article">
          {banner ? (
            <p role="note" className="ro-legal__banner">
              {banner}
            </p>
          ) : null}
          {sections.map((s, i) => (
            <section key={s.id} id={s.id} className="ro-legal__section scroll-mt-28">
              {many ? (
                <h2 className="ro-legal__h">
                  <span className="ro-legal__n" aria-hidden>
                    <bdi dir="ltr">{String(i + 1).padStart(2, "0")}</bdi>
                  </span>
                  {s.title}
                </h2>
              ) : null}
              <div className="ro-legal__body">{s.body}</div>
            </section>
          ))}
        </article>
      </div>
    </div>
  );
}
