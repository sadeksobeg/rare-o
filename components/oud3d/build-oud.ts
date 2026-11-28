/** Builds the oud in three.js from its measures. 1 unit = 100 mm. */
import type * as THREE_NS from "three";
import { buildHoles } from "@/components/storefront/story/rose-geometry";
import {
  bowlDepth,
  soundHoles,
  bridgeOutline,
  bridgeY,
  OUD_LAYOUT,
  tailDepth,
  halfWidth,
  NECK_HALF,
  type OudParams,
  type OudWood,
} from "@/lib/catalog/oud-geometry";

type T = typeof THREE_NS;
export type OudPart = "face" | "back" | "neck" | "fingerboard" | "pegs" | "bridge" | "strings" | "braces";

/** How far each part has come away, 0 … 1 (the teardown moves them one by one). */
export type OudApart = { face: number; ribs: number; neck: number; board: number; head: number; bridge: number; side?: number };
export const U = 0.01;
export const RIBS = OUD_LAYOUT.ribs;

const TEX: Record<OudWood, { file: string; tint: number; hex: string }> = {
  rosewood: { file: "rosewood", tint: 0xbd765a, hex: "#7a3f2a" },
  walnut: { file: "walnut", tint: 0x9a7350, hex: "#6f4e34" },
  mahogany: { file: "mahogany", tint: 0xb8724c, hex: "#8a4c30" },
  ebony: { file: "ebony", tint: 0x4b403c, hex: "#1d1714" },
  maple: { file: "maple", tint: 0xe6c79a, hex: "#dcbb8a" },
  spruce: { file: "maple", tint: 0xf0cf98, hex: "#e2bf88" },
  cedar: { file: "maple", tint: 0xc98f5c, hex: "#b9804f" },
};

export type OudModel = {
  group: THREE_NS.Group;
  parts: Map<OudPart, THREE_NS.Object3D[]>;
  /** 0 assembled … 1 taken apart */
  explode: (e: number) => void;
  /** Each part on its own: the face opens like a lid and shows its braces. */
  apart: (k: OudApart) => void;
  /** the face's centre, for setting it beside the body */
  faceSpan: number;
  /** Points to pin a label to, in the model's own space (units). */
  anchors: Record<
    "face" | "braces" | "ribs" | "neck" | "board" | "head" | "bridge" | "block" | "rose" | "widest" | "tail" | "nut" | "depth",
    THREE_NS.Vector3
  >;
  /** Highlights one part (null = none), eased by the caller with k 0…1. */
  focus: (part: OudPart | null, k: number) => void;
  strings: { mesh: THREE_NS.Mesh; course: number; x0: number; x1: number }[];
  bridge: number;
  dispose: () => void;
};

export function buildOud(
  THREE: T,
  p: OudParams,
  /** `textures`: wood photographs shared across rebuilds (the caller disposes them), so a new size never flashes bare wood. */
  opts: { fine: boolean; aniso: number; onTexture: () => void; textures?: Map<string, THREE_NS.Texture> }
): OudModel {
  const group = new THREE.Group();
  const parts = new Map<OudPart, THREE_NS.Object3D[]>();
  const trash: { dispose(): void }[] = [];
  const put = (part: OudPart, o: THREE_NS.Object3D, parent: THREE_NS.Object3D = group) => {
    parent.add(o);
    const list = parts.get(part) ?? [];
    list.push(o);
    parts.set(part, list);
    return o;
  };
  const keep = <X extends { dispose(): void }>(x: X): X => {
    trash.push(x);
    return x;
  };

  const loader = new THREE.TextureLoader();
  const shared = opts.textures;
  const cache = shared ?? new Map<string, THREE_NS.Texture>();
  const wood = (w: OudWood) => {
    const file = TEX[w].file;
    let t = cache.get(file);
    if (!t) {
      t = loader.load(`/story/wood/${file}-1k.webp`, opts.onTexture);
      if (!shared) keep(t);
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = opts.aniso;
      cache.set(file, t);
    }
    return t;
  };
  const mat = (w: OudWood, gloss = p.gloss, shade = 1) => {
    const color = new THREE.Color(TEX[w].tint).multiplyScalar(shade);
    const base = { map: wood(w), color, side: THREE.DoubleSide as THREE_NS.Side, roughness: 0.72 - gloss * 0.34 };
    return keep(
      opts.fine && gloss > 0.4
        ? new THREE.MeshPhysicalMaterial({ ...base, clearcoat: gloss, clearcoatRoughness: 0.14 })
        : new THREE.MeshStandardMaterial({ ...base, roughness: 0.66 - gloss * 0.38 })
    );
  };

  // ---------- bowl
  const bowl = new THREE.Group();
  group.add(bowl);
  const segY = 64;
  const ribGeo = (a0: number, a1: number, k: number, u0: number) => {
    const pos: number[] = [];
    const uv: number[] = [];
    const idx: number[] = [];
    const segA = 5;
    for (let i = 0; i <= segY; i++) {
      const s = i / segY;
      const y = p.L * (1 - Math.pow(1 - s, 1.5));
      const w = halfWidth(p, y) * k;
      const d = bowlDepth(p, y) * k;
      for (let j = 0; j <= segA; j++) {
        const a = a0 + ((a1 - a0) * j) / segA;
        pos.push(Math.cos(a) * w * U, -y * U, -Math.sin(a) * d * U);
        uv.push((y / p.L) * 1.2 + u0, u0 * 1.7 + (j / segA) * 0.11);
      }
    }
    for (let i = 0; i < segY; i++) {
      for (let j = 0; j < segA; j++) {
        const q = i * (segA + 1) + j;
        idx.push(q, q + 1, q + segA + 1, q + 1, q + segA + 2, q + segA + 1);
      }
    }
    const g = keep(new THREE.BufferGeometry());
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  };
  // one shell under the ribs: pale lines between them outside, the dark of the
  // hollow inside (what the roses open onto)
  const seamMat = keep(new THREE.MeshStandardMaterial({ color: 0xc9a878, roughness: 0.75, side: THREE.DoubleSide }));
  seamMat.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace(
      "#include <map_fragment>",
      "#include <map_fragment>\n  if (gl_FrontFacing) diffuseColor.rgb = vec3(0.045, 0.03, 0.025);"
    );
  };
  const seam = new THREE.Mesh(ribGeo(0.01, Math.PI - 0.01, 0.988, 0), seamMat);
  bowl.add(seam);
  const ribs: { o: THREE_NS.Mesh; mid: number; order: number }[] = [];
  const ribMats = [mat(p.wood.back), mat(p.wood.back, p.gloss, 0.86)];
  for (let i = 0; i < RIBS; i++) {
    const gap = 0.0035;
    const a0 = (Math.PI * i) / RIBS + gap;
    const a1 = (Math.PI * (i + 1)) / RIBS - gap;
    const m = new THREE.Mesh(ribGeo(a0, a1, 1, i * 0.137), ribMats[i % 2]);
    put("back", m, bowl);
    ribs.push({ o: m, mid: (a0 + a1) / 2, order: Math.abs(i - (RIBS - 1) / 2) / ((RIBS - 1) / 2) });
  }

  // inside: the neck block at the joint and the small tail block
  // sized to the bowl where they sit, so no corner ever shows through it
  const blockMat = mat("spruce", 0, 0.62);
  const block = (y0: number, y1: number) => {
    const w = Math.min(halfWidth(p, y0), halfWidth(p, y1));
    const d = Math.min(bowlDepth(p, y0), bowlDepth(p, y1));
    const m = new THREE.Mesh(keep(new THREE.BoxGeometry(w * 1.3 * U, (y1 - y0) * U, d * 0.62 * U)), blockMat);
    m.position.set(0, -((y0 + y1) / 2) * U, -d * 0.33 * U);
    put("braces", m, bowl);
    return m;
  };
  const blocks = [block(4, 44), block(p.L - 30, p.L - 12)];

  // ---------- soundboard
  const shape = new THREE.Shape();
  const N_OUT = 96;
  for (let i = 0; i <= N_OUT; i++) {
    const y = p.L * (1 - Math.pow(1 - i / N_OUT, 1.6));
    const x = halfWidth(p, y) * 1.004;
    if (i === 0) shape.moveTo(x * U, -y * U);
    else shape.lineTo(x * U, -y * U);
  }
  for (let i = N_OUT; i >= 0; i--) {
    const y = p.L * (1 - Math.pow(1 - i / N_OUT, 1.6));
    shape.lineTo(-halfWidth(p, y) * 1.004 * U, -y * U);
  }
  const holes = soundHoles(p);
  const openings = [
    { x: 0, y: holes.main.y, rx: holes.main.rx, ry: holes.main.ry },
    { x: -holes.small.x, y: holes.small.y, rx: holes.small.rx, ry: holes.small.ry },
    { x: holes.small.x, y: holes.small.y, rx: holes.small.rx, ry: holes.small.ry },
  ];
  for (const o of openings) {
    const h = new THREE.Path();
    if (Math.abs(o.rx - o.ry) < 0.05) {
      h.absarc(o.x * U, -o.y * U, o.rx * U, 0, Math.PI * 2, true);
    } else {
      h.absellipse(o.x * U, -o.y * U, o.rx * U, o.ry * U, 0, Math.PI * 2, true);
    }
    shape.holes.push(h);
  }
  const faceGeo = keep(new THREE.ExtrudeGeometry(shape, { depth: 0.022, bevelEnabled: false, curveSegments: 48 }));
  const uvA = faceGeo.getAttribute("uv") as THREE_NS.BufferAttribute;
  const posA = faceGeo.getAttribute("position") as THREE_NS.BufferAttribute;
  for (let i = 0; i < uvA.count; i++) {
    uvA.setXY(i, 0.5 + posA.getX(i) / (p.W * 1.02 * U), 1 + posA.getY(i) / (p.L * 1.005 * U));
  }
  const canvas = document.createElement("canvas");
  paintFace(canvas, p, null, opts.fine ? 1536 : 1024);
  const faceTex = keep(new THREE.CanvasTexture(canvas));
  faceTex.colorSpace = THREE.SRGBColorSpace;
  faceTex.anisotropy = opts.aniso;
  const faceMat = keep(
    new THREE.MeshStandardMaterial({ map: faceTex, roughness: 0.9 - p.gloss * 0.2, color: 0xe9dccb, side: THREE.DoubleSide })
  );
  const face = new THREE.Group();
  group.add(face);
  put("face", new THREE.Mesh(faceGeo, faceMat), face);
  const img = new Image();
  img.onload = () => {
    paintFace(canvas, p, img, opts.fine ? 1536 : 1024);
    faceTex.needsUpdate = true;
    opts.onTexture();
  };
  img.src = `/story/wood/${TEX[p.wood.face].file}-1k.webp`;

  // the roses: carved lattices set into the openings, a little below the top
  const lattice = document.createElement("canvas");
  lattice.width = lattice.height = 512;
  {
    const g = lattice.getContext("2d")!;
    g.translate(256, 256);
    g.scale(2.56, 2.56);
    g.fillStyle = "#fff";
    g.beginPath();
    g.arc(0, 0, 100, 0, Math.PI * 2);
    g.fill();
    g.globalCompositeOperation = "destination-out";
    // a lace of openings, a little wider than drawn so it reads at small sizes
    g.lineWidth = 2.6;
    g.lineJoin = "round";
    buildHoles().forEach((hole) => {
      const p2 = new Path2D(hole.d);
      g.fill(p2);
      g.stroke(p2);
    });
  }
  const latticeTex = keep(new THREE.CanvasTexture(lattice));
  const roseMat = keep(
    new THREE.MeshStandardMaterial({
      map: wood(p.wood.face),
      color: new THREE.Color(TEX[p.wood.face].tint).multiplyScalar(0.62),
      alphaMap: latticeTex,
      alphaTest: 0.5,
      side: THREE.DoubleSide,
      roughness: 0.8,
    })
  );
  const disc = keep(new THREE.CircleGeometry(1, 64));
  for (const o of openings) {
    const r = new THREE.Mesh(disc, roseMat);
    r.scale.set(o.rx * U, o.ry * U, 1);
    r.position.set(o.x * U, -o.y * U, 0.006);
    put("face", r, face);
  }

  // under the face: the bars that hold it (seven, as on most Arabic ouds)
  // in the shadow of the bowl
  const braceMat = mat("spruce", 0, 0.55);
  const braceAt = [0.1, 0.22, 0.34, 0.47, 0.6, 0.73, 0.86];
  for (const f of braceAt) {
    const y = p.L * f;
    const len = halfWidth(p, y) * 2 * 0.94;
    const tall = 6 + 7 * Math.sin(Math.PI * Math.min(1, f + 0.05));
    const bar = new THREE.Mesh(keep(new THREE.BoxGeometry(len * U, 6 * U, tall * U)), braceMat);
    bar.position.set(0, -y * U, -(tall / 2) * U);
    put("braces", bar, face);
  }

  // ---------- neck and fingerboard
  const neck = new THREE.Group();
  group.add(neck);
  const k = p.D / (p.W / 2);
  {
    const pos: number[] = [];
    const uv: number[] = [];
    const idx: number[] = [];
    const sy = 18;
    const sa = 14;
    for (let i = 0; i <= sy; i++) {
      const s = i / sy;
      const w = NECK_HALF.joint + (NECK_HALF.nut - NECK_HALF.joint) * s;
      const d = NECK_HALF.joint * k + (19 - NECK_HALF.joint * k) * s;
      for (let j = 0; j <= sa; j++) {
        const a = (Math.PI * j) / sa;
        pos.push(Math.cos(a) * w * U, p.N * s * U, -Math.sin(a) * d * U);
        uv.push(s * 0.5, (j / sa) * 0.4);
      }
    }
    for (let i = 0; i < sy; i++) {
      for (let j = 0; j < sa; j++) {
        const q = i * (sa + 1) + j;
        idx.push(q, q + sa + 1, q + 1, q + 1, q + sa + 1, q + sa + 2);
      }
    }
    const g = keep(new THREE.BufferGeometry());
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    put("neck", new THREE.Mesh(g, mat(p.wood.back)), neck);
  }
  const boardShape = new THREE.Shape();
  const over = p.L * OUD_LAYOUT.heart;
  boardShape.moveTo(-NECK_HALF.nut * U, p.N * U);
  boardShape.lineTo(NECK_HALF.nut * U, p.N * U);
  boardShape.lineTo(NECK_HALF.joint * U, 0);
  boardShape.lineTo((NECK_HALF.joint + 1) * U, -over * 0.55 * U);
  boardShape.quadraticCurveTo(NECK_HALF.joint * 0.4 * U, -over * 0.7 * U, 0, -over * U);
  boardShape.quadraticCurveTo(-NECK_HALF.joint * 0.4 * U, -over * 0.7 * U, -(NECK_HALF.joint + 1) * U, -over * 0.55 * U);
  boardShape.lineTo(-NECK_HALF.joint * U, 0);
  // unvarnished under the strings: no sheen at all
  const boardMat = keep(
    new THREE.MeshLambertMaterial({ map: wood(p.wood.fingerboard), color: new THREE.Color(TEX[p.wood.fingerboard].tint) })
  );
  const board = new THREE.Mesh(
    keep(new THREE.ExtrudeGeometry(boardShape, { depth: 0.03, bevelEnabled: false })),
    boardMat
  );
  board.position.z = 0.02;
  put("fingerboard", board, neck);
  const nut = new THREE.Mesh(
    keep(new THREE.BoxGeometry(NECK_HALF.nut * 2.05 * U, 0.05, 0.075)),
    keep(new THREE.MeshStandardMaterial({ color: 0xf1e6d2, roughness: 0.5 }))
  );
  nut.position.set(0, p.N * U, 0.035);
  put("neck", nut, neck);

  // ---------- pegbox: bent back, in its slight S
  const head = new THREE.Group();
  group.add(head);
  const curve = new THREE.CatmullRomCurve3(
    [
      // as on Arabic ouds: turned sharply back at the nut, then running back
      // almost level (about 70° from the neck), its tip lifting a little
      [0, -4],
      [14, -18],
      [26, -44],
      [34, -76],
      [40, -110],
      [46, -144],
      [55, -176],
      [70, -200],
    ].map(([y, z]) => new THREE.Vector3(0, (p.N + y!) * U, z! * U))
  );
  {
    const pos: number[] = [];
    const uv: number[] = [];
    const idx: number[] = [];
    const n = 26;
    for (let i = 0; i <= n; i++) {
      const s = i / n;
      const c = curve.getPoint(s);
      const t = curve.getTangent(s);
      const nx = new THREE.Vector3(0, t.z, -t.y).normalize();
      const w = (NECK_HALF.nut - 7 * s) * U;
      const h = (20 - 11.5 * s) * U;
      for (const [sx, sn] of [
        [-1, 1],
        [1, 1],
        [1, -1],
        [-1, -1],
        [-1, 1],
      ] as const) {
        pos.push(sx * w, c.y + nx.y * sn * h, c.z + nx.z * sn * h);
        uv.push(s * 0.6, (sx + 1) * 0.1 + (sn + 1) * 0.1);
      }
    }
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < 4; j++) {
        const q = i * 5 + j;
        idx.push(q, q + 5, q + 1, q + 1, q + 5, q + 6);
      }
    }
    const g = keep(new THREE.BufferGeometry());
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    // the open channel the strings wind in
    const ch: number[] = [];
    for (let i = 2; i < n; i++) {
      const s = i / n;
      const c = curve.getPoint(s);
      const t = curve.getTangent(s);
      const nx = new THREE.Vector3(0, t.z, -t.y).normalize();
      const w = (NECK_HALF.nut - 7 * s - 5) * U;
      const h = (20 - 11.5 * s + 0.6) * U;
      for (const sx of [-1, 1]) ch.push(sx * w, c.y + nx.y * -h, c.z + nx.z * -h);
    }
    const cg = keep(new THREE.BufferGeometry());
    cg.setAttribute("position", new THREE.Float32BufferAttribute(ch, 3));
    const ci: number[] = [];
    for (let i = 0; i < ch.length / 6 - 1; i++) ci.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    cg.setIndex(ci);
    head.add(new THREE.Mesh(cg, keep(new THREE.MeshBasicMaterial({ color: 0x0c0706, side: THREE.DoubleSide }))));
    const flat = keep(g.toNonIndexed());
    flat.computeVertexNormals();
    put("neck", new THREE.Mesh(flat, mat(p.wood.back, 0.05)), head);
  }
  const pegMat = mat(p.wood.pegs, 0.6);
  const shaft = keep(new THREE.CylinderGeometry(0.042, 0.03, 0.62, 10));
  const knob = keep(new THREE.SphereGeometry(0.1, 14, 10));
  const pegs: { o: THREE_NS.Group; side: number }[] = [];
  for (let i = 0; i < 12; i++) {
    const side = i % 2 ? 1 : -1;
    const c = curve.getPoint(0.14 + (i / 11) * 0.74);
    const g = new THREE.Group();
    const s = new THREE.Mesh(shaft, pegMat);
    s.rotation.z = Math.PI / 2;
    s.position.x = side * 0.12;
    const b = new THREE.Mesh(knob, pegMat);
    b.scale.set(1.25, 0.95, 0.42);
    b.position.x = side * 0.46;
    b.rotation.x = 0.4 + i * 0.5;
    g.add(s, b);
    g.position.copy(c);
    put("pegs", g, head);
    pegs.push({ o: g, side });
  }

  // ---------- bridge and strings
  const by = bridgeY(p);
  const floating = p.bridgeMount === "floating";
  const bridge = new THREE.Group();
  group.add(bridge);
  const bShape = new THREE.Shape(bridgeOutline(p.W).map(([x, y]) => new THREE.Vector2(x * U, y * U)));
  const bar = new THREE.Mesh(
    keep(new THREE.ExtrudeGeometry(bShape, { depth: 0.085, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2, curveSegments: 6 })),
    mat(p.wood.bridge, 0.5)
  );
  // floating: same outline, lifted clear of the face so it reads as free
  bar.position.set(0, -by * U, floating ? 0.055 : 0.022);
  put("bridge", bar, bridge);
  if (floating) {
    // two small feet under the wings, as on a movable bridge
    const footGeo = keep(new THREE.BoxGeometry(8 * U, 6 * U, 0.028));
    const footMat = mat(p.wood.bridge, 0.4);
    for (const sx of [-1, 1]) {
      const foot = new THREE.Mesh(footGeo, footMat);
      foot.position.set(sx * p.W * 0.11 * U, -by * U, 0.024);
      put("bridge", foot, bridge);
    }
  }
  const strings: OudModel["strings"] = [];
  const stringGroup = new THREE.Group();
  group.add(stringGroup);
  const sMat = [
    keep(new THREE.MeshStandardMaterial({ color: 0xd9c49a, metalness: 0.75, roughness: 0.32 })),
    keep(new THREE.MeshStandardMaterial({ color: 0xf4eee0, roughness: 0.35, transparent: true, opacity: 0.92 })),
  ];
  for (let course = 0; course < 6; course++) {
    for (const off of course === 0 ? [0] : [-1, 1]) {
      const x1 = (course - 2.5) * 5.6 + off * 0.95;
      const x0 = (course - 2.5) * 13.4 + off * 1.5;
      const a = new THREE.Vector3(x1 * U, p.N * U, 0.075);
      const z = new THREE.Vector3(x0 * U, -by * U, 0.115);
      const len = a.distanceTo(z);
      const r = (course < 3 ? 0.85 - course * 0.1 : 0.55) * U;
      const m = new THREE.Mesh(keep(new THREE.CylinderGeometry(r, r, len, 6)), sMat[course < 3 ? 0 : 1]);
      m.position.copy(a).add(z).multiplyScalar(0.5);
      m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), a.clone().sub(z).normalize());
      put("strings", m, stringGroup);
      strings.push({ mesh: m, course, x0: x0 * U, x1: x1 * U });
    }
  }

  // ---------- behaviour
  const tinted: { m: THREE_NS.MeshStandardMaterial; base: THREE_NS.Color; part: OudPart }[] = [];
  const seen = new Set<THREE_NS.Material>();
  parts.forEach((list, part) => {
    list.forEach((o) =>
      o.traverse((x) => {
        const mm = (x as THREE_NS.Mesh).material as THREE_NS.MeshStandardMaterial | undefined;
        if (!mm || seen.has(mm)) return;
        seen.add(mm);
        tinted.push({ m: mm, base: mm.color.clone(), part });
      })
    );
  });
  const amber = new THREE.Color(0x8a5a1c);

  const ease = (x: number) => 1 - Math.pow(1 - x, 3);
  return {
    group,
    parts,
    strings,
    bridge: by,
    anchors: {
      face: new THREE.Vector3(halfWidth(p, p.L * 0.45) * 0.55 * U, -p.L * 0.45 * U, 0.03),
      braces: new THREE.Vector3(-halfWidth(p, p.L * 0.47) * 0.6 * U, -p.L * 0.47 * U, -0.08),
      ribs: new THREE.Vector3(halfWidth(p, p.L * 0.66) * U, -p.L * 0.66 * U, -p.D * 0.55 * U),
      neck: new THREE.Vector3(-NECK_HALF.joint * U, p.N * 0.45 * U, -0.12),
      board: new THREE.Vector3(NECK_HALF.joint * 0.8 * U, p.N * 0.6 * U, 0.05),
      head: new THREE.Vector3(0, (p.N + 42) * U, -1.3),
      bridge: new THREE.Vector3(p.W * 0.2 * U, -by * U, 0.12),
      block: new THREE.Vector3(0, -24 * U, -bowlDepth(p, 24) * 0.4 * U),
      rose: new THREE.Vector3(holes.main.r * 0.7 * U, -(holes.main.y - holes.main.r * 0.7) * U, 0.03),
      widest: new THREE.Vector3(p.W * 0.5 * U, -(p.L - tailDepth(p)) * U, 0.02),
      tail: new THREE.Vector3(0, -p.L * U, 0.02),
      nut: new THREE.Vector3(0, p.N * U, 0.06),
      depth: new THREE.Vector3(0, -(p.L - tailDepth(p)) * U, -p.D * U),
    },
    faceSpan: p.W * U,
    apart(k) {
      const e = (v: number) => ease(Math.min(1, Math.max(0, v)));
      for (const r of ribs) {
        const l = Math.max(0, Math.min(1, k.ribs * 1.5 - (1 - r.order) * 0.5));
        const d = ease(l) * 1.25;
        r.o.position.set(Math.cos(r.mid) * d * 0.9, 0, -Math.sin(r.mid) * d * 1.15);
      }
      seam.visible = k.ribs < 0.04;
      for (const b of blocks) b.visible = true;
      // the face lifts off, turns over and lies beside the body, bars up
      const f = e(k.face);
      const s = k.side ?? 1;
      face.rotation.set(0, s * f * Math.PI, 0);
      face.position.set(s * f * p.W * 1.12 * U, 0, Math.sin(f * Math.PI) * 0.9 + f * 0.05);
      bridge.rotation.copy(face.rotation);
      bridge.position.copy(face.position);
      bridge.position.z += e(k.bridge) * 0.9;
      // turned over, the face hides its bridge
      bridge.visible = f < 0.5;
      neck.position.y = e(k.neck) * 0.55;
      board.position.z = 0.02 + e(k.board) * 0.6;
      head.position.y = e(k.neck) * 0.55 + e(k.head) * 0.6;
      for (const pg of pegs) pg.o.position.x = pg.side * e(k.head) * 0.42;
      stringGroup.visible = Math.max(k.face, k.neck, k.board, k.bridge) < 0.04;
    },
    explode(e) {
      const q = ease(Math.min(1, Math.max(0, e)));
      for (const r of ribs) {
        const l = Math.max(0, Math.min(1, e * 1.5 - (1 - r.order) * 0.5));
        const d = ease(l) * 1.25;
        r.o.position.set(Math.cos(r.mid) * d * 0.9, 0, -Math.sin(r.mid) * d * 1.15);
      }
      seam.visible = e < 0.04;
      // taken apart by hand, the inner blocks would float alone: they go with the bowl
      for (const b of blocks) b.visible = e < 0.04;
      face.rotation.set(0, 0, 0);
      bridge.rotation.set(0, 0, 0);
      face.position.set(0, 0, q * 1.0);
      bridge.position.set(0, 0, 0);
      bridge.visible = true;
      bridge.position.z = q * 1.75;
      neck.position.y = q * 0.55;
      board.position.z = 0.02 + q * 0.7;
      head.position.y = q * 1.05;
      for (const pg of pegs) pg.o.position.x = pg.side * q * 0.42;
      stringGroup.visible = e < 0.06;
    },
    focus(part, kk) {
      for (const t of tinted) {
        const on = part != null && t.part === part;
        const dim = part == null || on ? 1 : 1 - 0.62 * kk;
        t.m.color.copy(t.base).multiplyScalar(dim);
        t.m.emissive?.copy(amber).multiplyScalar(on ? 0.4 * kk : 0);
      }
    },
    dispose() {
      trash.forEach((x) => x.dispose());
    },
  };
}

/** Soundboard: plain bookmatched wood and its bound edge; no ornament we could not vouch for. */
function paintFace(c: HTMLCanvasElement, p: OudParams, wood: HTMLImageElement | null, w: number) {
  const s = w / (p.W * 1.02);
  c.width = w;
  c.height = Math.round(p.L * 1.005 * s);
  const g = c.getContext("2d")!;
  g.fillStyle = TEX[p.wood.face].hex;
  g.fillRect(0, 0, c.width, c.height);
  if (wood) {
    g.globalAlpha = 0.8;
    g.drawImage(wood, 0, 0, c.width, c.height);
    g.globalAlpha = 1;
    g.globalCompositeOperation = "multiply";
    g.fillStyle = TEX[p.wood.face].hex;
    g.fillRect(0, 0, c.width, c.height);
    g.globalCompositeOperation = "source-over";
  }
  // two bookmatched halves: the grain tightens toward the centre seam
  for (const side of [-1, 1]) {
    for (let i = 0; i < 70; i++) {
      const x = w / 2 + side * Math.pow(i / 70, 1.12) * (w / 2);
      g.fillStyle = `rgba(92,56,22,${0.035 + (i % 4) * 0.014})`;
      g.fillRect(x + Math.sin(i * 5.1) * 1.4, 0, Math.max(1, w / 1400), c.height);
    }
  }
  g.fillStyle = "rgba(60,32,12,0.25)";
  g.fillRect(w / 2 - 0.6, 0, 1.2, c.height);
  g.save();
  g.translate(w / 2, 0);
  g.scale(s, s);
  const outline = () => {
    g.beginPath();
    for (let i = 0; i <= 160; i++) {
      const y = p.L * (1 - Math.pow(1 - i / 160, 1.6));
      g.lineTo(halfWidth(p, y), y);
    }
    for (let i = 160; i >= 0; i--) {
      const y = p.L * (1 - Math.pow(1 - i / 160, 1.6));
      g.lineTo(-halfWidth(p, y), y);
    }
    g.closePath();
  };
  // a band this deep in from the edge (its outer half falls off the board)
  const ring = (deep: number, color: string) => {
    outline();
    g.strokeStyle = color;
    g.lineWidth = deep * 2;
    g.stroke();
  };
  for (const d of [46, 34, 24, 17]) ring(d, "rgba(74,36,10,0.075)");
  ring(9.2, "#2a1511");
  ring(8.2, "#f2e2bd");
  ring(6.6, "#2a1511");
  ring(2, "#5b3020");
  // a thin inlaid ring round each opening (the opening itself is cut in the board)
  const sh = soundHoles(p);
  const by = bridgeY(p);
  for (const o of [
    { x: 0, y: sh.main.y, rx: sh.main.rx, ry: sh.main.ry, ring: sh.main.ring },
    { x: -sh.small.x, y: sh.small.y, rx: sh.small.rx, ry: sh.small.ry, ring: sh.small.ring },
    { x: sh.small.x, y: sh.small.y, rx: sh.small.rx, ry: sh.small.ry, ring: sh.small.ring },
  ]) {
    const band = (sx: number, sy: number, width: number, color: string) => {
      g.strokeStyle = color;
      g.lineWidth = width;
      g.beginPath();
      g.ellipse(o.x, o.y, sx, sy, 0, 0, Math.PI * 2);
      g.stroke();
    };
    const pad = o.ring - Math.max(o.rx, o.ry);
    band(o.rx + 1.2, o.ry + 1.2, 2.4, "#2a1511");
    band(o.rx + pad - 1.5, o.ry + pad - 1.5, 3, "#2a1511");
    band(o.rx + pad - 4, o.ry + pad - 4, 2, "#f0dfb8");
    band(o.rx + pad - 6, o.ry + pad - 6, 1.6, "#2a1511");
  }
  // model name and number engraved below the roses, clear of the bridge
  const markName = (p.mark?.name ?? "").trim();
  const markNo = (p.mark?.number ?? "").trim();
  if (markName || markNo) {
    const markY = Math.min(by - 36, Math.max(sh.main.y + sh.main.ry + 28, p.L * 0.58));
    g.fillStyle = "rgba(42, 21, 17, 0.55)";
    g.textAlign = "center";
    g.textBaseline = "middle";
    if (markName) {
      g.font = `600 ${Math.max(11, Math.min(18, p.W * 0.038))}px "Amiri", "Cormorant Garamond", serif`;
      g.fillText(markName, 0, markY);
    }
    if (markNo) {
      g.font = `500 ${Math.max(9, Math.min(14, p.W * 0.028))}px "Source Sans 3", "IBM Plex Sans Arabic", sans-serif`;
      g.fillText(markNo, 0, markY + (markName ? 16 : 0));
    }
  }
  // what stands on the board shades it
  g.filter = "blur(3px)";
  g.strokeStyle = "rgba(48,22,6,0.34)";
  g.lineWidth = 1.5;
  for (let c2 = 0; c2 < 6; c2++) {
    for (const off of c2 === 0 ? [0] : [-1, 1]) {
      const x0 = (c2 - 2.5) * 13.4 + off * 1.5;
      const x1 = (c2 - 2.5) * 5.6 + off * 0.95;
      const q = p.N / (p.N + by);
      g.beginPath();
      g.moveTo(x1 + (x0 - x1) * q + 3, 0);
      g.lineTo(x0 + 3, by);
      g.stroke();
    }
  }
  g.fillStyle = "rgba(48,22,6,0.5)";
  g.beginPath();
  for (const [x, y] of bridgeOutline(p.W)) g.lineTo(x + 2, by - y + 4);
  g.fill();
  g.filter = "none";
  g.restore();
}
