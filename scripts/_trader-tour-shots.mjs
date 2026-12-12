/**
 * Evidence shots for the trader guided tours (local only).
 *
 *   TOUR_TRADER_EMAIL=… TOUR_TRADER_PASSWORD=… node scripts/_trader-tour-shots.mjs
 *
 * Resets `onboardingTours` for that one local trader before each scenario so every page
 * shows its first-visit tour, then walks a few steps and saves PNGs to
 * docs/trader-tour/shots/. Refuses to run unless DATABASE_URL points at localhost.
 */
import { chromium } from "@playwright/test";
import pg from "pg";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
for (const line of fs.readFileSync(path.join(ROOT, ".env"), "utf8").split(/\r?\n/)) {
  const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
  if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
}

const BASE = process.env.PLAYWRIGHT_BASE_URL || "http://localhost:3000";
const EMAIL = process.env.TOUR_TRADER_EMAIL;
const PASSWORD = process.env.TOUR_TRADER_PASSWORD;
const DB = process.env.DATABASE_URL || "";
const OUT = path.join(ROOT, "docs", "trader-tour", "shots");

if (!EMAIL || !PASSWORD) throw new Error("Set TOUR_TRADER_EMAIL and TOUR_TRADER_PASSWORD");
if (!/@(localhost|127\.0\.0\.1)(:\d+)?\//.test(DB)) throw new Error("Local database only");
if (!/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(BASE)) throw new Error("Local server only");

async function resetTours() {
  const c = new pg.Client({ connectionString: DB.replace(/\?schema=\w+$/, "") });
  await c.connect();
  await c.query(`UPDATE "TraderAccount" SET "onboardingTours" = '{}'::jsonb WHERE email = $1`, [EMAIL]);
  await c.end();
}

/** [page path, steps to capture (1-based)] per scenario. */
const SCENARIOS = [
  { name: "desktop-ar", width: 1440, height: 900, locale: "ar", theme: "light",
    pages: [["/trader", [1, 2, 3, 5, 7, 8]], ["/trader/deals", [2]], ["/trader/deals/new", [2, 3]], ["/trader/wholesale", [2, 4]], ["/trader/offers", [3]], ["/trader/brokerage", [2]], ["/trader/profile", [3]], ["/trader/messages", [3]]] },
  { name: "mobile-ar", width: 390, height: 844, locale: "ar", theme: "light", mobile: true,
    pages: [["/trader", [1, 2, 3, 7]], ["/trader/deals", [1, 2]], ["/trader/wholesale", [2, 4]], ["/trader/offers", [1]], ["/trader/profile", [2]]] },
  { name: "desktop-en", width: 1440, height: 900, locale: "en", theme: "light",
    pages: [["/trader", [2, 3, 5]], ["/trader/deals", [2]], ["/trader/wholesale", [4]]] },
  { name: "mobile-en", width: 390, height: 844, locale: "en", theme: "light", mobile: true,
    pages: [["/trader", [2, 3]], ["/trader/wholesale", [2]]] },
  { name: "desktop-ar-dark", width: 1440, height: 900, locale: "ar", theme: "dark",
    pages: [["/trader", [3]], ["/trader/deals", [2]]] },
  { name: "mobile-ar-dark", width: 390, height: 844, locale: "ar", theme: "dark", mobile: true,
    pages: [["/trader", [2]], ["/trader/deals", [1]]] },
];

/** TOUR_EXTRA_PAGES='[["/trader/deals/<id>",[1,2,3]]]' adds detail pages to the chosen scenario. */
const extra = process.env.TOUR_EXTRA_PAGES ? JSON.parse(process.env.TOUR_EXTRA_PAGES) : [];
if (extra.length) {
  const target = SCENARIOS.find((s) => s.name === (process.env.TOUR_SCENARIO || "desktop-ar"));
  if (target) target.pages = extra;
}

fs.mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch();
const only = process.env.TOUR_SCENARIO;

for (const sc of SCENARIOS) {
  if (only && sc.name !== only) continue;
  await resetTours();
  const ctx = await browser.newContext({
    viewport: { width: sc.width, height: sc.height },
    deviceScaleFactor: sc.mobile ? 2 : 1,
    isMobile: Boolean(sc.mobile),
    hasTouch: Boolean(sc.mobile),
    locale: sc.locale === "ar" ? "ar" : "en-US",
  });
  await ctx.addCookies([{ name: "ro_locale", value: sc.locale, url: BASE }]);
  await ctx.addInitScript((theme) => {
    try { window.localStorage.setItem("ro-portal-theme-v5", theme); } catch {}
  }, sc.theme);
  const page = await ctx.newPage();
  await page.goto(`${BASE}/trader/login`, { waitUntil: "networkidle" });
  await page.fill('input[type="email"]', EMAIL);
  await page.fill('input[type="password"]', PASSWORD);
  await Promise.all([page.waitForURL(/\/trader(\/|$)(?!login)/, { timeout: 60000 }), page.click('form:has(input[type="password"]) button[type="submit"]')]);

  for (const [route, steps] of sc.pages) {
    await page.goto(`${BASE}${route}`, { waitUntil: "networkidle" });
    try {
      await page.waitForSelector('.ro-tour-card[data-shown="true"]', { timeout: 15000 });
    } catch {
      console.log(`[${sc.name}] ${route}: no tour shown`);
      continue;
    }
    const total = Number(((await page.textContent(".ro-tour-count")) || "").match(/(\d+)\D*$/)?.[1] || 0);
    let at = 1;
    for (const want of steps) {
      if (want > total) continue;
      while (at < want) {
        await page.click(".ro-tour-nav .rad-pri");
        at++;
      }
      await page.waitForTimeout(700);
      const file = `${sc.name}${route.replace(/\//g, "_")}-step${want}.png`;
      await page.screenshot({ path: path.join(OUT, file) });
      console.log(`[${sc.name}] ${route} step ${want}/${total} → ${file}`);
    }
  }
  await ctx.close();
}
await browser.close();
