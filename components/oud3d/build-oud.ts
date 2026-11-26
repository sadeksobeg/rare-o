/** Builds the oud in three.js from its measures. 1 unit = 100 mm. */
import type * as THREE_NS from "three";
import { buildHoles } from "@/components/storefront/story/rose-geometry";
import {
  bowlDepth,
  bridgeOutline,
  bridgeY,
  guardPath,
  OUD_LAYOUT,
  halfWidth,
  NECK_HALF,
  soundHoles,
  type OudParams,
  type OudWood,
} from "@/lib/catalog/oud-geometry";

type T = typeof THREE_NS;
export type OudPart = "face" | "back" | "neck" | "fingerboard" | "pegs" | "bridge" | "strings";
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
  /** Highlights one part (null = none), eased by the caller with k 0…1. */
  focus: (part: OudPart | null, k: number) => void;
  strings: { mesh: THREE_NS.Mesh; course: number; x0: number; x1: number }[];
  bridge: number;
  dispose: () => void;
};

export function buildOud(THREE: T, p: OudParams, opts: { fine: boolean; aniso: number; onTexture: () => void }): OudModel {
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
  const cache = new Map<string, THREE_NS.Texture>();
  const wood = (w: OudWood) => {
    const file = TEX[w].file;
    let t = cache.get(file);
    if (!t) {
      t = keep(loader.load(`/story/wood/${file}-1k.webp`, opts.onTexture));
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
  const seam = new THREE.Mesh(
    ribGeo(0.01, Math.PI - 0.01, 0.988, 0),
    keep(new THREE.MeshStandardMaterial({ color: 0x120b0a, roughness: 0.9, side: THREE.DoubleSide }))
  );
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
  const faceGeo = keep(new THREE.ExtrudeGeometry(shape, { depth: 0.022, bevelEnabled: false, curveSegments: 24 }));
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
    if (p.face) paintPhoto(canvas, p, img, opts.fine ? 1536 : 1024);
    else paintFace(canvas, p, img, opts.fine ? 1536 : 1024);
    faceTex.needsUpdate = true;
    opts.onTexture();
  };
  // the piece's own soundboard when the studio has read it
  img.src = p.face?.texture ?? `/story/wood/${TEX[p.wood.face].file}-1k.webp`;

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
  // the photograph carries its own heart and strings
  const photo = Boolean(p.face);
  const over = photo ? 2 : p.L * OUD_LAYOUT.heart;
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
  if (photo && p.face?.board) {
    // the fingerboard as photographed, nut to joint, on its top
    const ga = board.geometry.getAttribute("position");
    const ua = board.geometry.getAttribute("uv");
    for (let i = 0; i < ga.count; i++) {
      ua.setXY(i, 0.5 + ga.getX(i) / (NECK_HALF.joint * 2.2 * U), Math.min(1, Math.max(0, ga.getY(i) / (p.N * U))));
    }
    ua.needsUpdate = true;
    const bt = keep(loader.load(p.face.board, opts.onTexture));
    bt.colorSpace = THREE.SRGBColorSpace;
    bt.anisotropy = opts.aniso;
    boardMat.map = bt;
    boardMat.color.set(0xffffff);
  }
  // the mother-of-pearl heart at the end of the fingerboard
  const hs = new THREE.Shape();
  const hh = over * 0.55;
  hs.moveTo(0, -hh * 0.62);
  hs.bezierCurveTo(hh * 0.5, -hh * 0.2, hh * 0.62, hh * 0.3, hh * 0.3, hh * 0.36);
  hs.bezierCurveTo(hh * 0.12, hh * 0.4, 0, hh * 0.25, 0, hh * 0.14);
  hs.bezierCurveTo(0, hh * 0.25, -hh * 0.12, hh * 0.4, -hh * 0.3, hh * 0.36);
  hs.bezierCurveTo(-hh * 0.62, hh * 0.3, -hh * 0.5, -hh * 0.2, 0, -hh * 0.62);
  const pearl = new THREE.Mesh(
    keep(new THREE.ShapeGeometry(hs, 12)),
    keep(new THREE.MeshStandardMaterial({ color: 0xf3ece0, roughness: 0.25, metalness: 0.15 }))
  );
  pearl.scale.setScalar(U);
  pearl.position.set(0, -over * 0.42 * U, 0.0515);
  put("fingerboard", pearl, board);
  pearl.position.z = 0.0305;
  pearl.visible = !photo;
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
      // bent back 40°, the last few centimetres curling a little further
      [0, -4],
      [31, -26],
      [61, -51],
      [92, -77],
      [121, -103],
      [140, -124],
      [148, -146],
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
  const bridge = new THREE.Group();
  group.add(bridge);
  const bShape = new THREE.Shape(bridgeOutline(p.W).map(([x, y]) => new THREE.Vector2(x * U, y * U)));
  const bar = new THREE.Mesh(
    keep(new THREE.ExtrudeGeometry(bShape, { depth: 0.085, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2, curveSegments: 6 })),
    mat(p.wood.bridge, 0.5)
  );
  bar.position.set(0, -by * U, 0.022);
  put("bridge", bar, bridge);
  bridge.visible = !photo;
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
      // over a photographed face the strings are in the picture: only the neck's are drawn
      const z = photo ? new THREE.Vector3(x1 * 1.25 * U, -2 * U, 0.06) : new THREE.Vector3(x0 * U, -by * U, 0.115);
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
    explode(e) {
      const q = ease(Math.min(1, Math.max(0, e)));
      for (const r of ribs) {
        const l = Math.max(0, Math.min(1, e * 1.5 - (1 - r.order) * 0.5));
        const d = ease(l) * 1.25;
        r.o.position.set(Math.cos(r.mid) * d * 0.9, 0, -Math.sin(r.mid) * d * 1.15);
      }
      seam.visible = e < 0.04;
      face.position.z = q * 1.0;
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

/** The piece's own soundboard: its photograph, set to the entered width and length. */
function paintPhoto(c: HTMLCanvasElement, p: OudParams, img: HTMLImageElement, w: number) {
  const s = w / (p.W * 1.02);
  c.width = w;
  c.height = Math.round(p.L * 1.005 * s);
  const g = c.getContext("2d")!;
  g.fillStyle = "#2a1511";
  g.fillRect(0, 0, c.width, c.height);
  g.drawImage(img, (w - p.W * s) / 2, 0, p.W * s, p.L * s);
}

/** Soundboard: grain, bound edge, purfling, the three roses. Drawn in millimetres. */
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
  const holes = buildHoles().map((o) => new Path2D(o.d));
  const rose = (x: number, y: number, r: number, outer: number) => {
    g.save();
    g.translate(x, y);
    g.scale(r / 100, r / 100);
    const k = (outer / r) * 100;
    const disc = (rad: number, fill: string) => {
      g.fillStyle = fill;
      g.beginPath();
      g.arc(0, 0, rad, 0, Math.PI * 2);
      g.fill();
    };
    // inlaid rings round the opening
    const ring = (rad: number, width: number, color: string) => {
      g.strokeStyle = color;
      g.lineWidth = width;
      g.beginPath();
      g.arc(0, 0, rad, 0, Math.PI * 2);
      g.stroke();
    };
    ring(k, 4, "#2a1511");
    ring(k - 4, 3, "#f0dfb8");
    ring(k - 7.5, 3, "#2a1511");
    ring(101.5, 3, "#2a1511");
    // the lattice is carved from the board itself, darker for its depth
    disc(100, "#a8773f");
    g.fillStyle = "#0f0808";
    holes.forEach((h) => g.fill(h));
    g.strokeStyle = "#0f0808";
    g.lineWidth = r < 40 ? 3.4 : 1.8;
    holes.forEach((h) => g.stroke(h));
    g.restore();
  };
  const sh = soundHoles(p);
  rose(0, sh.main.y, sh.main.r, sh.main.ring);
  rose(-sh.small.x, sh.small.y, sh.small.r, sh.small.ring);
  rose(sh.small.x, sh.small.y, sh.small.r, sh.small.ring);
  // the pick guard, laid in a darker striped wood
  const guard = new Path2D(guardPath(p));
  g.save();
  g.clip(guard);
  g.fillStyle = "#3a2414";
  g.fillRect(-p.W / 2, 0, p.W, p.L);
  for (let i = 0; i < 90; i++) {
    g.fillStyle = i % 3 ? "rgba(196,150,96,0.32)" : "rgba(20,10,6,0.5)";
    g.fillRect(-p.W / 2, p.L * 0.4 + i * 2.6 + Math.sin(i * 1.7) * 0.8, p.W, 1 + (i % 4) * 0.4);
  }
  g.restore();
  g.strokeStyle = "#f2e2bd";
  g.lineWidth = 1.1;
  g.stroke(guard);
  // what stands on the board shades it
  const by = bridgeY(p);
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
