const fs = require("node:fs");
const http = require("node:http");

const env = fs.readFileSync(".env", "utf8");
const m = env.match(/^ADMIN_LOGIN_KEY="?([^"\r\n]+)/m);
if (!m) {
  console.log("NO_KEY");
  process.exit(1);
}
const key = m[1].trim();

function get(path) {
  return new Promise((resolve) => {
    const req = http.get(
      { host: "127.0.0.1", port: 3001, path, timeout: 20000 },
      (r) => {
        let b = "";
        r.on("data", (c) => {
          b += c;
        });
        r.on("end", () =>
          resolve({
            status: r.statusCode,
            loc: r.headers.location || "",
            body: b,
          })
        );
      }
    );
    req.on("error", (e) => resolve({ status: 0, loc: "", body: e.message }));
  });
}

(async () => {
  const paths = [
    ["/admin/login", "/admin/login"],
    ["/admin", "/admin"],
    ["/e/wrong", "/e/wrong"],
    ["/e/unavailable", "/e/unavailable"],
    ["/trader/login", "/trader/login"],
    [`/e/${key}`, "/e/<key>"],
  ];
  const out = [];
  for (const [path, label] of paths) {
    const r = await get(path);
    out.push({
      path: label,
      status: r.status,
      locHasSecret: /\/e\//.test(r.loc),
      loc: r.loc.slice(0, 60),
      hasAdminTitle: r.body.includes("دخول الإدارة"),
      hasTraderLoginHref: r.body.includes('href="/trader/login"'),
      hasAdminLoginPath: r.body.includes("/admin/login"),
      hasSecretInBody: label !== "/e/<key>" && r.body.includes(key),
      hasTablist: r.body.includes("tablist"),
      len: r.body.length,
    });
  }
  console.log(JSON.stringify(out, null, 2));
})();
