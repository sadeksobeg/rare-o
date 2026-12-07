/** Shared class strings for native admin form controls (select / textarea / input). */
export const controlClass =
  "w-full rounded-[var(--ro-r-sm)] border border-[var(--ro-border-control)] bg-[var(--ro-bg-elevated)] px-3 py-2 text-[var(--ro-text)] outline-none transition-colors placeholder:text-[var(--ro-text-muted)] focus:border-[var(--ro-focus)] focus:outline focus:outline-2 focus:outline-offset-2 focus:outline-[var(--ro-focus)]";

/**
 * Native `<select>`: hide the OS arrow and reserve inline-end space so the
 * chevron never covers RTL/LTR text. Background glyph sits at inline-end
 * (right in LTR, left in RTL via the `rtl:` variant).
 */
export const selectControlClass =
  "w-full appearance-none rounded-[var(--ro-r-sm)] border border-[var(--ro-border-control)] bg-[var(--ro-bg-elevated)] py-2 ps-3 pe-10 text-[var(--ro-text)] outline-none transition-colors focus:border-[var(--ro-focus)] focus:outline focus:outline-2 focus:outline-offset-2 focus:outline-[var(--ro-focus)] [-webkit-appearance:none] bg-no-repeat bg-[length:1rem] bg-[position:right_0.75rem_center] rtl:bg-[position:left_0.75rem_center] [background-image:url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%238a8090' stroke-width='1.5' stroke-linecap='round' stroke-linejoin='round'><path d='m6 9 6 6 6-6'/></svg>\")]";

export const controlLabelClass = "block space-y-1.5 text-sm";
export const controlLabelTextClass =
  "font-medium text-[var(--ro-text)]";
export const formErrorClass = "text-sm text-[var(--ro-danger-700)]";
