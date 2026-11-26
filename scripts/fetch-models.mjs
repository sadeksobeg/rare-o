/**
 * Fetches the piece studio's cut-out model (ormbg, Apache-2.0) into .models/,
 * pinned to a revision and checked against its SHA-256. Run once locally and
 * at image build: `node scripts/fetch-models.mjs [--compact]`.
 */
import { createHash } from "node:crypto";
import { createReadStream, existsSync, mkdirSync, renameSync, statSync } from "node:fs";
import { writeFile } from "node:fs/promises";
import path from "node:path";

const REV = "034e2d884afbab897e10e78fc5bb566b29533fd6";
const FILES = {
  full: { name: "ormbg.onnx", src: "onnx/model.onnx", sha256: "2830b6f461809cdc7e2f15d19fc1a898b14ad53504640d4147b525d53ebb09c9", size: 176116019 },
  compact: { name: "ormbg-q.onnx", src: "onnx/model_quantized.onnx", sha256: "ffbcae62a7b675d616e64cb392ee028786c4cf74f83596590fba13733ef00171", size: 44315205 },
};
const pick = process.argv.includes("--compact") ? FILES.compact : FILES.full;
const dir = path.join(process.cwd(), ".models");
const out = path.join(dir, pick.name);

const sha = (file) =>
  new Promise((ok, no) => {
    const h = createHash("sha256");
    createReadStream(file).on("data", (d) => h.update(d)).on("end", () => ok(h.digest("hex"))).on("error", no);
  });

if (existsSync(out) && statSync(out).size === pick.size && (await sha(out)) === pick.sha256) {
  console.log(`[models] ${pick.name} present`);
  process.exit(0);
}
mkdirSync(dir, { recursive: true });
const url = `https://huggingface.co/onnx-community/ormbg-ONNX/resolve/${REV}/${pick.src}`;
for (let attempt = 1; ; attempt++) {
  try {
    const res = await fetch(url, { redirect: "follow" });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const tmp = `${out}.part`;
    await writeFile(tmp, Buffer.from(await res.arrayBuffer()));
    const got = await sha(tmp);
    if (got !== pick.sha256) throw new Error(`checksum ${got}`);
    renameSync(tmp, out);
    console.log(`[models] ${pick.name} fetched and verified`);
    break;
  } catch (e) {
    if (attempt >= 4) {
      console.error(`[models] could not fetch ${pick.name}: ${e.message}`);
      process.exit(1);
    }
  }
}
