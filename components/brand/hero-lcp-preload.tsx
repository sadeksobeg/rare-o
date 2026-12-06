/** Login-style extruded mark ? keep in sync with LogoScene / StaticLogoMark. */
const HERO_MARK_LCP_SRC = "/brand/logo-mark.svg";

/**
 * Optional `<link rel="preload">` for the hero LCP asset (home only).
 * HeroResonance uses LogoScene; reduced-motion falls back to the same SVG.
 */
export function HeroLcpPreload() {
  return (
    <link
      rel="preload"
      as="image"
      href={HERO_MARK_LCP_SRC}
      type="image/svg+xml"
      fetchPriority="high"
    />
  );
}
