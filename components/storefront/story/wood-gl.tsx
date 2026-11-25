"use client";

import { whenCalm } from "@/components/storefront/story/use-story-gsap";
import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";

export type WoodSpecies = {
  key: string;
  tex: string;
  normal: string;
  /** Grain runs across the picture: stand it up. */
  across: boolean;
  /** Finish grade for raw veneer: gamma, then RGB tint. */
  gamma: number;
  tint: [number, number, number];
};

export type WoodGLHandle = {
  /** 0 = four lines of light in the dark, 1 = the boards stand open. */
  setOpen: (o: number) => void;
  /** Board in front, as a float. */
  setSpecies: (f: number) => void;
  /** 0 = boards, 1 = sawn into ribs, bent and gone to the bowl. */
  setCut: (c: number) => void;
};

const BW = 1.2;
const BH = 2.9;
const BD = 0.075;
/** Nineteen ribs come out of the four boards, as in the bowl that follows. */
const STRIPS = [5, 5, 5, 4];
const FLOOR = -BH / 2 - 0.02;

const clamp = (x: number) => Math.min(1, Math.max(0, x));
const smooth = (x: number) => {
  const c = clamp(x);
  return c * c * (3 - 2 * c);
};
const mix = (a: number, b: number, k: number) => a + (b - a) * k;

/**
 * Four lacquered boards standing on a black polished floor. They open like a
 * book, turn to the front one by one, then are sawn into the bowl's ribs.
 */
export const WoodGL = forwardRef<WoodGLHandle, { species: WoodSpecies[]; rtl: boolean; className?: string }>(
  function WoodGL({ species, rtl, className }, ref) {
    const hostRef = useRef<HTMLDivElement>(null);
    const [epoch, setEpoch] = useState(0); // a new start after the graphics driver resets
    const api = useRef<WoodGLHandle>({ setOpen() {}, setSpecies() {}, setCut() {} });
    // The boards may be built after the scroll has already moved: keep the last values.
    const stored = useRef({ o: 1, f: 0, c: 0 });
    useImperativeHandle(ref, () => ({
      setOpen: (o) => api.current.setOpen((stored.current.o = o)),
      setSpecies: (f) => api.current.setSpecies((stored.current.f = f)),
      setCut: (c) => api.current.setCut((stored.current.c = c)),
    }));

    useEffect(() => {
      const host = hostRef.current;
      if (!host) return;
      let disposed = false;
      let cleanup = () => {};

      (async () => {
        await whenCalm(host, 1900, () => disposed);
        if (disposed) return;
        const THREE = await import("three");
        const { RoomEnvironment } = await import("three/examples/jsm/environments/RoomEnvironment.js");
        if (disposed) return;
        const small = window.matchMedia("(max-width: 899px)").matches;
        let renderer: InstanceType<typeof THREE.WebGLRenderer>;
        try {
          renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
        } catch {
          host.dataset.glFailed = "1";
          return;
        }
        let ratio = Math.min(small ? 2 : 1.5, window.devicePixelRatio || 1);
        renderer.setPixelRatio(ratio);
        renderer.outputColorSpace = THREE.SRGBColorSpace;
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.15;
        const cv = renderer.domElement;
        cv.style.width = "100%";
        cv.style.height = "100%";
        cv.setAttribute("aria-hidden", "true");
        host.appendChild(cv);
        const onLost = (e: Event) => {
          e.preventDefault();
          delete host.dataset.glReady;
        };
        const onRestored = () => setEpoch((n) => n + 1);
        cv.addEventListener("webglcontextlost", onLost);
        cv.addEventListener("webglcontextrestored", onRestored);

        const trash: { dispose(): void }[] = [];
        const keep = <X extends { dispose(): void }>(x: X): X => {
          trash.push(x);
          return x;
        };
        const scene = new THREE.Scene();
        const pmrem = keep(new THREE.PMREMGenerator(renderer));
        scene.environment = keep(pmrem.fromScene(new RoomEnvironment(), 0.04)).texture;
        scene.environmentIntensity = 0.1;
        const cam = new THREE.PerspectiveCamera(27, 1, 0.1, 60);

        const key = new THREE.SpotLight(0xffe2bd, 190, 0, 0.62, 0.85, 2);
        key.position.set(-1.6, 5.4, 4.6);
        key.target.position.set(0, -0.2, 0);
        // a strip light behind, so every edge is drawn in plum
        const rimA = new THREE.DirectionalLight(0xb794d4, 3);
        rimA.position.set(2.6, 1.5, -6);
        const rimB = new THREE.DirectionalLight(0xe8b98a, 2.2);
        rimB.position.set(-2.6, 1, -6);
        scene.add(key, key.target, rimA, rimB);

        let dirty = true;
        const bitmaps = new THREE.ImageBitmapLoader();
        bitmaps.setOptions({ imageOrientation: "flipY" });
        let arrived = 0;
        type Tex = InstanceType<typeof THREE.Texture>;
        const loaded = new Map<string, Tex>();
        const load = (url: string, srgb: boolean, across: boolean): Tex => {
          const have = loaded.get(url);
          if (have) return have;
          const t = keep(new THREE.Texture());
          loaded.set(url, t);
          t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping;
          if (srgb) t.colorSpace = THREE.SRGBColorSpace;
          t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
          if (across) t.rotation = Math.PI / 2;
          bitmaps.load(url, (bmp) => {
            if (disposed) return bmp.close();
            t.image = bmp;
            // The pixels live on the GPU from here: free the decoded copy.
            t.onUpdate = () => bmp.close();
            t.needsUpdate = true;
            dirty = true;
            if (srgb && ++arrived === species.length) host.dataset.glReady = "1";
          });
          return t;
        };

        const uBend = { value: 0 };
        const uMirror = { value: 1 };
        const material = (s: WoodSpecies, mirror: boolean) => {
          const base = {
            map: load(s.tex.replace(/\.webp$/, "-1k.webp"), true, s.across),
            normalMap: load(s.normal, false, s.across),
            normalScale: new THREE.Vector2(0.4, 0.4),
            roughness: 0.78,
          };
          const m = keep(
            small || mirror
              ? new THREE.MeshStandardMaterial({ ...base, roughness: 0.66 })
              : new THREE.MeshPhysicalMaterial({ ...base, clearcoat: 0.55, clearcoatRoughness: 0.14, specularIntensity: 0.5 })
          );
          m.onBeforeCompile = (sh) => {
            sh.uniforms.uBend = uBend;
            sh.uniforms.uMirror = uMirror;
            sh.uniforms.uGrade = { value: new THREE.Vector4(s.gamma, ...s.tint) };
            sh.vertexShader = sh.vertexShader
              .replace("#include <common>", "#include <common>\nuniform float uBend; varying float vFloorY;")
              .replace("#include <beginnormal_vertex>", "#include <beginnormal_vertex>\nobjectNormal = normalize(objectNormal + vec3(0.0, 2.0 * uBend * position.y * objectNormal.z, 0.0));")
              .replace("#include <begin_vertex>", "#include <begin_vertex>\ntransformed.z -= uBend * position.y * position.y;")
              .replace("#include <project_vertex>", "#include <project_vertex>\nvFloorY = (modelMatrix * vec4(transformed, 1.0)).y;");
            sh.fragmentShader = sh.fragmentShader
              .replace("#include <common>", "#include <common>\nuniform vec4 uGrade; uniform float uMirror; varying float vFloorY;")
              .replace("#include <map_fragment>", "#include <map_fragment>\ndiffuseColor.rgb = pow(diffuseColor.rgb, vec3(uGrade.x)) * uGrade.yzw;");
            if (mirror) {
              sh.fragmentShader = sh.fragmentShader.replace(
                "#include <opaque_fragment>",
                `#include <opaque_fragment>\ngl_FragColor.a *= 0.3 * uMirror * smoothstep(${(FLOOR - 1.1).toFixed(2)}, ${FLOOR.toFixed(2)}, vFloorY);`
              );
            }
          };
          m.customProgramCacheKey = () => `wood${mirror ? 1 : 0}`;
          if (mirror) m.transparent = true;
          return m;
        };

        type Strip = { o: InstanceType<typeof THREE.Mesh>; x: number; g: number };
        const boards: { g: InstanceType<typeof THREE.Group>; strips: Strip[] }[] = [];
        const mirror = new THREE.Group();
        mirror.scale.y = -1;
        mirror.position.y = FLOOR * 2;
        scene.add(mirror);
        const twins: { g: InstanceType<typeof THREE.Group>; strips: Strip[] }[] = [];
        let rib = 0;
        species.forEach((s, i) => {
          const n = STRIPS[i] ?? 5;
          const w = BW / n;
          const mat = material(s, false);
          const g = new THREE.Group();
          const tg = small ? null : new THREE.Group();
          const tmat = tg ? material(s, true) : null;
          const list: Strip[] = [];
          const tlist: Strip[] = [];
          for (let k = 0; k < n; k++) {
            const geo = keep(new THREE.BoxGeometry(w, BH, BD, 1, 36, 1));
            const x = -BW / 2 + w * (k + 0.5);
            // one continuous sheet of veneer over the strips
            const p = geo.getAttribute("position");
            const uv = geo.getAttribute("uv");
            for (let q = 0; q < p.count; q++) {
              uv.setXY(q, 0.5 + (p.getX(q) + x + p.getZ(q)) * 0.3 + i * 0.13, 0.5 + p.getY(q) * 0.3);
            }
            const m = new THREE.Mesh(geo, mat);
            g.add(m);
            list.push({ o: m, x, g: rib });
            if (tg && tmat) {
              const tm = new THREE.Mesh(geo, tmat);
              tg.add(tm);
              tlist.push({ o: tm, x, g: rib });
            }
            rib++;
          }
          scene.add(g);
          boards.push({ g, strips: list });
          if (tg) {
            mirror.add(tg);
            twins.push({ g: tg, strips: tlist });
          }
        });

        // wood dust in the light
        const DUST = small ? 0 : 150;
        const dustPos = new Float32Array(DUST * 3);
        const dustSeed = Float32Array.from({ length: DUST }, (_, i) => ((i * 7919) % 1000) / 1000);
        const dustGeo = keep(new THREE.BufferGeometry());
        dustGeo.setAttribute("position", new THREE.BufferAttribute(dustPos, 3));
        const dustMat = keep(
          new THREE.PointsMaterial({ color: 0xe8c79a, size: 0.016, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending })
        );
        if (DUST) scene.add(new THREE.Points(dustGeo, dustMat));

        let open = 1;
        let f = 0;
        let cut = 0;
        const dir = rtl ? -1 : 1;
        const ptr = { x: 0, y: 0, tx: 0, ty: 0 };
        const place = () => {
          const o = smooth(open);
          const gather = smooth(cut / 0.36);
          const saw = clamp((cut - 0.36) / 0.64);
          uBend.value = 0.17 * smooth(saw * 1.5);
          uMirror.value = o * (1 - smooth(cut / 0.3));
          boards.forEach((b, i) => {
            const d = (i - f) * dir;
            const a = Math.abs(d);
            const sg = Math.sign(d);
            const near = smooth(a);
            // the board in front faces us; the others wait, turned aside
            const x = sg * (1.18 * near + 0.62 * Math.max(0, a - 1));
            const z = -1.05 * near - 0.45 * Math.max(0, a - 1);
            const ry = -sg * 0.95 * near + ptr.x * 0.16 * (1 - near);
            const row = (i - 1.5) * dir * (BW + 0.06);
            b.g.position.set(mix(mix((i - 1.5) * dir * 0.62, x, o), row, gather), (1 - o) * 0.15, mix(z * o, -0.9, gather));
            b.g.rotation.set(ptr.y * 0.05 * (1 - near) * (1 - gather), mix(mix((Math.PI / 2) * 0.985 * -dir, ry, o), 0, gather), 0);
            for (const s of b.strips) {
              // its place in the whole row, −9 … 9 from start to end of the screen
              const k = ((row + s.x) / (2 * BW + 0.09)) * 9;
              const t = smooth((saw - Math.abs(k) * 0.022) / 0.8);
              const ang = k * 0.17;
              s.o.position.set(
                mix(s.x, k * 0.3 - row, t),
                (1 - Math.cos(ang)) * -0.5 * t + Math.sin(s.g * 2.4) * 0.12 * t * (1 - t) * 4,
                t * (0.35 + Math.cos(ang) * 0.5)
              );
              s.o.rotation.set(0, (Math.sin(s.g * 1.3) * 2.4 * (1 - t) + ang * 0.5) * t, -ang * 0.2 * t);
              // long narrow ribs, no longer planks
              s.o.scale.set(1 - 0.3 * t, 1 + 0.15 * t, 1 - 0.5 * t);
            }
            const tw = twins[i];
            if (tw) {
              tw.g.position.copy(b.g.position);
              tw.g.rotation.copy(b.g.rotation);
              tw.strips.forEach((s, j) => {
                s.o.position.copy(b.strips[j]!.o.position);
                s.o.rotation.copy(b.strips[j]!.o.rotation);
                s.o.scale.copy(b.strips[j]!.o.scale);
              });
            }
          });
          mirror.visible = uMirror.value > 0.01;
          // the light crosses each board as it comes forward
          key.position.x = -1.5 + Math.sin(f * Math.PI * 2) * 2.4 + ptr.x * 1.8;
          key.position.y = 5.4 - ptr.y;
          key.intensity = 190 * o * (1 + 0.5 * gather);
          turnView(gather);
          rimA.intensity = 3 + 2 * (1 - o);
          dirty = true;
        };

        let view = { w: 1, h: 1, wide: true, dist: 10 };
        // words on one side, boards on the other (phones: words above); once the
        // words have gone, the boards take the middle
        function turnView(g: number) {
          const { w, h, wide, dist } = view;
          const back = wide ? 1 : 1 + 0.55 * g;
          cam.position.z = dist * back;
          cam.setViewOffset(w, h, wide ? (rtl ? 1 : -1) * w * 0.175 * (1 - g) : 0, wide ? 0 : -h * 0.095 * (1 - g), w, h);
        }
        const fit = () => {
          const w = host.clientWidth;
          const h = Math.max(1, host.clientHeight);
          renderer.setSize(w, h, false);
          cam.aspect = w / h;
          const wide = w > 899 || w > h;
          // how much of the screen height a board takes
          const share = wide ? 0.6 : 0.4;
          const vis = BH / share;
          const dist = vis / (2 * Math.tan((cam.fov * Math.PI) / 360));
          cam.position.set(0, 0.1, dist);
          cam.lookAt(0, 0.1, 0);
          view = { w, h, wide, dist };
          place();
        };
        fit();
        const ro = new ResizeObserver(fit);
        ro.observe(host);

        api.current = {
          setOpen: (v) => {
            if (v === open) return;
            open = v;
            place();
          },
          setSpecies: (v) => {
            if (v === f) return;
            f = v;
            place();
          },
          setCut: (v) => {
            if (v === cut) return;
            cut = v;
            place();
          },
        };
        ({ o: open, f, c: cut } = stored.current);
        place();

        const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        let visible = false;
        const onMove = (e: PointerEvent) => {
          if (!visible || e.pointerType !== "mouse") return;
          ptr.tx = (e.clientX / window.innerWidth) * 2 - 1;
          ptr.ty = (e.clientY / window.innerHeight) * 2 - 1;
        };
        if (!reduce) window.addEventListener("pointermove", onMove, { passive: true });

        let raf = 0;
        let last = 0;
        let slow = 0;
        const tick = (now: number) => {
          raf = 0;
          const dx = ptr.tx - ptr.x;
          const dy = ptr.ty - ptr.y;
          if (Math.abs(dx) + Math.abs(dy) > 0.002) {
            ptr.x += dx * 0.06;
            ptr.y += dy * 0.06;
            place();
          }
          if (DUST && !reduce && (dirty || now - last > 33)) {
            const s = now / 1000;
            for (let i = 0; i < DUST; i++) {
              const r = dustSeed[i]!;
              dustPos[i * 3] = Math.sin(r * 40 + s * 0.05 * (0.4 + r)) * 2.6;
              dustPos[i * 3 + 1] = ((r * 13.7 + s * 0.035 * (0.5 + r)) % 1) * 3.4 - 1.5;
              dustPos[i * 3 + 2] = Math.cos(r * 91 + s * 0.04) * 1.4 + 0.5;
            }
            dustGeo.attributes.position!.needsUpdate = true;
            dustMat.opacity = 0.55 * smooth(open) * (1 - smooth(cut));
            dirty = true;
          }
          if (dirty) {
            renderer.render(scene, cam);
            const gap = now - last;
            // Renders close together = an animated stretch: judge its pace.
            if (gap < 120) {
              slow = gap > 38 ? slow + 1 : Math.max(0, slow - 1);
              if (slow > 14 && ratio > 1.1) {
                ratio = Math.max(1, ratio - 0.35);
                renderer.setPixelRatio(ratio);
                fit();
                slow = 0;
              }
            }
            last = now;
            dirty = false;
          }
          if (visible) raf = requestAnimationFrame(tick);
        };
        const io = new IntersectionObserver(([e]) => {
          visible = e!.isIntersecting;
          if (visible && !raf) raf = requestAnimationFrame(tick);
        });
        io.observe(host);
        // compile before it is seen, so the first scroll into the room is smooth
        renderer.compile(scene, cam);

        cleanup = () => {
          cancelAnimationFrame(raf);
          ro.disconnect();
          io.disconnect();
          window.removeEventListener("pointermove", onMove);
          trash.forEach((x) => x.dispose());
          cv.removeEventListener("webglcontextlost", onLost);
          cv.removeEventListener("webglcontextrestored", onRestored);
          delete host.dataset.glReady;
          renderer.dispose();
          renderer.forceContextLoss(); // give the memory back now, not at some later collection
          cv.remove();
          api.current = { setOpen() {}, setSpecies() {}, setCut() {} };
        };
      })();

      return () => {
        disposed = true;
        cleanup();
      };
    }, [species, rtl, epoch]);

    return <div ref={hostRef} className={className} />;
  }
);
