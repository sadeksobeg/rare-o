/** The studio reads an oud's outline back from a picture of it (no model needed: a drawn silhouette). */
import sharp from "sharp";
import { readFace } from "../lib/catalog/cutout";
import { facePath, halfWidth, oudParams } from "../lib/catalog/oud-geometry";

let n = 0;
let bad = 0;
const ok = (v: boolean, name: string) => {
  n++;
  if (!v) {
    bad++;
    console.log("FAIL", name);
  }
};

async function run(tiltDeg: number, headUp: boolean) {
  const p = oudParams({ measures: { faceWidthMm: 365, faceLengthMm: 490, neckLengthMm: 200, stringLengthMm: 600 } });
  // 2 px per mm; neck 56→37 mm, pegbox wider above it
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1400" height="1900" viewBox="-350 -300 700 950">
    <rect x="-350" y="-300" width="700" height="950" fill="#7a8a6a"/>
    <g transform="rotate(${tiltDeg}) ${headUp ? "" : "translate(0 350) scale(1 -1)"}">
      <path d="${facePath(p)}" fill="#c99a5c"/>
      <path d="M-28 2L-18.5 -200H18.5L28 2Z" fill="#2a1511"/>
      <path d="M-60 -200H60L48 -280H-48Z" fill="#3a2414"/>
    </g></svg>`;
  const rgb = await sharp(Buffer.from(svg)).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const alpha = Buffer.alloc(rgb.info.width * rgb.info.height);
  for (let i = 0; i < alpha.length; i++) {
    const r = rgb.data[i * 3]!;
    const g = rgb.data[i * 3 + 1]!;
    alpha[i] = Math.abs(r - 0x7a) + Math.abs(g - 0x8a) < 20 ? 0 : 255;
  }
  const read = await readFace({ rgb: rgb.data, alpha, width: rgb.info.width, height: rgb.info.height });
  let worst = 0;
  for (let i = 2; i <= 46; i++) {
    const want = halfWidth(p, (p.L * i) / 48) / (p.W / 2);
    worst = Math.max(worst, Math.abs(read.profile[i]! - want));
  }
  const tag = `tilt ${tiltDeg}° head ${headUp ? "up" : "down"}`;
  ok(read.profile.length === 49, `${tag}: 49 steps`);
  ok(worst < 0.06, `${tag}: outline within 6% (worst ${worst.toFixed(3)})`);
  ok(read.neckRatio != null && Math.abs(read.neckRatio - 200 / 490) < 0.08, `${tag}: neck found (${read.neckRatio?.toFixed(3)})`);
  ok(read.board != null, `${tag}: fingerboard cut`);
  const meta = await sharp(read.face).metadata();
  ok(Math.abs(meta.height! / meta.width! - 490 / 365) < 0.08, `${tag}: face picture proportions`);
}

void (async () => {
  await run(0, true);
  await run(7, true);
  await run(-5, false);
  console.log(`studio-face: ${n - bad}/${n}`);
  process.exit(bad ? 1 : 0);
})();
