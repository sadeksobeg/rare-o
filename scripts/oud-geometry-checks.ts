/** The drawn oud keeps the measures that were entered. */
import { FACE_JOINT_HALF, bowlDepth, bridgeY, soundHoles, halfWidth, oudParams, tailDepth, woodFromText } from "../lib/catalog/oud-geometry";

let n = 0;
let bad = 0;
const ok = (v: boolean, name: string) => {
  n++;
  if (!v) {
    bad++;
    console.log("FAIL", name);
  }
};
const near = (a: number, b: number) => Math.abs(a - b) < 0.5;

for (const [W, D, L, N, S] of [
  [360, 185, 480, 195, 585],
  [400, 220, 500, 210, 630],
  [300, 150, 430, 170, 530],
] as const) {
  const p = oudParams({
    measures: { faceWidthMm: W, faceDepthMm: D, faceLengthMm: L, neckLengthMm: N, stringLengthMm: S },
  });
  const widest = p.L - tailDepth(p);
  ok(p.given.length === 5, "all given");
  ok(near(halfWidth(p, widest) * 2, W), "width");
  ok(near(bowlDepth(p, widest), D), "depth");
  ok(near(halfWidth(p, 0), FACE_JOINT_HALF) && near(halfWidth(p, L), 0), "closes at joint and tail");
  ok(near(bridgeY(p) + p.N, p.N * 3), "bridge three neck lengths from the nut");
  let max = 0;
  for (let y = 0; y <= L; y++) max = Math.max(max, halfWidth(p, y));
  ok(max * 2 <= W + 0.5, "never wider than entered");
}
// the roses go exactly where the admin puts them, when they fit
{
  const p = oudParams({
    measures: { faceWidthMm: 365, faceLengthMm: 490, neckLengthMm: 200, stringLengthMm: 600 },
    roses: { mainYMm: 165, mainDMm: 90, smallYMm: 265, smallXMm: 92, smallDMm: 44 },
  });
  const h = soundHoles(p);
  ok(near(h.main.y, 165) && near(h.main.r * 2, 90), "large rose as entered");
  ok(near(h.small.y, 265) && near(h.small.x, 92) && near(h.small.r * 2, 44), "small roses as entered");
  ok(near(bridgeY(p), 400), "bridge twice the neck below the joint");
  // one entered off the face is brought back onto it, whole
  const q = oudParams({ measures: { faceWidthMm: 365, faceLengthMm: 490 }, roses: { smallXMm: 400, smallYMm: 470 } });
  const s = soundHoles(q);
  ok(s.small.x + s.small.ring <= halfWidth(q, s.small.y) - 9, "a rose never leaves the face");
  ok(Math.hypot(s.small.x, s.small.y - s.main.y) >= s.small.ring + s.main.ring, "roses never overlap");
  // nothing entered: the usual places
  const u = soundHoles(oudParams({ measures: { faceWidthMm: 365, faceLengthMm: 490 } }));
  ok(near(u.main.y, 490 * 0.34) && near(u.main.r, 365 * 0.12), "usual large rose");
  // oval: major across the face (width), minor along it
  const ov = soundHoles(
    oudParams({
      measures: { faceWidthMm: 365, faceLengthMm: 490 },
      roses: { shape: "oval", mainYMm: 165, mainDMm: 90, mainHMm: 64, smallYMm: 265, smallXMm: 92, smallDMm: 44, smallHMm: 32 },
    })
  );
  ok(ov.main.oval && near(ov.main.rx * 2, 90) && near(ov.main.ry * 2, 64), "oval large rose as entered");
  ok(ov.small.oval && near(ov.small.rx * 2, 44) && near(ov.small.ry * 2, 32), "oval small roses as entered");
}
ok(oudParams(null).given.length === 0, "no measures: common size");
ok(oudParams({ measures: { faceWidthMm: 36 } }).W === 360, "centimetres read as such");
ok(!oudParams({ measures: { faceWidthMm: 9000 } }).given.includes("W"), "impossible measure not drawn");
ok(woodFromText("خشب الورد", "maple") === "rosewood" && woodFromText("", "maple") === "maple", "woods");
{
  const painted = oudParams({
    wood: { back: { ar: "جوز", en: "Walnut" }, face: { ar: "شوح", en: "Spruce" } },
    modelWood: { back: "rosewood", face: "cedar", shade: "dark" },
  });
  ok(painted.wood.back === "rosewood" && painted.wood.face === "cedar", "modelWood overrides text");
  ok(painted.shadeId === "dark" && painted.shade > 1.1, "shade depth darkens");
  const plain = oudParams({ wood: { back: { ar: "جوز", en: "Walnut" } } });
  ok(plain.wood.back === "walnut" && plain.shadeId === "natural" && plain.shade === 1, "no modelWood keeps text + natural");
}
console.log(`oud-geometry: ${n - bad}/${n}`);
process.exit(bad ? 1 : 0);
