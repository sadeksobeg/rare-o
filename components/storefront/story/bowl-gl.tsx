"use client";

import { buildHoles } from "@/components/storefront/story/rose-geometry";
import { whenCalm } from "@/components/storefront/story/use-story-gsap";
import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";

export type BowlGLHandle = { setProgress: (p: number) => void; setTurn: (t: number) => void; setFrame: (f: number) => void };

const RIBS = 19;
const LEN = 3.1;
/** Half the width the face texture spans (a hair wider than the widest point). */
const FACE_W = 1.1;

/** Half-width of the bowl at t (0 = neck block, 1 = tail): pear-shaped, rounded tail. */
function halfWidth(t: number) {
  const W = 1.08;
  const widest = 0.6;
  // truncated at the neck block (an oud bowl does not come to a point there)
  if (t <= widest) return W * (0.2 + 0.8 * Math.sin((Math.PI / 2) * Math.pow(t / widest, 0.9)));
  // elliptical tail: a rounded bottom, as on a real oud
  const u = (t - widest) / (1 - widest);
  return W * Math.sqrt(Math.max(0, 1 - u * u));
}

/**
 * The oud's back, built rib by rib in WebGL. Neck at the top, tail at the
 * bottom (same orientation as the photograph that follows it).
 * `setProgress(0→1)`: ribs fly in from an exploded state and seat centre-out.
 */
export const BowlGL = forwardRef<BowlGLHandle, { className?: string }>(function BowlGL({ className }, ref) {
  const hostRef = useRef<HTMLDivElement>(null);
  const [epoch, setEpoch] = useState(0); // a new start after the graphics driver resets
  const api = useRef<BowlGLHandle>({ setProgress() {}, setTurn() {}, setFrame() {} });
  // The bowl may be built after the scroll has already moved: keep the last values.
  const last = useRef({ p: 0, t: 0, f: 0 });
  useImperativeHandle(ref, () => ({
    setProgress: (p) => api.current.setProgress((last.current.p = p)),
    setTurn: (t) => api.current.setTurn((last.current.t = t)),
    setFrame: (f) => api.current.setFrame((last.current.f = f)),
  }));

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let disposed = false;
    let cleanup = () => {};

    (async () => {
      await whenCalm(host, 3200, () => disposed);
      if (disposed) return;
      const THREE = await import("three");
      const { RoomEnvironment } = await import("three/examples/jsm/environments/RoomEnvironment.js");
      if (disposed) return;
      const small = window.matchMedia("(max-width: 900px)").matches;
      let renderer: InstanceType<typeof THREE.WebGLRenderer>;
      try {
        renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
      } catch {
        host.dataset.glFailed = "1";
        return;
      }
      // Full sharpness first; steps down only if this device cannot hold it.
      let ratio = Math.min(small ? 2 : 1.5, window.devicePixelRatio || 1);
      renderer.setPixelRatio(ratio);
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.05;
      renderer.domElement.style.width = "100%";
      renderer.domElement.style.height = "100%";
      renderer.domElement.setAttribute("aria-hidden", "true");
      host.appendChild(renderer.domElement);
      const onLost = (e: Event) => e.preventDefault();
      const onRestored = () => setEpoch((n) => n + 1);
      renderer.domElement.addEventListener("webglcontextlost", onLost);
      renderer.domElement.addEventListener("webglcontextrestored", onRestored);

      const scene = new THREE.Scene();
      const pmrem = new THREE.PMREMGenerator(renderer);
      scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      const cam = new THREE.PerspectiveCamera(32, 1, 0.1, 50);
      cam.position.set(0, 0, 7.2);

      // Lighting: warm key from above-start, plum rim from behind.
      const key = new THREE.DirectionalLight(0xffe6c7, 2.4);
      key.position.set(-3, 4, 5);
      scene.add(key);
      const rim = new THREE.PointLight(0xb794d4, 30, 14);
      rim.position.set(3.2, -1.2, -1.5);
      scene.add(rim);
      scene.add(new THREE.AmbientLight(0xffffff, 0.12));

      const bitmaps = new THREE.ImageBitmapLoader();
      bitmaps.setOptions({ imageOrientation: "flipY" });
      const tex = (url: string, srgb = true) => {
        const t = new THREE.Texture();
        t.wrapS = t.wrapT = THREE.RepeatWrapping;
        if (srgb) t.colorSpace = THREE.SRGBColorSpace;
        t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
        bitmaps.load(url, (bmp) => {
          if (disposed) return bmp.close();
          t.image = bmp;
          t.onUpdate = () => bmp.close();
          t.needsUpdate = true;
          dirty = true;
        });
        return t;
      };
      const maple = tex("/story/wood/maple-1k.webp");
      const mapleN = tex("/story/wood/maple-normal.webp", false);
      const rose = tex("/story/wood/rosewood-1k.webp");
      const roseN = tex("/story/wood/rosewood-normal.webp", false);

      const lacquer = (map: typeof maple, nmap: typeof maple, tint: number) => {
        const base = {
          map,
          normalMap: nmap,
          normalScale: new THREE.Vector2(0.35, 0.35),
          color: tint,
          side: THREE.DoubleSide,
        };
        // Phones: one glossy layer instead of wood + clearcoat (half the shading cost).
        return small
          ? new THREE.MeshStandardMaterial({ ...base, roughness: 0.24 })
          : new THREE.MeshPhysicalMaterial({ ...base, roughness: 0.38, clearcoat: 1, clearcoatRoughness: 0.12 });
      };
      const matLight = lacquer(maple, mapleN, 0xd9b68a);
      const matDark = lacquer(rose, roseN, 0xb06a48);

      const bowl = new THREE.Group();
      scene.add(bowl);

      // Dark inner shell shows through the rib seams like purfling.
      const shellGeo = ribGeometry(THREE, -Math.PI / 2, Math.PI / 2, 0.985, 0, 1);
      const shell = new THREE.Mesh(shellGeo, new THREE.MeshBasicMaterial({ color: 0x0b080d, side: THREE.DoubleSide }));
      bowl.add(shell);

      // The face: the soundboard that closes the bowl, seen when it turns round.
      const faceTex = new THREE.CanvasTexture(paintFace(null));
      faceTex.colorSpace = THREE.SRGBColorSpace;
      faceTex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
      const faceMat = new THREE.MeshStandardMaterial({
        map: faceTex,
        color: 0xc4a988,
        roughness: 0.85,
        envMapIntensity: 0.3,
        side: THREE.DoubleSide,
      });
      const face = new THREE.Mesh(faceGeometry(THREE), faceMat);
      bowl.add(face);
      const wood = new Image();
      wood.onload = () => {
        if (disposed) return;
        faceTex.image = paintFace(wood);
        faceTex.needsUpdate = true;
        dirty = true;
      };
      wood.src = "/story/wood/maple-1k.webp";
      const fill = new THREE.DirectionalLight(0xfff1de, 0.35);
      fill.position.set(2, 1.5, 6);
      scene.add(fill);

      const gap = 0.006;
      const ribs: { g: InstanceType<typeof THREE.Group>; mid: number; delay: number; sign: number }[] = [];
      for (let i = 0; i < RIBS; i++) {
        const a0 = -Math.PI / 2 + (Math.PI * i) / RIBS + gap;
        const a1 = -Math.PI / 2 + (Math.PI * (i + 1)) / RIBS - gap;
        const geo = ribGeometry(THREE, a0, a1, 1, i * 0.137, 0.11);
        const mesh = new THREE.Mesh(geo, i % 2 === 0 ? matLight : matDark);
        const g = new THREE.Group();
        g.add(mesh);
        bowl.add(g);
        const order = Math.abs(i - (RIBS - 1) / 2) / ((RIBS - 1) / 2);
        ribs.push({ g, mid: (a0 + a1) / 2, delay: order * 0.55, sign: i % 2 ? 1 : -1 });
      }

      // Neck block cap.
      const cap = new THREE.Mesh(
        new THREE.CylinderGeometry(0.22, 0.24, 0.16, 32),
        new THREE.MeshStandardMaterial({ map: rose, color: 0x3a1c12, roughness: 0.85, metalness: 0, envMapIntensity: 0.25 })
      );
      cap.position.set(0, LEN / 2 + 0.06, 0.08);
      cap.scale.set(1, 1, 0.75);
      bowl.add(cap);

      let progress = 0;
      let turn = 0;
      let frame = 0;
      let dirty = true;
      const ease = (x: number) => 1 - Math.pow(1 - x, 3);
      const apply = () => {
        for (const r of ribs) {
          const local = Math.min(1, Math.max(0, (progress - r.delay * 0.6) / 0.42));
          const e = ease(local);
          const out = 1 - e;
          const nx = Math.sin(r.mid);
          const nz = Math.cos(r.mid);
          r.g.position.set(nx * out * 2.6, r.sign * out * 1.4, nz * out * 2.2);
          r.g.rotation.set(out * 0.5 * r.sign, out * 0.9 * r.sign, out * 0.7);
          r.g.visible = local > 0.001;
        }
        shell.visible = progress > 0.55;
        face.visible = progress > 0.97;
        cap.visible = progress > 0.4;
        // the turn ends looking straight at the face
        bowl.rotation.y = -0.55 + progress * 0.7 + turn * (Math.PI - 0.15);
        bowl.rotation.x = 0.12 - progress * 0.1;
        dirty = true;
      };
      apply();
      api.current = {
        setProgress: (p) => {
          if (p === progress) return;
          progress = p;
          apply();
        },
        setTurn: (t) => {
          if (t === turn) return;
          turn = t;
          apply();
        },
        setFrame: (f) => {
          if (f === frame) return;
          frame = f;
          aim();
        },
      };

      // Phones: how much of the screen the bowl takes, and where its centre sits.
      const aim = () => {
        if (small) {
          // landscape phone: words beside it, so it takes the height
          const wide = cam.aspect > 1 || host.clientHeight < 500;
          const vis = LEN / (wide ? 0.64 + frame * 0.05 : 0.42 + frame * 0.1);
          cam.position.z = vis / (2 * Math.tan((cam.fov * Math.PI) / 360));
          cam.position.y = wide ? vis * 0.08 : vis * (0.1 - frame * 0.13);
        }
        dirty = true;
      };
      const fit = () => {
        const r = host.getBoundingClientRect();
        renderer.setSize(r.width, r.height, false);
        cam.aspect = r.width / Math.max(1, r.height);
        cam.position.z = cam.aspect < 0.8 ? 9.2 : 7.2;
        cam.updateProjectionMatrix();
        aim();
      };
      fit();
      const ro = new ResizeObserver(fit);
      ro.observe(host);

      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (reduce) api.current.setProgress(1);
      let visible = true;
      let raf = 0;
      const io = new IntersectionObserver(([e]) => {
        visible = e.isIntersecting;
        if (visible) loop();
      });
      io.observe(host);
      const t0 = performance.now();
      let lastSway = 0;
      let lastRender = 0;
      let slow = 0;
      const loop = () => {
        cancelAnimationFrame(raf);
        const tick = (now: number) => {
          const t = (now - t0) / 1000;
          if (!reduce && !small && now - lastSway > 40) {
            // gentle idle sway (~25 fps; desktop only)
            lastSway = now;
            bowl.position.y = Math.sin(t * 0.8) * 0.03;
            rim.intensity = 26 + Math.sin(t * 1.3) * 6;
            dirty = true;
          }
          if (dirty) {
            renderer.render(scene, cam);
            // Renders close together = an animated stretch: judge its pace.
            const gapMs = now - lastRender;
            if (small && gapMs < 120) {
              slow = gapMs > 30 ? slow + 1 : Math.max(0, slow - 1);
              if (slow > 14 && ratio > 1.25) {
                ratio = Math.max(1.25, ratio - 0.35);
                renderer.setPixelRatio(ratio);
                slow = 0;
              }
            }
            lastRender = now;
            dirty = false;
          }
          if (visible) raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);
      };
      loop();
      if (!reduce) api.current.setProgress(last.current.p);
      api.current.setTurn(last.current.t);
      api.current.setFrame(last.current.f);
      host.dataset.glReady = "1";

      cleanup = () => {
        cancelAnimationFrame(raf);
        ro.disconnect();
        io.disconnect();
        scene.traverse((o) => {
          const m = o as unknown as { geometry?: { dispose(): void } };
          m.geometry?.dispose();
        });
        [matLight, matDark, faceMat, faceTex, maple, mapleN, rose, roseN].forEach((x) => x.dispose());
        pmrem.dispose();
        renderer.domElement.removeEventListener("webglcontextlost", onLost);
        renderer.domElement.removeEventListener("webglcontextrestored", onRestored);
        renderer.dispose();
        renderer.forceContextLoss();
        renderer.domElement.remove();
      };
    })();

    return () => {
      disposed = true;
      cleanup();
    };
  }, [epoch]);

  return <div ref={hostRef} className={className} />;
});

/** One rib: a slice [a0, a1] of the pear-shaped half-shell (z toward the viewer). */
function ribGeometry(
  THREE: typeof import("three"),
  a0: number,
  a1: number,
  scale: number,
  uOffset: number,
  uWidth: number
) {
  const segT = 72;
  const segA = 8;
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  for (let i = 0; i <= segT; i++) {
    const t = i / segT;
    const w = halfWidth(t) * scale;
    const depth = w * 0.92;
    const y = LEN / 2 - t * LEN;
    for (let j = 0; j <= segA; j++) {
      const a = a0 + ((a1 - a0) * j) / segA;
      pos.push(Math.sin(a) * w, y, Math.cos(a) * depth);
      uv.push(uOffset + (j / segA) * uWidth, t * 1.6);
    }
  }
  for (let i = 0; i < segT; i++) {
    for (let j = 0; j < segA; j++) {
      const a = i * (segA + 1) + j;
      const b = a + segA + 1;
      idx.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** Flat soundboard outline (same pear as the bowl), looking away from the viewer (-z). */
function faceGeometry(THREE: typeof import("three")) {
  const seg = 96;
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  for (let i = 0; i <= seg; i++) {
    const t = i / seg;
    const w = halfWidth(t) * 0.998;
    const y = LEN / 2 - t * LEN;
    for (const side of [-1, 1]) {
      pos.push(side * w, y, -0.004);
      // mirrored in x: the face is read from behind
      uv.push(0.5 - (side * w) / (2 * FACE_W), 1 - t);
    }
  }
  for (let i = 0; i < seg; i++) {
    const a = i * 2;
    idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** Paints the soundboard: spruce-toned wood, purfling, three roses, bridge and strings. */
function paintFace(wood: HTMLImageElement | null) {
  const w = 1024;
  const h = Math.round((w * LEN) / (2 * FACE_W));
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const x = c.getContext("2d")!;
  x.fillStyle = "#d9b884";
  x.fillRect(0, 0, w, h);
  if (wood) {
    x.globalAlpha = 0.85;
    x.drawImage(wood, 0, 0, w, h);
    x.globalAlpha = 1;
    x.globalCompositeOperation = "multiply";
    x.fillStyle = "#f3cf95";
    x.fillRect(0, 0, w, h);
    x.globalCompositeOperation = "source-over";
  }
  // fine vertical grain
  for (let i = 0; i < 130; i++) {
    x.fillStyle = `rgba(96,58,22,${0.03 + (i % 5) * 0.012})`;
    x.fillRect((i / 130) * w + Math.sin(i * 7.3) * 3, 0, 1 + (i % 3) * 0.5, h);
  }
  const px = (u: number) => ((u + FACE_W) / (2 * FACE_W)) * w;
  const outline = (k: number) => {
    x.beginPath();
    for (let i = 0; i <= 160; i++) x.lineTo(px(halfWidth(i / 160) * k), (i / 160) * h);
    for (let i = 160; i >= 0; i--) x.lineTo(px(-halfWidth(i / 160) * k), (i / 160) * h);
    x.closePath();
  };
  // edge shading, binding and purfling
  outline(1);
  x.strokeStyle = "rgba(60,30,10,0.35)";
  x.lineWidth = 60;
  x.stroke();
  x.strokeStyle = "#2a1410";
  x.lineWidth = 26;
  x.stroke();
  outline(0.965);
  x.strokeStyle = "#f0dcb4";
  x.lineWidth = 4;
  x.stroke();
  const holes = buildHoles().map((o) => new Path2D(o.d));
  const rose = (cx: number, cy: number, r: number) => {
    x.save();
    x.translate(cx, cy);
    x.scale(r / 100, r / 100);
    const disc = (rad: number, fill: string) => {
      x.fillStyle = fill;
      x.beginPath();
      x.arc(0, 0, rad, 0, Math.PI * 2);
      x.fill();
    };
    disc(109, "#2a1410");
    disc(104, "#f0dcb4");
    disc(101, "#2a1410");
    disc(97, "#d8b27c");
    x.fillStyle = "#140a0c";
    holes.forEach((p) => x.fill(p));
    x.restore();
  };
  rose(w / 2, h * 0.47, w * 0.17);
  rose(w * 0.28, h * 0.67, w * 0.075);
  rose(w * 0.72, h * 0.67, w * 0.075);
  // plectrum guard between the rose and the bridge
  x.fillStyle = "rgba(52,24,16,0.92)";
  x.beginPath();
  x.ellipse(w / 2, h * 0.695, w * 0.06, h * 0.05, 0, 0, Math.PI * 2);
  x.fill();
  // bridge
  x.fillStyle = "#3a1c12";
  x.fillRect(w * 0.33, h * 0.838, w * 0.34, h * 0.022);
  // six courses, neck to bridge
  for (let k = 0; k < 6; k++) {
    for (const off of k === 0 ? [0] : [-3, 3]) {
      x.strokeStyle = k < 3 ? "rgba(226,196,140,0.95)" : "rgba(250,244,232,0.95)";
      x.lineWidth = k < 3 ? 3 : 2;
      x.beginPath();
      x.moveTo(w * (0.5 + (k - 2.5) * 0.022) + off * 0.6, 0);
      x.lineTo(w * (0.5 + (k - 2.5) * 0.05) + off, h * 0.845);
      x.stroke();
    }
  }
  return c;
}
