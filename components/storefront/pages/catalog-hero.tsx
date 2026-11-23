import type { Locale } from "@/lib/i18n/config";
import { RoImage } from "@/components/ui/ro-image";
import { StageFx } from "@/components/storefront/stage-fx";

/**
 * Catalog opening: a designed "collection wall" — columns of the catalog's own
 * photographs drifting endlessly on a tilted plane, under the title.
 */
export function CatalogHero({
  locale,
  eyebrow,
  title,
  body,
  images,
}: {
  locale: Locale;
  eyebrow: string;
  title: string;
  body: string;
  images: string[];
}) {
  const cols = 4;
  const pool = images.length ? images : [];
  const columns = Array.from({ length: cols }, (_, c) =>
    Array.from({ length: Math.max(4, Math.ceil(pool.length / cols) + 2) }, (_, i) => pool[(c * 3 + i * 2) % Math.max(1, pool.length)])
  );
  const words = title.split(" ");

  return (
    <section data-folio-band className="ro-stage ro-story-dark ro-wall-hero">
      <div className="ro-wall" aria-hidden>
        <div className="ro-wall__plane">
          {pool.length
            ? columns.map((col, c) => (
                <div key={c} className={`ro-wall__col ${c % 2 ? "is-down" : ""}`}>
                  {/* the list twice, so the loop is seamless */}
                  {[...col, ...col].map((src, i) => (
                    <div key={`${c}-${i}`} className="ro-wall__tile">
                      <RoImage src={src} alt="" fill sizes="22vw" className="object-cover" />
                    </div>
                  ))}
                </div>
              ))
            : null}
        </div>
      </div>
      <div className="ro-wall__veil" aria-hidden />

      <div data-stage-copy className="ro-stage__inner">
        <div className="ro-story-mark ro-story-rise" style={{ ["--d" as string]: "0.05s" }}>
          <span className="ro-story-mark__rule" aria-hidden />
          <p className="ro-story-mark__label">{eyebrow}</p>
        </div>
        <h1 className="ro-stage__title">
          {words.map((w, i) => (
            <span key={`${w}-${i}`} className="ro-story-line ro-stage__line">
              <span className="ro-story-word" style={{ ["--d" as string]: `${0.12 + i * 0.07}s` }}>
                {w}
                {i < words.length - 1 ? " " : ""}
              </span>
            </span>
          ))}
        </h1>
        <p className="ro-stage__body ro-story-rise" style={{ ["--d" as string]: "0.5s" }}>
          {body}
        </p>
      </div>

      <StageFx rtl={locale === "ar"} />
      <span className="ro-stage__cue" aria-hidden />
    </section>
  );
}
