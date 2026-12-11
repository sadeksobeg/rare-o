/** Restore bin and slowness tabs (filled in by the next change). */
export type ExtraTab = "restore" | "perf";
export const EXTRA_TABS: readonly ExtraTab[] = [];

export async function DiagnoseExtraTabs(props: { tab: ExtraTab; ar: boolean; locale: "ar" | "en" }) {
  void props;
  return null;
}
