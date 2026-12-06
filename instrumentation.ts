/**
 * Server errors (pages, server actions, route handlers) go to the support
 * console's error log. Node runtime only; the log itself never throws.
 */
export async function register() {}

export async function onRequestError(
  err: unknown,
  request: { path: string; method: string; headers: Record<string, string | string[] | undefined> },
  context: { routerKind: string; routePath: string; routeType: string }
) {
  // the import sits inside the runtime test so the edge build drops it
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const e = err as Error & { digest?: string };
    // a page older than the server after a release is not a fault
    if (/Failed to find Server Action|NEXT_NOT_FOUND|NEXT_REDIRECT/i.test(`${e?.message ?? ""} ${e?.digest ?? ""}`)) return;
    const { recordAppError } = await import("./lib/ops/error-log");
    const ua = request.headers["user-agent"];
    await recordAppError({
      source: "server",
      message: e?.message || String(err),
      digest: e?.digest,
      path: `${request.method} ${request.path}`,
      detail: `${context.routeType} ${context.routePath}\n${(e?.stack ?? "").split("\n").slice(0, 12).join("\n")}`,
      userAgent: Array.isArray(ua) ? ua[0] : ua,
    });
  }
}
