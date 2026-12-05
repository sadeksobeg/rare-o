/**
 * Post-deploy returns smoke (HTTP only — no DB writes, no form submissions).
 *
 * Usage:
 *   npm run smoke:returns -- https://rareoud.com
 *   npm run smoke:returns -- https://rareoud.com --slugs=cheap-slug,premium-slug
 *
 * Checks: /returns, /request, /cart, two PDPs (<$100 and ≥$100 when discoverable),
 * timing budgets, and opaque verify copy presence in the client bundle when the
 * panel is live. Wrong-order rejection without side effects: see smoke:returns-verify.
 */
import { parseArgs } from "node:util";

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    timeout: { type: "string", default: "20000" },
    slugs: { type: "string", default: "" },
    "max-ms": { type: "string", default: "8000" },
  },
});

const baseRaw = positionals[0] || process.env.SMOKE_BASE_URL;
if (!baseRaw) {
  console.error("Usage: npm run smoke:returns -- https://DOMAIN");
  process.exit(2);
}

const base = baseRaw.replace(/\/$/, "");
const timeout = Number(values.timeout) || 20_000;
const maxMs = Number(values["max-ms"]) || 8_000;
const forcedSlugs = String(values.slugs || "")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);

let failed = 0;
let warned = 0;

async function check(name, fn) {
  try {
    await fn();
    console.log(`PASS: ${name}`);
  } catch (e) {
    failed += 1;
    console.error(`FAIL: ${name} — ${e.message}`);
  }
}

function warn(name, msg) {
  warned += 1;
  console.warn(`WARN: ${name} — ${msg}`);
}

async function fetchText(url, init = {}) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeout);
  const started = Date.now();
  try {
    const res = await fetch(url, {
      ...init,
      redirect: init.redirect ?? "follow",
      signal: ctrl.signal,
      headers: {
        "user-agent": "rare-oud-returns-smoke/1.0",
        "accept-language": "ar,en;q=0.8",
        ...(init.headers || {}),
      },
    });
    const text = await res.text().catch(() => "");
    return { res, text, ms: Date.now() - started };
  } finally {
    clearTimeout(t);
  }
}

function extractProducts(html) {
  /** @type {{ slug: string, price: number }[]} */
  const out = [];
  const seen = new Set();
  const push = (slug, price) => {
    if (!slug || seen.has(slug)) return;
    seen.add(slug);
    out.push({ slug, price });
  };
  // JSON-LD Offer blocks (price may be number or string)
  for (const m of html.matchAll(
    /\/product\/([^"/?#]+)["'][\s\S]{0,900}?"price"\s*:\s*"?([0-9]+(?:\.[0-9]+)?)"?/gi
  )) {
    push(decodeURIComponent(m[1]), Number(m[2]));
  }
  for (const m of html.matchAll(
    /"price"\s*:\s*"?([0-9]+(?:\.[0-9]+)?)"?[\s\S]{0,900}?\/product\/([^"/?#]+)/gi
  )) {
    push(decodeURIComponent(m[2]), Number(m[1]));
  }
  // Catalog cards: href="/product/slug"
  for (const m of html.matchAll(/href="(?:\/(?:ar|en))?\/product\/([^"?#]+)"/gi)) {
    push(decodeURIComponent(m[1]), NaN);
  }
  return out;
}

async function enrichPrices(products) {
  const need = products.filter((p) => !Number.isFinite(p.price)).slice(0, 8);
  for (const p of need) {
    const { res, text } = await fetchText(`${base}/product/${encodeURIComponent(p.slug)}`);
    if (res.status !== 200) continue;
    const m = text.match(/"price"\s*:\s*"?([0-9]+(?:\.[0-9]+)?)"?/i);
    if (m) p.price = Number(m[1]);
  }
  return products;
}

function pickByPrice(products) {
  const priced = products.filter((p) => Number.isFinite(p.price));
  const under = priced.find((p) => p.price < 100);
  const over = priced.find((p) => p.price >= 100);
  return { under, over, priced };
}

await check("health", async () => {
  const { res, text } = await fetchText(`${base}/api/health`);
  if (!res.ok) throw new Error(`status ${res.status}`);
  const body = JSON.parse(text);
  if (!body.ok) throw new Error("health not ok");
});

/** @type {{ slug: string, price: number }[]} */
let catalogProducts = [];

await check("catalog 200", async () => {
  const { res, text, ms } = await fetchText(`${base}/catalog`);
  if (res.status !== 200) throw new Error(`status ${res.status}`);
  if (ms > maxMs) warn("catalog timing", `${ms}ms > ${maxMs}ms`);
  catalogProducts = await enrichPrices(extractProducts(text));
  console.log(
    `  info: discovered ${catalogProducts.length} product(s); priced=${catalogProducts.filter((p) => Number.isFinite(p.price)).length}`
  );
});

await check("request (checkout handoff) 200", async () => {
  const { res, ms } = await fetchText(`${base}/request`);
  if (res.status !== 200) throw new Error(`status ${res.status}`);
  if (ms > maxMs) warn("request timing", `${ms}ms > ${maxMs}ms`);
});

await check("cart 200", async () => {
  const { res, ms } = await fetchText(`${base}/cart`);
  if (res.status !== 200) throw new Error(`status ${res.status}`);
  if (ms > maxMs) warn("cart timing", `${ms}ms > ${maxMs}ms`);
});

let returnsEnabled = false;
let returnsDeployed = false;
await check("/returns reachable", async () => {
  const { res, text, ms } = await fetchText(`${base}/returns`);
  if (res.status === 404) {
    warn(
      "/returns",
      "404 — route not on this deploy yet (expected until returns release)"
    );
    return;
  }
  if (res.status !== 200) throw new Error(`status ${res.status}`);
  returnsDeployed = true;
  if (ms > maxMs) warn("returns timing", `${ms}ms > ${maxMs}ms`);
  const off =
    text.includes("غير مفعّلة حالياً") ||
    text.includes("not active yet") ||
    text.includes("السياسة غير مفعّلة") ||
    text.includes("currently off");
  returnsEnabled = !off;
  if (returnsEnabled) {
    if (
      !text.includes("حقوق المستهلك") &&
      !text.includes("legal consumer rights") &&
      !text.includes("consumer rights")
    ) {
      throw new Error("missing legal-rights note on /returns while enabled");
    }
  } else {
    // Disabled shell must stay neutral — no tier table / full policy body.
    if (
      text.includes("طبقات تغيير الرأي") ||
      text.includes("Change-of-mind windows")
    ) {
      throw new Error("disabled /returns leaked tier table");
    }
  }
  console.log(
    `  info: policy ${returnsEnabled ? "ENABLED" : "disabled (neutral shell — expected pre-go-live)"}`
  );
});

const { under, over } = pickByPrice(catalogProducts);
const underSlug =
  forcedSlugs[0] || under?.slug || catalogProducts[0]?.slug || null;
const overSlug =
  forcedSlugs[1] || over?.slug || catalogProducts[1]?.slug || underSlug;

async function assertPdp(label, slug, expect) {
  if (!slug) {
    warn(label, "no slug available — pass --slugs=under,over");
    return;
  }
  const { res, text, ms } = await fetchText(
    `${base}/product/${encodeURIComponent(slug)}`
  );
  if (res.status !== 200) throw new Error(`status ${res.status}`);
  if (ms > maxMs) warn(`${label} timing`, `${ms}ms > ${maxMs}ms`);
  const hasPanel =
    text.includes("ro-pc-returns") ||
    text.includes("piece-returns") ||
    text.includes("سياسة الإرجاع") ||
    text.includes("Return policy");
  if (!returnsDeployed || !returnsEnabled) {
    if (hasPanel && returnsDeployed) {
      warn(label, "returns panel markers present while policy appears off");
    }
    return;
  }
  if (!hasPanel) throw new Error("returns panel missing while policy enabled");
  if (expect === "under100") {
    const ok =
      text.includes("لا نافذة لتغيير الرأي") ||
      text.includes("No change-of-mind") ||
      text.includes("noChangeOfMind");
    if (!ok) throw new Error("expected no change-of-mind messaging for <$100");
  }
  if (expect === "over100") {
    const ok =
      text.includes("يوم لتغيير الرأي") ||
      text.includes("change-of-mind window") ||
      /[0-9]+\s*يوم/.test(text);
    if (!ok) throw new Error("expected change-of-mind window messaging for ≥$100");
  }
  if (
    !text.includes("حقوق المستهلك") &&
    !text.includes("legal consumer rights") &&
    !text.includes("consumer rights")
  ) {
    warn(label, "legal-rights note not found in PDP HTML (may be client-only)");
  }
}

await check("PDP under $100", async () => {
  await assertPdp("PDP under $100", underSlug, "under100");
  const meta = catalogProducts.find((p) => p.slug === underSlug);
  if (meta && Number.isFinite(meta.price)) {
    console.log(`  info: ${underSlug} @ $${meta.price}`);
  } else if (underSlug) {
    console.log(`  info: ${underSlug}`);
  }
});

await check("PDP ≥ $100", async () => {
  await assertPdp("PDP ≥ $100", overSlug, "over100");
  const meta = catalogProducts.find((p) => p.slug === overSlug);
  if (meta && Number.isFinite(meta.price)) {
    console.log(`  info: ${overSlug} @ $${meta.price}`);
  } else if (overSlug) {
    console.log(`  info: ${overSlug}`);
  }
});

await check("opaque verify copy in storefront", async () => {
  if (!returnsDeployed || !returnsEnabled) {
    console.log("  skip: returns not enabled on this deploy yet");
    return;
  }
  const { text: pdp } = await fetchText(
    `${base}/product/${encodeURIComponent(overSlug || underSlug || "x")}`
  );
  if (
    !pdp.includes("تعذّر التحقق من الطلب") &&
    !pdp.includes("Could not verify the order")
  ) {
    warn(
      "opaque verify",
      "verify error string not in HTML (expected in client chunk; run smoke:returns-verify for live reject)"
    );
  }
});

console.log("");
console.log(
  "Next (no HTTP side effects): npm run smoke:returns-verify  # on VPS / with DATABASE_URL"
);
console.log(`Done. failed=${failed} warnings=${warned}`);
process.exit(failed ? 1 : 0);
