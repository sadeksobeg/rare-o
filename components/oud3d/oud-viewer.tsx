"use client";

import { useEffect, useImperativeHandle, useRef, useState, forwardRef } from "react";
import { U, type OudModel, type OudPart } from "@/components/oud3d/build-oud";
import { COMMON_OUD, facePath, bridgeOutline, bowlDepth, bridgeY, halfWidth, soundHoles, tailDepth, NECK_HALF, type OudParams } from "@/lib/catalog/oud-geometry";

export type OudPose = "three" | "face" | "side" | "back" | "apart";
export type OudDim = { key: "W" | "D" | "L" | "N" | "S"; text: string };
export type OudViewerHandle = { pose: (p: OudPose) => void; nudge: (dx: number) => void };

const POSE: Record<OudPose, { y: number; x: number; e: number }> = {
  three: { y: -0.62, x: 0.06, e: 0 },
  face: { y: 0, x: 0, e: 0 },
  side: { y: -Math.PI / 2, x: 0, e: 0 },
  back: { y: Math.PI - 0.35, x: 0.04, e: 0 },
  apart: { y: -0.85, x: 0.16, e: 1 },
};
const NS = "http://www.w3.org/2000/svg";

/**
 * The oud in three dimensions, at its own measures. Drag turns it (vertical
 * swipes still scroll the page); dimension lines follow it in space. Without WebGL the same geometry is drawn flat.
 */
export const OudViewer = forwardRef<
  OudViewerHandle,
  {
    params: OudParams;
    dims: OudDim[];
    showDims: boolean;
    focus: OudPart | null;
    focusDim: OudDim["key"] | null;
    compare: boolean;
    label: string;
    intro?: boolean;
    /** Keep the camera still when the measures change, so a bigger or smaller oud reads as such. */
    steady?: boolean;
    className?: string;
    onPose?: (p: OudPose | null) => void;
  }
>(function OudViewer({ params, dims, showDims, focus, focusDim, compare, label, intro = true, steady = false, className, onPose }, ref) {
  const host = useRef<HTMLDivElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const [ready, setReady] = useState(false);
  const [flat, setFlat] = useState(false);
  const [epoch, setEpoch] = useState(0);
  const live = useRef({ dims, showDims, focus, focusDim, compare, onPose, dirty: true });
  Object.assign(live.current, { dims, showDims, focus, focusDim, compare, onPose, dirty: true });
  const ctl = useRef<OudViewerHandle & { resize: (p: OudParams) => void }>({ pose() {}, nudge() {}, resize() {} });
  const keepPose = useRef<{ y: number; x: number; e: number } | null>(null);
  useImperativeHandle(ref, () => ({ pose: (p) => ctl.current.pose(p), nudge: (d) => ctl.current.nudge(d) }));
  const key = JSON.stringify(params);
  const latest = useRef(params);
  latest.current = params;
  // New measures reshape the oud inside the running scene: same angle, no flash.
  useEffect(() => {
    ctl.current.resize(latest.current);
  }, [key]);

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    let gone = false;
    let cleanup = () => {};
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e!.isIntersecting) return;
        io.disconnect();
        void start();
      },
      { rootMargin: "60% 0px" }
    );
    io.observe(el);

    async function start() {
      const THREE = await import("three");
      const { RoomEnvironment } = await import("three/examples/jsm/environments/RoomEnvironment.js");
      const { buildOud } = await import("@/components/oud3d/build-oud");
      if (gone || !el) return;
      const phone = window.matchMedia("(max-width: 899px)").matches;
      let renderer: InstanceType<typeof THREE.WebGLRenderer>;
      try {
        renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
      } catch {
        setFlat(true);
        return;
      }
      renderer.setPixelRatio(Math.min(phone ? 2 : 1.75, window.devicePixelRatio || 1));
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.12;
      const cv = renderer.domElement;
      cv.setAttribute("aria-hidden", "true");
      el.prepend(cv);
      const lost = (e: Event) => e.preventDefault();
      const back = () => setEpoch((n) => n + 1);
      cv.addEventListener("webglcontextlost", lost);
      cv.addEventListener("webglcontextrestored", back);

      const scene = new THREE.Scene();
      const pm = new THREE.PMREMGenerator(renderer);
      scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
      scene.environmentIntensity = 0.62;
      const keyLight = new THREE.DirectionalLight(0xffe8cc, 1.75);
      keyLight.position.set(-4, 5, 7);
      const rim = new THREE.DirectionalLight(0xb794d4, 1.5);
      rim.position.set(5, 1, -5);
      const fill = new THREE.DirectionalLight(0xfff3e2, 0.5);
      fill.position.set(4, -2, 5);
      scene.add(keyLight, rim, fill);
      const cam = new THREE.PerspectiveCamera(26, 1, 0.1, 100);

      let dirty = true;
      let params = latest.current;
      const textures = new Map<string, InstanceType<typeof THREE.Texture>>();
      const pivot = new THREE.Group();
      scene.add(pivot);
      let model!: OudModel;
      let top = 0;
      let bottom = 0;

      // the common size, as a dashed outline round the face
      const ghostPts: InstanceType<typeof THREE.Vector3>[] = [];
      for (let i = 0; i <= 90; i++) {
        const y = COMMON_OUD.L * (1 - Math.pow(1 - i / 90, 1.6));
        ghostPts.push(new THREE.Vector3(halfWidth(COMMON_OUD, y) * U, -y * U, 0.05));
      }
      for (let i = 90; i >= 0; i--) {
        const y = COMMON_OUD.L * (1 - Math.pow(1 - i / 90, 1.6));
        ghostPts.push(new THREE.Vector3(-halfWidth(COMMON_OUD, y) * U, -y * U, 0.05));
      }
      ghostPts.push(
        new THREE.Vector3(-NECK_HALF.nut * U, COMMON_OUD.N * U, 0.05),
        new THREE.Vector3(NECK_HALF.nut * U, COMMON_OUD.N * U, 0.05),
        ghostPts[0]!.clone()
      );
      const ghostGeo = new THREE.BufferGeometry().setFromPoints(ghostPts);
      const ghostMat = new THREE.LineDashedMaterial({ color: 0xc4a574, dashSize: 0.09, gapSize: 0.06, transparent: true, opacity: 0.95 });
      const ghost = new THREE.Line(ghostGeo, ghostMat);
      ghost.computeLineDistances();

      const anchor = {} as Record<OudDim["key"], [number, number, number][]>;
      const from = {} as Record<OudDim["key"], [number, number, number][]>;
      // (re)builds the oud at `params`, keeping the scene, the camera's angle and the shared wood
      const mount = () => {
        if (model) {
          model.group.remove(ghost);
          pivot.remove(model.group);
          model.dispose();
        }
        model = buildOud(THREE, params, {
          fine: !phone,
          aniso: Math.min(8, renderer.capabilities.getMaxAnisotropy()),
          textures,
          onTexture: () => {
            dirty = true;
          },
        });
        top = (params.N + 78) * U;
        bottom = -params.L * U;
        const mid = (top + bottom) / 2;
        model.group.position.set(0, -mid + 0.14, (params.D * U) / 2);
        model.group.add(ghost);
        pivot.add(model.group);
        const td = tailDepth(params);
        Object.assign(anchor, {
          W: [
            [-params.W / 2, -params.L - 34, 0],
            [params.W / 2, -params.L - 34, 0],
          ],
          D: [
            [0, -params.L - 36, 0],
            [0, -params.L - 36, -params.D],
          ],
          L: [
            [-params.W / 2 - 54, 0, 0],
            [-params.W / 2 - 54, -params.L, 0],
          ],
          N: [
            [-params.W / 2 - 54, params.N, 0],
            [-params.W / 2 - 54, 0, 0],
          ],
          S: [
            [params.W / 2 + 54, params.N, 0],
            [params.W / 2 + 54, -bridgeY(params), 0],
          ],
        });
        Object.assign(from, {
          W: [
            [-params.W / 2, -(params.L - td), 0],
            [params.W / 2, -(params.L - td), 0],
          ],
          D: [
            [0, -params.L, 0],
            [0, -(params.L - td), -params.D],
          ],
          L: [
            [0, 0, 0],
            [0, -params.L, 0],
          ],
          N: [
            [0, params.N, 0],
            [0, 0, 0],
          ],
          S: [
            [0, params.N, 0],
            [0, -bridgeY(params), 0],
          ],
        });
        dirty = true;
      };
      mount();

      const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const was = keepPose.current;
      const cur = was ? { ...was } : intro && !calm ? { y: -2.4, x: 0.22, e: 1 } : { ...POSE.three };
      const aim = was ? { ...was } : { ...POSE.three };
      let vel = 0;
      let drag: { id: number; x: number; y: number; px: number; py: number; moved: boolean; axis: "" | "x" | "y" } | null = null;
      let idleFrom = performance.now();
      let hold = 0;
      let focusK = 0;
      let lastFocus: OudPart | null = null;

      const fit = () => {
        const w = el.clientWidth;
        const h = el.clientHeight;
        renderer.setSize(w, h, false);
        cam.aspect = w / Math.max(1, h);
        // steady: frame a roomy common oud (and only grow past it), not this one
        const fr = steady
          ? { N: Math.max(params.N, COMMON_OUD.N * 1.2), L: Math.max(params.L, COMMON_OUD.L * 1.15), W: Math.max(params.W, COMMON_OUD.W * 1.15), D: Math.max(params.D, COMMON_OUD.D) }
          : params;
        const H = (fr.N + 78) * U + fr.L * U + 1.3;
        const Wd = Math.max(fr.W, COMMON_OUD.W) * U + (phone ? 1.9 : 2.6);
        const t = Math.tan((cam.fov * Math.PI) / 360);
        cam.position.set(0, 0, Math.max(H / (2 * t), Wd / (2 * t * cam.aspect)) + fr.D * U * 0.5);
        cam.updateProjectionMatrix();
        svg.current?.setAttribute("viewBox", `0 0 ${w} ${h}`);
        dirty = true;
      };
      const ro = new ResizeObserver(fit);
      ro.observe(el);
      fit();

      // ---- dimension lines (their ends are set by mount)
      const upright = new Set<string>(["L", "N", "S"]);
      const v = new THREE.Vector3();
      const project = (q: [number, number, number]) => {
        v.set(q[0] * U, q[1] * U, q[2] * U).applyMatrix4(model.group.matrixWorld).project(cam);
        return [((v.x + 1) / 2) * el.clientWidth, ((1 - v.y) / 2) * el.clientHeight] as const;
      };
      const nodes = new Map<string, { g: SVGGElement; line: SVGPathElement; ext: SVGPathElement; text: SVGTextElement; box: SVGRectElement }>();
      const drawDims = () => {
        const s = svg.current;
        if (!s) return;
        const L = live.current;
        const want = new Set(L.dims.map((d) => d.key as string));
        nodes.forEach((n, k) => {
          if (!want.has(k)) {
            n.g.remove();
            nodes.delete(k);
          }
        });
        const facing = Math.min(1, Math.max(0, (Math.abs(Math.cos(cur.y)) - 0.3) / 0.3));
        const aside = Math.min(1, Math.max(0, (Math.abs(Math.sin(cur.y)) - 0.8) / 0.15));
        for (const d of L.dims) {
          let n = nodes.get(d.key);
          if (!n) {
            const g = document.createElementNS(NS, "g");
            const mk = <K extends "path" | "text" | "rect">(t: K, c: string) => {
              const e = document.createElementNS(NS, t);
              e.setAttribute("class", c);
              g.append(e);
              return e as SVGElementTagNameMap[K];
            };
            n = { g, ext: mk("path", "x"), line: mk("path", "l"), box: mk("rect", "b"), text: mk("text", "t") };
            s.append(g);
            nodes.set(d.key, n);
          }
          const [a, b] = anchor[d.key];
          const A = project(a!);
          const B = project(b!);
          const FA = project(from[d.key][0]!);
          const FB = project(from[d.key][1]!);
          const len = Math.hypot(B[0] - A[0], B[1] - A[1]);
          const real = Math.hypot(b![0] - a![0], b![1] - a![1], b![2] - a![2]) * U;
          const full = (real * el.clientHeight) / (2 * Math.tan((cam.fov * Math.PI) / 360) * cam.position.z);
          const seen = Math.min(1, Math.max(0, (len / Math.max(1, full) - 0.42) / 0.3));
          const on = L.focusDim === d.key;
          const alpha = (L.showDims || on ? 1 : 0) * seen * (upright.has(d.key) ? facing : d.key === "D" ? aside : 1) * (L.focusDim && !on ? 0.22 : 1) * Math.max(0, 1 - cur.e * 3);
          n.g.style.opacity = alpha.toFixed(2);
          n.g.classList.toggle("on", on);
          if (alpha < 0.01) continue;
          const ux = (B[0] - A[0]) / (len || 1);
          const uy = (B[1] - A[1]) / (len || 1);
          n.line.setAttribute(
            "d",
            `M${A[0]} ${A[1]}L${B[0]} ${B[1]}M${A[0] - uy * 6} ${A[1] + ux * 6}L${A[0] + uy * 6} ${A[1] - ux * 6}M${B[0] - uy * 6} ${B[1] + ux * 6}L${B[0] + uy * 6} ${B[1] - ux * 6}`
          );
          n.ext.setAttribute("d", `M${A[0]} ${A[1]}L${FA[0]} ${FA[1]}M${B[0]} ${B[1]}L${FB[0]} ${FB[1]}`);
          if (n.text.textContent !== d.text) n.text.textContent = d.text;
          const mx = (A[0] + B[0]) / 2;
          const my = (A[1] + B[1]) / 2;
          n.text.setAttribute("x", String(mx));
          n.text.setAttribute("y", String(my));
          const bb = n.text.getBBox();
          n.box.setAttribute("x", String(bb.x - 7));
          n.box.setAttribute("y", String(bb.y - 3));
          n.box.setAttribute("width", String(bb.width + 14));
          n.box.setAttribute("height", String(bb.height + 6));
        }
      };

      // ---- pointer
      const down = (e: PointerEvent) => {
        drag = { id: e.pointerId, x: e.clientX, y: e.clientY, px: e.clientX, py: e.clientY, moved: false, axis: "" };
        vel = 0;
      };
      const move = (e: PointerEvent) => {
        if (!drag || drag.id !== e.pointerId) return;
        const dx = e.clientX - drag.px;
        const dy = e.clientY - drag.py;
        if (!drag.axis && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 7) {
          drag.axis = Math.abs(e.clientX - drag.x) > Math.abs(e.clientY - drag.y) || e.pointerType === "mouse" ? "x" : "y";
          drag.moved = true;
          if (drag.axis === "x") {
            cv.setPointerCapture(e.pointerId);
            live.current.onPose?.(null);
            aim.e = Math.round(aim.e);
          }
        }
        if (drag.axis !== "x") return;
        const k = 0.0085;
        aim.y += dx * k;
        cur.y += dx * k;
        vel = dx * k;
        if (e.pointerType === "mouse") aim.x = Math.max(-0.5, Math.min(0.6, aim.x + dy * 0.004));
        drag.px = e.clientX;
        drag.py = e.clientY;
        idleFrom = performance.now();
        dirty = true;
      };
      const up = (e: PointerEvent) => {
        if (!drag || drag.id !== e.pointerId) return;
        if (drag.moved && drag.axis === "x" && !calm) aim.y += vel * 14;
        drag = null;
        idleFrom = performance.now();
      };
      const cancel = () => {
        drag = null;
      };
      cv.addEventListener("pointerdown", down);
      cv.addEventListener("pointermove", move);
      cv.addEventListener("pointerup", up);
      cv.addEventListener("pointercancel", cancel);

      ctl.current = {
        pose(p) {
          const q = POSE[p];
          // the short way round
          const turn = Math.round((aim.y - q.y) / (Math.PI * 2)) * Math.PI * 2;
          aim.y = q.y + turn;
          aim.x = q.x;
          aim.e = q.e;
          hold = performance.now();
          idleFrom = hold;
          if (calm) Object.assign(cur, aim);
          dirty = true;
          wakeRef();
        },
        nudge(d) {
          aim.y += d;
          idleFrom = performance.now();
          if (calm) cur.y = aim.y;
          dirty = true;
          wakeRef();
        },
        resize(np) {
          if (JSON.stringify(np) === JSON.stringify(params)) return;
          params = np;
          mount();
          fit();
          wakeRef();
        },
      };
      let wakeRef = () => {};

      let visible = false;
      let raf = 0;
      let lastNow = performance.now();
      let started = was ? 0 : -1;
      const tick = (now: number) => {
        raf = 0;
        const dt = Math.min(50, now - lastNow);
        lastNow = now;
        const L = live.current;
        if (started < 0) started = now;
        // intro: parts come in slowly, then the normal easing takes over
        const opening = !was && intro && !calm && now - started < 3600;
        const kE = 1 - Math.pow(opening ? 0.9985 : 0.9955, dt);
        const kR = 1 - Math.pow(opening ? 0.9988 : 0.9945, dt);
        const sway = !calm && !drag && now - idleFrom > 2600 && aim.e < 0.5 ? Math.sin((now - idleFrom - 2600) / 2600) * 0.05 * Math.min(1, (now - idleFrom - 2600) / 2000) : 0;
        const dy = aim.y + sway - cur.y;
        const dx = aim.x - cur.x;
        const de = aim.e - cur.e;
        cur.y += dy * kR;
        cur.x += dx * kR;
        cur.e += de * kE;
        if (Math.abs(de) < 0.002) cur.e = aim.e;
        const f = L.focus;
        if (f) lastFocus = f;
        focusK += ((f ? 1 : 0) - focusK) * (1 - Math.pow(0.993, dt));
        const moving = Math.abs(dy) + Math.abs(dx) + Math.abs(de) > 0.0006 || Math.abs((f ? 1 : 0) - focusK) > 0.01;
        if (dirty || L.dirty || moving) {
          L.dirty = false;
          dirty = false;
          keepPose.current = { ...aim };
          pivot.rotation.set(cur.x, cur.y, 0);
          pivot.scale.setScalar(1 - 0.24 * cur.e);
          pivot.position.y = -0.35 * cur.e;
          model.explode(cur.e);
          model.focus(focusK > 0.01 ? (f ?? lastFocus) : null, focusK);
          ghost.visible = L.compare && cur.e < 0.05;
          pivot.updateMatrixWorld(true);
          renderer.render(scene, cam);
          drawDims();
        }
        if (visible) raf = requestAnimationFrame(tick);
      };
      const vis = new IntersectionObserver(
        ([e]) => {
          visible = e!.isIntersecting;
          if (visible && !raf) {
            lastNow = performance.now();
            raf = requestAnimationFrame(tick);
          }
        },
        // the assembly plays when it can be seen, not before
        { threshold: was ? 0 : 0.2 }
      );
      vis.observe(el);
      // The visibility notice can be late (or not come) when the page moves
      // fast: look for ourselves on scroll, and whenever the model is asked to move.
      const wake = () => {
        const r = el.getBoundingClientRect();
        const seen = r.bottom > 0 && r.top < window.innerHeight && r.width > 0;
        if (seen) visible = true;
        if (visible && !raf) {
          lastNow = performance.now();
          raf = requestAnimationFrame(tick);
        }
      };
      window.addEventListener("scroll", wake, { passive: true });
      wakeRef = wake;
      wake();
      // measures that changed while the scene was loading
      ctl.current.resize(latest.current);
      setReady(true);

      const svgEl = svg.current;
      cleanup = () => {
        cancelAnimationFrame(raf);
        window.removeEventListener("scroll", wake);
        vis.disconnect();
        ro.disconnect();
        svgEl?.replaceChildren();
        cv.removeEventListener("webglcontextlost", lost);
        cv.removeEventListener("webglcontextrestored", back);
        model.dispose();
        textures.forEach((t) => t.dispose());
        ghostGeo.dispose();
        ghostMat.dispose();
        pm.dispose();
        renderer.dispose();
        renderer.forceContextLoss();
        cv.remove();
        ctl.current = { pose() {}, nudge() {}, resize() {} };
      };
    }
    return () => {
      gone = true;
      io.disconnect();
      cleanup();
    };
    // the scene is built once; new measures go through `resize` above
  }, [epoch, intro, steady]);

  return (
    <div ref={host} className={`ro-oud3 ${className ?? ""}`} data-ready={ready || undefined} role="img" aria-label={label} dir="ltr">
      {flat ? <FlatOud params={params} dims={dims} /> : null}
      <svg ref={svg} className="ro-oud3__dims" aria-hidden />
    </div>
  );
});

/** The same oud, drawn flat: front and side, to scale. */
export function FlatOud({ params: p, dims }: { params: OudParams; dims: OudDim[] }) {
  const sh = soundHoles(p);
  const side: string[] = [];
  for (let i = 0; i <= 60; i++) {
    const y = p.L * (1 - Math.pow(1 - i / 60, 1.6));
    side.push(`${bowlDepth(p, y).toFixed(1)} ${y.toFixed(1)}`);
  }
  const t = (k: OudDim["key"]) => dims.find((d) => d.key === k)?.text;
  const x2 = p.W / 2 + 110;
  return (
    <svg className="ro-oud3__flat" viewBox={`${-p.W / 2 - 80} ${-p.N - 120} ${p.W + p.D + 280} ${p.L + p.N + 220}`}>
      <g fill="none" stroke="currentColor" strokeWidth="2">
        <path d={facePath(p)} />
        <path d={`M${-NECK_HALF.joint} 0L${-NECK_HALF.nut} ${-p.N}H${NECK_HALF.nut}L${NECK_HALF.joint} 0`} />
        <path d={`M${-NECK_HALF.nut} ${-p.N}l5 -78q14 -14 27 0l5 78`} />
        <ellipse cx="0" cy={sh.main.y} rx={sh.main.rx} ry={sh.main.ry} />
        <ellipse cx="0" cy={sh.main.y} rx={sh.main.ring} ry={sh.main.ring * (sh.main.ry / sh.main.rx)} strokeWidth="1" />
        <ellipse cx={-sh.small.x} cy={sh.small.y} rx={sh.small.rx} ry={sh.small.ry} />
        <ellipse cx={sh.small.x} cy={sh.small.y} rx={sh.small.rx} ry={sh.small.ry} />
        <path d={`M${bridgeOutline(p.W).map(([x, y]) => `${x.toFixed(1)} ${(bridgeY(p) - y).toFixed(1)}`).join("L")}Z`} />
        <g transform={`translate(${x2} 0)`}>
          <path d={`M0 0L${side.join("L")}Z`} />
          <path d={`M0 0V${-p.N}l70 -60`} />
        </g>
      </g>
      <g className="t" fontSize="22" textAnchor="middle">
        {t("W") ? <text x="0" y={p.L + 44}>{t("W")}</text> : null}
        {t("D") ? <text x={x2 + p.D / 2} y={p.L + 44}>{t("D")}</text> : null}
        {t("L") ? <text transform={`translate(${-p.W / 2 - 34} ${p.L / 2}) rotate(-90)`}>{t("L")}</text> : null}
        {t("N") ? <text transform={`translate(${-60} ${-p.N / 2}) rotate(-90)`}>{t("N")}</text> : null}
        {t("S") ? <text transform={`translate(${p.W / 2 + 44} ${bridgeY(p) / 2 - p.N / 2}) rotate(-90)`}>{t("S")}</text> : null}
      </g>
    </svg>
  );
}
