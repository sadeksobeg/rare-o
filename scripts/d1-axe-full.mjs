/**
 * D1 — axe on all C1 routes × ar/en × 390 + 1440.
 * Exit 1 on critical or serious violations.
 * Output: docs/pro-readiness/AXE-RESULTS.json
 */
import { chromium } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT_DIR = path.join(ROOT, "docs", "pro-readiness");
const BASE = process.env.PLAYWRIGHT_BASE_URL || "http://127.0.0.1:3000";
const WIDTHS = [390, 1440];
const LOCALES = ["ar", "en"];

const PUBLIC = [
  "/",
  "/catalog",
  "/product/oud-classic-21",
  "/cart",
  "/request",
  "/offers",
  "/contact",
  "/privacy",
];
const ADMIN = [
  "/admin/login",
  "/admin",
  "/admin/requests",
  "/admin/deals",
  "/admin/wholesale",
  "/admin/customers",
  "/admin/inbox",
  "/admin/traders",
  "/admin/products",
  "/admin/categories",
  "/admin/brokerage",
  "/admin/notifications",
  "/admin/settings",
  "/admin/team",
  "/admin/support-plan",
  "/admin/support",
  "/admin/channel",
  "/admin/profile",
];
const TRADER = [
  "/trader/login",
  "/trader",
  "/trader/deals",
  "/trader/wholesale",
  "/trader/offers",
  "/trader/profile",
  "/trader/brokerage",
  "/trader/notifications",
];

// /admin/login is a 404 now; the real sign-in lives at /e/<ADMIN_LOGIN_KEY>.
// "/admin/login" stays the logical route name; the key never reaches the report.
const ADMIN_LOGIN_KEY = (process.env.ADMIN_LOGIN_KEY || "").trim();
const ADMIN_LOGIN_PATH = ADMIN_LOGIN_KEY ? `/e/${ADMIN_LOGIN_KEY}` : null;
const redact = (s) =>
  ADMIN_LOGIN_KEY ? String(s).split(ADMIN_LOGIN_KEY).join("<ADMIN_LOGIN_KEY>") : String(s);

function storefrontPath(routePath, locale) {
  if (routePath === "/admin/login") return ADMIN_LOGIN_PATH;
  if (routePath.startsWith("/admin") || routePath.startsWith("/trader")) {
    return routePath;
  }
  if (locale === "en") {
    return routePath === "/" ? "/en" : `/en${routePath}`;
  }
  return routePath;
}

function routeUrl(routePath, locale) {
  const p = storefrontPath(routePath, locale);
  if (!p) return null;
  // Locale is encoded in the path (/ vs /en/…). Appending ?lang= loops with middleware.
  return `${BASE}${p}`;
}

async function runAxeOnPage(page, entry) {
  const { route, locale, width, url } = entry;
  await page.setViewportSize({ width, height: 900 });
  // catalog/home can keep long-polling or image work; networkidle is flaky on Windows.
  const res = await page.goto(url, { waitUntil: "domcontentloaded", timeout: 90_000 });
  // Scroll-reveal content (components/motion/reveal.tsx) fades in via
  // IntersectionObserver + a staggered CSS transition; scanning before it
  // settles makes axe see transient low-contrast/near-invisible text and
  // flags a false "color-contrast" violation. Wait for every reveal node
  // to reach `is-visible` (bounded) instead of guessing a fixed delay.
  await page
    .waitForFunction(
      () =>
        document.querySelectorAll(".ro-reveal-base:not(.is-visible)")
          .length === 0,
      { timeout: 3000 }
    )
    .catch(() => {});
  // Page-stage / view-transition entrances (CSS + WAAPI) also fade text in;
  // wait for every finite running animation to settle (bounded).
  await page
    .waitForFunction(
      () =>
        document
          .getAnimations()
          .every(
            (a) =>
              a.playState !== "running" ||
              a.effect?.getComputedTiming().iterations === Infinity
          ),
      { timeout: 4000 }
    )
    .catch(() => {});
  await page.waitForTimeout(150);
  const analysis = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();

  const bad = analysis.violations.filter((v) =>
    ["critical", "serious"].includes(v.impact)
  );

  return {
    route,
    locale,
    width,
    url: redact(url),
    status: res?.status() ?? 0,
    violationCount: analysis.violations.length,
    failed: bad.length > 0,
    seriousOrCritical: bad.map((v) => ({
      id: v.id,
      impact: v.impact,
      help: v.help,
      nodes: v.nodes.length,
      targets: v.nodes.slice(0, 3).map((n) => `${n.target.join(" ")} | ${(n.failureSummary || "").split(String.fromCharCode(10))[1] || ""}`),
    })),
  };
}

/**
 * Logs in via the real login form (not a cookie hack) so the shared
 * context's session cookie is the one the app itself issues. Without this,
 * every /admin/* and /trader/* route in the matrix below just redirects to
 * its login page and axe silently re-scans the login screen instead of the
 * actual protected content — which is what made every prior "full sweep"
 * never actually cover a single authenticated screen.
 */
async function login(page, { loginPath, email, password, label }) {
  if (!loginPath) {
    console.warn(`[d1-axe] skipping ${label} login — ADMIN_LOGIN_KEY not set`);
    return false;
  }
  if (!email || !password) {
    console.warn(
      `[d1-axe] skipping ${label} login — no credentials in env (set ADMIN_EMAIL/ADMIN_PASSWORD or TRADER_EMAIL/TRADER_PASSWORD)`
    );
    return false;
  }
  await page.goto(`${BASE}${loginPath}`, {
    waitUntil: "domcontentloaded",
    timeout: 30_000,
  });
  await page.fill('input[name="email"]', email);
  await page.fill('input[name="password"]', password);
  await Promise.all([
    page.waitForURL((u) => !u.pathname.endsWith(loginPath), {
      timeout: 15_000,
    }),
    // The header's language toggle is also a submit button and comes first in
    // the page, so click the submit button of the form that holds the password.
    page.click('form:has(input[name="password"]) button[type="submit"]'),
  ]).catch((e) => {
    throw new Error(redact(`${label} login did not navigate away from ${loginPath}: ${e.message}`));
  });
  return true;
}

async function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });

  const browser = await chromium.launch({
    headless: true,
    channel: process.env.PW_CHANNEL || "chrome",
  });

  const routes = [...PUBLIC, ...ADMIN, ...TRADER];
  const matrix = [];
  for (const locale of LOCALES) {
    for (const width of WIDTHS) {
      for (const route of routes) {
        if (route === "/admin/login" && !ADMIN_LOGIN_PATH) continue;
        matrix.push({
          route,
          locale,
          width,
          url: routeUrl(route, locale),
        });
      }
    }
  }

  const results = [];
  let failed = false;

  // Reduced motion: same final colours, no mid-fade frames for color-contrast to catch.
  const context = await browser.newContext({ reducedMotion: "reduce" });
  const page = await context.newPage();

  const adminLoggedIn = await login(page, {
    loginPath: ADMIN_LOGIN_PATH,
    email: process.env.ADMIN_EMAIL,
    password: process.env.ADMIN_PASSWORD,
    label: "admin",
  });
  const traderLoggedIn = await login(page, {
    loginPath: "/trader/login",
    email: process.env.TRADER_EMAIL,
    password: process.env.TRADER_PASSWORD,
    label: "trader",
  });
  if (!adminLoggedIn) {
    matrix.splice(
      0,
      matrix.length,
      ...matrix.filter((e) => !ADMIN.includes(e.route) || e.route === "/admin/login")
    );
  }
  if (!traderLoggedIn) {
    matrix.splice(
      0,
      matrix.length,
      ...matrix.filter((e) => !TRADER.includes(e.route) || e.route === "/trader/login")
    );
  }

  for (const entry of matrix) {
    try {
      const row = await runAxeOnPage(page, entry);
      results.push(row);
      if (row.failed) {
        failed = true;
        console.error(
          `[d1-axe] FAIL ${entry.route} ${entry.locale} ${entry.width}: ${row.seriousOrCritical.length} serious/critical`
        );
      }
    } catch (e) {
      failed = true;
      results.push({
        ...entry,
        url: redact(entry.url),
        error: redact(e instanceof Error ? e.message : String(e)),
        failed: true,
      });
      console.error(`[d1-axe] error ${redact(entry.url)}:`, redact(e.message));
    }
  }

  await context.close();
  await browser.close();

  const out = {
    at: new Date().toISOString(),
    base: BASE,
    gate: "critical|serious → exit 1",
    widths: WIDTHS,
    locales: LOCALES,
    routeCount: routes.length,
    pageCount: matrix.length,
    failed,
    results,
  };

  fs.writeFileSync(path.join(OUT_DIR, "AXE-RESULTS.json"), JSON.stringify(out, null, 2));
  const badCount = results.filter((r) => r.failed).length;
  console.log(`[d1-axe] ${results.length} scans → AXE-RESULTS.json (${badCount} failed)`);
  process.exit(failed ? 1 : 0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
