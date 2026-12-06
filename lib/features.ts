/**
 * Build-time feature flags. `NEXT_PUBLIC_*` values are inlined into the client
 * bundle, so these are safe to import from both server and client components.
 */

/** Homepage compare tray + compare buttons. Off unless `NEXT_PUBLIC_ENABLE_COMPARE=1`. */
export const ENABLE_COMPARE = process.env.NEXT_PUBLIC_ENABLE_COMPARE === "1";

/**
 * Phase C customer returns UX (`/returns` eligibility + track + shipping PDF).
 * Off unless `NEXT_PUBLIC_RETURNS_UI_V2=1` — keeps the legacy policy page as fallback.
 * Alias name in docs/spec: `returnsUiV2`.
 */
export const RETURNS_UI_V2 = process.env.NEXT_PUBLIC_RETURNS_UI_V2 === "1";
