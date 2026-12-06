/**
 * Trims app/storefront.css to what the public pages can use.
 *
 * globals.css serves the admin and trader portals too; the storefront entry
 * imports it whole, and this plugin drops every rule whose classes appear
 * nowhere in the storefront's own source (its import graph, starting from
 * app/(storefront) and the root layout). Matching is deliberately generous:
 * a class is kept if its name occurs anywhere in that source as text, or if it
 * starts with a prefix used in a template literal. Order is untouched, so the
 * cascade is the same as with globals.css.
 *
 * Any other stylesheet passes through unchanged.
 */
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.resolve(__dirname, "..");
const ENTRY = path.join("app", "storefront.css");
const EXT = [".tsx", ".ts", ".jsx", ".js", ".mjs"];
/** Set from outside the source (libraries, the browser runtime). */
const KEEP = /^(lenis|dark|sr-only|__variable_|__className_)/;

function walk(dir, out) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, out);
    else if (EXT.includes(path.extname(e.name))) out.push(p);
  }
  return out;
}

function resolveImport(from, spec) {
  let base;
  if (spec.startsWith("@/")) base = path.join(ROOT, spec.slice(2));
  else if (spec.startsWith(".")) base = path.resolve(path.dirname(from), spec);
  else return null;
  const tries = [base, ...EXT.map((x) => base + x), ...EXT.map((x) => path.join(base, "index" + x))];
  for (const t of tries) {
    if (fs.existsSync(t) && fs.statSync(t).isFile() && EXT.includes(path.extname(t))) return t;
  }
  return null;
}

function reachable() {
  const queue = [
    ...walk(path.join(ROOT, "app", "(storefront)"), []),
    path.join(ROOT, "app", "layout.tsx"),
    path.join(ROOT, "app", "not-found.tsx"),
  ];
  const seen = new Set(queue);
  const text = [];
  while (queue.length) {
    const f = queue.pop();
    const src = fs.readFileSync(f, "utf8");
    // Translations are prose, not markup: their words must not keep classes alive.
    if (!f.endsWith(path.join("i18n", "dictionaries.ts"))) text.push(src);
    for (const m of src.matchAll(/(?:from\s*|import\s*\(\s*|import\s+|require\(\s*)["']([^"']+)["']/g)) {
      const r = resolveImport(f, m[1]);
      if (r && !seen.has(r)) {
        seen.add(r);
        queue.push(r);
      }
    }
  }
  return { files: seen, text: text.join("\n") };
}

const unescape = (s) => s.replace(/\\([0-9a-f]{1,6}) ?/gi, (_, h) => String.fromCodePoint(parseInt(h, 16))).replace(/\\(.)/g, "$1");

/** Removes :not(...) and, conservatively, the contents of other functional pseudos. */
function stripFunctional(sel) {
  let out = "";
  let depth = 0;
  for (let i = 0; i < sel.length; i++) {
    const c = sel[i];
    if (c === "\\") {
      if (!depth) out += c + (sel[i + 1] ?? "");
      i++;
    } else if (c === "(") depth++;
    else if (c === ")") depth = Math.max(0, depth - 1);
    else if (!depth) out += c;
  }
  return out;
}

function makeTester(text) {
  const prefixes = new Set();
  for (const m of text.matchAll(/([A-Za-z][\w-]{3,})\$\{/g)) prefixes.add(m[1]);
  const cache = new Map();
  const known = (name) => {
    if (cache.has(name)) return cache.get(name);
    let ok = KEEP.test(name) || text.includes(name);
    if (!ok) for (const p of prefixes) if (name.startsWith(p)) { ok = true; break; }
    cache.set(name, ok);
    return ok;
  };
  return (selector) => {
    const plain = stripFunctional(selector);
    for (const m of plain.matchAll(/\.((?:\\[0-9a-f]{1,6} ?|\\.|[\w-]|[^\x00-\x7f])+)/gi)) {
      if (!known(unescape(m[1]))) return false;
    }
    for (const m of plain.matchAll(/\[(data-(?:portal|admin|trader|theme)[\w-]*)/g)) {
      if (!known(m[1])) return false;
    }
    return true;
  };
}

const plugin = () => ({
  postcssPlugin: "ro-storefront-trim",
  OnceExit(root, { result }) {
    const file = (result.opts.from || "").split("?")[0];
    if (!path.resolve(file).endsWith(ENTRY)) return;
    if (process.env.NODE_ENV !== "production") return; // dev: whole sheet, instant edits
    const { files, text } = reachable();
    const keep = makeTester(text);
    let dropped = 0;
    root.walkRules((rule) => {
      const parent = rule.parent;
      if (parent && parent.type === "atrule" && /keyframes$/i.test(parent.name)) return;
      const selectors = rule.selectors.filter(keep);
      if (selectors.length === 0) {
        dropped++;
        rule.remove();
      } else if (selectors.length !== rule.selectors.length) {
        rule.selectors = selectors;
      }
    });
    const prune = (node) => {
      node.each((n) => {
        if (n.type === "atrule" && n.nodes && !/^(font-face|property|layer)$/i.test(n.name)) {
          prune(n);
          if (n.nodes.length === 0) n.remove();
        } else if (n.type === "atrule" && n.name === "layer" && n.nodes) {
          prune(n);
        }
      });
    };
    prune(root);
    // keyframes nobody names any more
    let css = "";
    root.walkDecls(/animation|^--/, (d) => {
      css += " " + d.value;
    });
    root.walkAtRules(/keyframes$/i, (k) => {
      if (!css.includes(k.params.trim()) && !text.includes(k.params.trim())) k.remove();
    });
    for (const f of files) result.messages.push({ type: "dependency", plugin: "ro-storefront-trim", file: f, parent: file });
    if (process.env.RO_TRIM_LOG) console.log(`[storefront css] ${files.size} files, dropped ${dropped} rules`);
  },
});
plugin.postcss = true;
module.exports = plugin;
