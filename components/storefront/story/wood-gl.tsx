"use client";

import { whenCalm } from "@/components/storefront/story/use-story-gsap";
import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";

export type WoodSpecies = {
  key: string;
  tex: string;
  normal: string;
  /** Finish grade for raw veneer: gamma, then RGB tint. */
  gamma: number;
  tint: [number, number, number];
};

export type WoodGLHandle = {
  /** Species index as a float: 1.4 = 40% dissolved from species 1 to 2. */
  setSpecies: (f: number) => void;
  setZoom: (z: number) => void;
  setReveal: (r: number) => void;
};

const VERT = /* glsl */ `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;

const FRAG = /* glsl */ `
precision highp float;
varying vec2 vUv;
uniform sampler2D uTexA; uniform sampler2D uTexB;
uniform sampler2D uNorA; uniform sampler2D uNorB;
uniform vec4 uGradeA; uniform vec4 uGradeB;
uniform float uMix; uniform float uZoom; uniform float uTime; uniform float uReveal;
uniform float uGloss; uniform vec2 uMouse; uniform vec2 uRes; uniform float uTouch;

float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }

vec3 grade(vec3 c, vec4 g){ c = pow(c, vec3(g.x)); return c * g.yzw; }

void main(){
  float aspect = uRes.x / uRes.y;
  vec2 p = vUv - 0.5;
  p.x *= aspect;
  // slow drift + scroll zoom (macro dive into the grain)
  vec2 uv = p / (1.15 * uZoom) + vec2(0.5) + vec2(uTime * 0.004, uTime * 0.0025);
  // touch ripple near the cursor
  vec2 m = uMouse - 0.5; m.x *= aspect;
  vec2 d = p - m;
  float r = length(d);
  uv += normalize(d + 1e-4) * 0.006 * uTouch * exp(-r * r * 22.0) * sin(r * 70.0 - uTime * 4.0);

  vec3 ca = grade(texture2D(uTexA, uv).rgb, uGradeA);
  vec3 cb = grade(texture2D(uTexB, uv).rgb, uGradeB);
  vec3 na = texture2D(uNorA, uv * 2.5).rgb * 2.0 - 1.0;
  vec3 nb = texture2D(uNorB, uv * 2.5).rgb * 2.0 - 1.0;
  // organic dissolve that follows the grain
  float n = noise(uv * vec2(3.0, 18.0)) * 0.55 + noise(uv * 40.0) * 0.15;
  float w = smoothstep(uMix - 0.18, uMix + 0.18, vUv.y * 0.6 + n);
  vec3 col = mix(ca, cb, w);
  vec3 N = normalize(mix(na, nb, w) * vec3(1.0, 1.0, 2.2));

  // lacquer: light follows the cursor, glossy highlight + broad sheen
  vec3 L = normalize(vec3(m - p, 0.55));
  vec3 V = vec3(0.0, 0.0, 1.0);
  float diff = 0.72 + 0.38 * max(dot(N, L), 0.0);
  float spec = pow(max(dot(reflect(-L, N), V), 0.0), 26.0);
  float sheen = smoothstep(0.55, 0.0, abs(p.x * 0.6 + p.y - (fract(uTime * 0.035) * 3.0 - 1.5)));
  col = col * diff + vec3(1.0, 0.93, 0.86) * spec * uGloss + vec3(1.0, 0.92, 0.85) * sheen * 0.1;

  // vignette into the page ink
  float vig = smoothstep(1.6, 0.35, length(p * vec2(0.75, 1.0)));
  col = mix(vec3(0.031, 0.024, 0.039), col, vig);

  // slit reveal (0 = thin bar, 1 = full bleed)
  float half_h = mix(0.035, 0.75, uReveal);
  float half_w = mix(0.42, 0.75, uReveal) * aspect;
  float inside = step(abs(p.y), half_h) * step(abs(p.x), half_w);
  col = mix(vec3(0.031, 0.024, 0.039), col, inside);
  gl_FragColor = vec4(col, 1.0);
}
`;

/**
 * Full-bleed WebGL wood: 4K veneer + normal map, lacquer lighting that follows
 * the cursor, a touch ripple, and a grain-following dissolve between species.
 */
export const WoodGL = forwardRef<WoodGLHandle, { species: WoodSpecies[]; className?: string }>(
  function WoodGL({ species, className }, ref) {
    const hostRef = useRef<HTMLDivElement>(null);
    const [epoch, setEpoch] = useState(0); // a new start after the graphics driver resets
    const api = useRef<WoodGLHandle>({ setSpecies() {}, setZoom() {}, setReveal() {} });

    // The board may be built after the scroll has already moved: keep the last values.
    const stored = useRef<{ s?: number; z?: number; r?: number }>({});
    useImperativeHandle(ref, () => ({
      setSpecies: (f) => api.current.setSpecies((stored.current.s = f)),
      setZoom: (z) => api.current.setZoom((stored.current.z = z)),
      setReveal: (r) => api.current.setReveal((stored.current.r = r)),
    }));

    useEffect(() => {
      const host = hostRef.current;
      if (!host) return;
      let disposed = false;
      let raf = 0;
      let cleanup = () => {};

      (async () => {
        await whenCalm(host, 1900, () => disposed);
        if (disposed) return;
        const THREE = await import("three");
        if (disposed) return;
        let renderer: InstanceType<typeof THREE.WebGLRenderer>;
        try {
          renderer = new THREE.WebGLRenderer({ antialias: false, alpha: false, powerPreference: "high-performance" });
        } catch {
          host.dataset.glFailed = "1";
          return;
        }
        const small = window.matchMedia("(max-width: 900px)").matches;
        renderer.setPixelRatio(Math.min(small ? 1.5 : 1.25, window.devicePixelRatio || 1));
        renderer.domElement.style.width = "100%";
        renderer.domElement.style.height = "100%";
        renderer.domElement.setAttribute("aria-hidden", "true");
        host.appendChild(renderer.domElement);
        const onLost = (e: Event) => {
          e.preventDefault();
          delete host.dataset.glReady; // the still board shows meanwhile
        };
        const onRestored = () => setEpoch((n) => n + 1);
        renderer.domElement.addEventListener("webglcontextlost", onLost);
        renderer.domElement.addEventListener("webglcontextrestored", onRestored);

        // Decode off the main thread (ImageBitmap) so textures never stall scrolling.
        const bitmaps = new THREE.ImageBitmapLoader();
        bitmaps.setOptions({ imageOrientation: "flipY" });
        const load = (url: string, onReady?: () => void) => {
          const t = new THREE.Texture();
          t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping;
          t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
          bitmaps.load(url, (bmp) => {
            if (disposed) return bmp.close();
            t.image = bmp;
            // The pixels live on the GPU from here: free the decoded copy.
            t.onUpdate = () => bmp.close();
            t.needsUpdate = true;
            dirty = true;
            onReady?.();
          });
          return t;
        };
        // Light boards first, so the wood is there at once; desktop then sharpens
        // only the one or two boards in view (each full board is ~35 MB of memory).
        type Tex = ReturnType<typeof load>;
        const maps = species.map((s, i) => ({
          lo: load(s.tex.replace(/\.webp$/, "-1k.webp"), () => {
            if (i === 0) host.dataset.glReady = "1";
          }),
          hi: null as Tex | null,
          sharp: false,
          nor: load(s.normal),
          s,
        }));
        const board = (i: number) => {
          const m = maps[i];
          return m.sharp && m.hi ? m.hi : m.lo;
        };
        let seen = false;
        const sharpen = (a: number, b: number) => {
          if (small || !seen) return;
          maps.forEach((m, i) => {
            if (i === a || i === b) {
              m.hi ??= load(m.s.tex, () => {
                m.sharp = true;
                applySpecies(current);
              });
            } else if (m.hi && m.sharp) {
              m.hi.dispose();
              m.hi = null;
              m.sharp = false;
            }
          });
        };

        const uniforms = {
          uTexA: { value: maps[0].lo },
          uTexB: { value: maps[Math.min(1, maps.length - 1)].lo },
          uNorA: { value: maps[0].nor },
          uNorB: { value: maps[Math.min(1, maps.length - 1)].nor },
          uGradeA: { value: new THREE.Vector4() },
          uGradeB: { value: new THREE.Vector4() },
          uMix: { value: 1.5 },
          uGloss: { value: small ? 0.28 : 0.7 },
          uZoom: { value: 1 },
          uTime: { value: 0 },
          uReveal: { value: 1 },
          uMouse: { value: new THREE.Vector2(small ? 0.2 : 0.7, small ? 0.16 : 0.35) },
          uRes: { value: new THREE.Vector2(1, 1) },
          uTouch: { value: 0 },
        };
        const setGrade = (v: InstanceType<typeof THREE.Vector4>, s: WoodSpecies) =>
          v.set(s.gamma, s.tint[0], s.tint[1], s.tint[2]);

        const scene = new THREE.Scene();
        const cam = new THREE.Camera();
        const mat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms });
        scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat));

        let dirty = true;
        const mouse = small
          ? { x: 0.2, y: 0.16, tx: 0.2, ty: 0.16, touch: 0 }
          : { x: 0.7, y: 0.35, tx: 0.7, ty: 0.35, touch: 0 };

        let current = 0;
        const applySpecies = (f: number) => {
          current = f;
          const max = maps.length - 1;
          const c = Math.max(0, Math.min(max, f));
          const a = Math.floor(c);
          const b = Math.min(max, a + 1);
          const t = c - a;
          sharpen(a, t > 0 ? b : a);
          uniforms.uTexA.value = board(a);
          uniforms.uNorA.value = maps[a].nor;
          uniforms.uTexB.value = board(b);
          uniforms.uNorB.value = maps[b].nor;
          setGrade(uniforms.uGradeA.value, maps[a].s);
          setGrade(uniforms.uGradeB.value, maps[b].s);
          // uMix sweeps the dissolve front from above the frame to below it.
          uniforms.uMix.value = 1.3 - t * 1.9;
          dirty = true;
        };
        applySpecies(0);

        api.current = {
          setSpecies: applySpecies,
          setZoom: (z) => {
            uniforms.uZoom.value = z;
            dirty = true;
          },
          setReveal: (r) => {
            uniforms.uReveal.value = r;
            dirty = true;
          },
        };

        const fit = () => {
          const r = host.getBoundingClientRect();
          renderer.setSize(r.width, r.height, false);
          uniforms.uRes.value.set(r.width, r.height);
          dirty = true;
        };
        fit();
        const ro = new ResizeObserver(fit);
        ro.observe(host);

        const onMove = (e: PointerEvent) => {
          if (!visible) return;
          const r = host.getBoundingClientRect();
          if (e.clientY < r.top || e.clientY > r.bottom) return;
          mouse.tx = (e.clientX - r.left) / r.width;
          mouse.ty = 1 - (e.clientY - r.top) / r.height;
          mouse.touch = 1;
        };
        window.addEventListener("pointermove", onMove, { passive: true });

        let visible = true;
        const io = new IntersectionObserver(([e]) => {
          visible = e.isIntersecting;
          if (visible) {
            seen = true;
            applySpecies(current);
            loop();
          }
        });
        io.observe(host);

        const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        const t0 = performance.now();
        let last = 0;
        const loop = () => {
          cancelAnimationFrame(raf);
          const tick = (now: number) => {
            // ~30 fps is plenty for slow lacquer light; scroll changes render at once.
            if (!dirty && now - last < 32) {
              if (visible) raf = requestAnimationFrame(tick);
              return;
            }
            last = now;
            const t = (performance.now() - t0) / 1000;
            mouse.x += (mouse.tx - mouse.x) * 0.08;
            mouse.y += (mouse.ty - mouse.y) * 0.08;
            mouse.touch *= 0.985;
            uniforms.uMouse.value.set(mouse.x, mouse.y);
            uniforms.uTouch.value = mouse.touch;
            uniforms.uTime.value = reduce ? 0 : t;
            if (!reduce || dirty) {
              renderer.render(scene, cam);
              dirty = false;
            }
            if (visible) raf = requestAnimationFrame(tick);
          };
          raf = requestAnimationFrame(tick);
        };
        loop();
        const l = stored.current;
        if (l.s !== undefined) api.current.setSpecies(l.s);
        if (l.z !== undefined) api.current.setZoom(l.z);
        if (l.r !== undefined) api.current.setReveal(l.r);

        cleanup = () => {
          cancelAnimationFrame(raf);
          ro.disconnect();
          io.disconnect();
          window.removeEventListener("pointermove", onMove);
          maps.forEach((m) => {
            m.lo.dispose();
            m.hi?.dispose();
            m.nor.dispose();
          });
          mat.dispose();
          renderer.domElement.removeEventListener("webglcontextlost", onLost);
          renderer.domElement.removeEventListener("webglcontextrestored", onRestored);
          delete host.dataset.glReady;
          renderer.dispose();
          renderer.forceContextLoss(); // give the memory back now, not at some later collection
          renderer.domElement.remove();
        };
      })();

      return () => {
        disposed = true;
        cleanup();
      };
    }, [species, epoch]);

    return <div ref={hostRef} className={className} />;
  }
);
