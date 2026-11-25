/** A page opened before a release cannot call the new server's actions. Find out, then reload once. */
const MINE = process.env.RO_GIT_SHA ?? "";

export async function releasedSha(): Promise<string | null> {
  try {
    const r = await fetch("/api/health", { cache: "no-store" });
    const j = (await r.json()) as { build?: { sha?: string } };
    return j.build?.sha ?? null;
  } catch {
    return null;
  }
}

export async function isStaleBuild(): Promise<boolean> {
  if (!MINE || MINE === "unknown") return false;
  const live = await releasedSha();
  return Boolean(live && live !== "unknown" && !MINE.startsWith(live) && !live.startsWith(MINE));
}

/** Reloads at most once per build, so a page can never loop. */
export function reloadOnce(): boolean {
  try {
    const key = `ro-reloaded-${MINE || "x"}`;
    if (sessionStorage.getItem(key)) return false;
    sessionStorage.setItem(key, "1");
  } catch {
    return false;
  }
  window.location.reload();
  return true;
}
