import { getRequestDictionary } from "@/lib/i18n/server";
import { href } from "@/lib/href";

/**
 * Unmatched addresses. Self-contained styles on purpose: a stylesheet imported
 * here would be attached to every page of the app.
 */
export default async function NotFound() {
  const { dict, locale } = await getRequestDictionary();
  const link = {
    display: "inline-flex",
    alignItems: "center",
    minHeight: "3rem",
    paddingInline: "1.6rem",
    borderRadius: "999px",
    textDecoration: "none",
    fontSize: "1rem",
  } as const;

  return (
    <main
      id="main-content"
      style={{
        minHeight: "100dvh",
        boxSizing: "border-box",
        display: "grid",
        placeContent: "center",
        justifyItems: "center",
        gap: "1.1rem",
        padding: "4rem 1.5rem",
        textAlign: "center",
        background: "radial-gradient(ellipse 60% 45% at 50% 40%, #2a0d44, #08060a 72%)",
        color: "#f4e7d8",
        fontFamily: "var(--font-plex-ar), var(--font-source), system-ui, sans-serif",
      }}
    >
      {/* SF-10: 404 must stay out of search indexes */}
      <meta name="robots" content="noindex, nofollow" />
      <style>{`body{margin:0;background:#08060a}.ro-skip-link{position:absolute;inset-inline-start:-9999px}`}</style>
      <p aria-hidden style={{ margin: 0, fontSize: "clamp(4.5rem,18vw,9rem)", lineHeight: 1, color: "#b794d4", fontFamily: "var(--font-amiri), var(--font-cormorant), serif" }}>
        <bdi dir="ltr">404</bdi>
      </p>
      <h1 style={{ margin: 0, fontSize: "clamp(1.6rem,5vw,2.4rem)", fontWeight: 500, lineHeight: 1.5, fontFamily: "var(--font-amiri), var(--font-cormorant), serif" }}>
        {dict.common.errorNotFound}
      </h1>
      <p style={{ margin: 0, maxWidth: "34ch", lineHeight: 1.8, color: "#d5c8bb" }}>{dict.common.errorBody}</p>
      <p style={{ margin: "0.8rem 0 0", display: "flex", flexWrap: "wrap", gap: "0.8rem", justifyContent: "center" }}>
        <a href={href("/", locale)} style={{ ...link, background: "#f4e7d8", color: "#08060a" }}>
          {dict.nav.home}
        </a>
        <a href={href("/catalog", locale)} style={{ ...link, border: "1px solid rgba(244,231,216,.4)", color: "#f4e7d8" }}>
          {dict.nav.catalog}
        </a>
      </p>
    </main>
  );
}
