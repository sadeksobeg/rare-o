"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { U, type OudApart, type OudModel } from "@/components/oud3d/build-oud";
import type { OudParams } from "@/lib/catalog/oud-geometry";

export type TeardownChapter = {
  title: string;
  lines: string[];
  /** labels pinned to the parts this chapter shows */
  labels: { at: keyof OudModel["anchors"]; text: string; measure?: boolean }[];
};

type Key = { t: number; y: number; x: number; apart: OudApart };
const ZERO: OudApart = { face: 0, ribs: 0, neck: 0, board: 0, head: 0, bridge: 0 };
/** Where the camera and the parts are at each chapter (t = scroll 0 … 1). */
const KEYS: Key[] = [
  { t: 0.0, y: -0.55, x: 0.08, apart: ZERO },
  { t: 0.2, y: -0.12, x: 0.1, apart: { ...ZERO, face: 1 } },
  { t: 0.4, y: -0.95, x: 0.12, apart: { ...ZERO, face: 1, ribs: 1 } },
  { t: 0.6, y: -0.7, x: 0.1, apart: { ...ZERO, neck: 1, board: 1, head: 1 } },
  { t: 0.8, y: -0.18, x: 0.02, apart: { ...ZERO, bridge: 0.5 } },
  // a full turn, ending face on, where the measures are read
  { t: 1.0, y: Math.PI * 2, x: 0, apart: ZERO },
];
const smooth = (x: number) => x * x * (3 - 2 * x);

function at(t: number) {
  let i = 0;
  while (i < KEYS.length - 2 && t > KEYS[i + 1]!.t) i++;
  const a = KEYS[i]!;
  const b = KEYS[i + 1]!;
  // each chapter holds still for a while, then moves on
  const raw = Math.min(1, Math.max(0, (t - a.t) / (b.t - a.t)));
  const k = smooth(Math.min(1, Math.max(0, (raw - 0.35) / 0.65)));
  const mix = (p: number, q: number) => p + (q - p) * k;
  const apart = Object.fromEntries(
    (Object.keys(ZERO) as (keyof OudApart)[]).map((n) => [n, mix(a.apart[n] ?? 0, b.apart[n] ?? 0)])
  ) as OudApart;
  return { y: mix(a.y, b.y), x: mix(a.x, b.x), apart };
}

/**
 * The piece taken apart as the page scrolls: the face opens on its hinge and
 * shows the bars beneath it, the ribs fan out, the neck and pegbox come away,
 * then it all closes again. Labels stay pinned to the parts in space.
 */
export function OudTeardown({
  params,
  chapters,
  label,
  heading,
  step,
  embedProgress,
  idleSpin = false,
}: {
  params: OudParams;
  chapters: TeardownChapter[];
  label: string;
  heading?: ReactNode;
  /**
   * Embedded: the piece moves to a chapter when asked (-1 = whole), not with
   * the page's scroll, and turns under a finger or the mouse.
   */
  step?: number;
  /**
   * Embedded continuous disassembly 0 (whole) … 1 (fully apart).
   * When set, overrides chapter `step` mapping for camera progress.
   */
  embedProgress?: number;
  /** Slow yaw when idle (embedded only); respects reduced-motion. */
  idleSpin?: boolean;
}) {
  const root = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const lines = useRef<SVGSVGElement>(null);
  const tags = useRef<HTMLDivElement>(null);
  const [chapter, setChapter] = useState(0);
  const [ready, setReady] = useState(false);
  const [epoch, setEpoch] = useState(0);
  const key = JSON.stringify(params);
  const embedded = step !== undefined || embedProgress !== undefined;
  const stepRef = useRef(step ?? -1);
  const progressRef = useRef(embedProgress);
  const idleRef = useRef(idleSpin);
  const wakeRef = useRef(() => {});
  stepRef.current = step ?? -1;
  progressRef.current = embedProgress;
  idleRef.current = idleSpin;
  useEffect(() => {
    wakeRef.current();
  }, [step, embedProgress]);

  useEffect(() => {
    const host = stage.current;
    const sec = root.current;
    if (!host || !sec) return;
    let gone = false;
    let cleanup = () => {};
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e!.isIntersecting) return;
        io.disconnect();
        void start();
      },
      { rootMargin: "80% 0px" }
    );
    io.observe(sec);

    async function start() {
      const THREE = await import("three");
      const { RoomEnvironment } = await import("three/examples/jsm/environments/RoomEnvironment.js");
      const { buildOud } = await import("@/components/oud3d/build-oud");
      if (gone || !host || !sec) return;
      const phone = window.matchMedia("(max-width: 899px)").matches;
      const rtl = document.dir === "rtl";
      let renderer: InstanceType<typeof THREE.WebGLRenderer>;
      try {
        renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
      } catch {
        sec.dataset.flat = "1";
        return;
      }
      renderer.setPixelRatio(Math.min(phone ? 2 : 1.6, window.devicePixelRatio || 1));
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.12;
      const cv = renderer.domElement;
      cv.setAttribute("aria-hidden", "true");
      host.prepend(cv);
      const lost = (e: Event) => e.preventDefault();
      const back = () => setEpoch((n) => n + 1);
      cv.addEventListener("webglcontextlost", lost);
      cv.addEventListener("webglcontextrestored", back);

      const scene = new THREE.Scene();
      const pm = new THREE.PMREMGenerator(renderer);
      scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
      scene.environmentIntensity = 0.6;
      const keyL = new THREE.DirectionalLight(0xffe8cc, 1.9);
      keyL.position.set(-4, 5, 7);
      const rim = new THREE.DirectionalLight(0xb794d4, 1.7);
      rim.position.set(5, 1, -5);
      const fill = new THREE.DirectionalLight(0xfff3e2, 0.55);
      fill.position.set(3, -3, 5);
      scene.add(keyL, rim, fill);
      const cam = new THREE.PerspectiveCamera(26, 1, 0.1, 100);

      let dirty = true;
      const model: OudModel = buildOud(THREE, params, {
        fine: !phone,
        aniso: Math.min(8, renderer.capabilities.getMaxAnisotropy()),
        onTexture: () => {
          dirty = true;
        },
      });
      const pivot = new THREE.Group();
      const top = (params.N + 78) * U;
      const bottom = -params.L * U;
      model.group.position.set(0, -(top + bottom) / 2 + 0.05, (params.D * U) / 2);
      pivot.add(model.group);
      scene.add(pivot);

      const fit = () => {
        const w = host.clientWidth;
        const h = host.clientHeight;
        renderer.setSize(w, h, false);
        cam.aspect = w / Math.max(1, h);
        // room for the open lid and the fanned ribs
        const H = (top - bottom) * 1.25 + 0.9;
        const Wd = params.W * U * (w >= 900 ? 3.6 : 2.4) + 1;
        const t = Math.tan((cam.fov * Math.PI) / 360);
        cam.position.set(0, 0, Math.max(H / (2 * t), Wd / (2 * t * cam.aspect)) + params.D * U * 0.5);
        // embedded: centred, a little high for the controls below;
        // in the page: words on one side (desktop), below (phone)
        if (embedded) cam.setViewOffset(w, h, 0, h * 0.04, w, h);
        else if (w >= 900) cam.setViewOffset(w, h, (document.dir === "rtl" ? 1 : -1) * w * 0.09, 0, w, h);
        else cam.setViewOffset(w, h, 0, h * 0.1, w, h);
        cam.updateProjectionMatrix();
        dirty = true;
      };
      const ro = new ResizeObserver(fit);
      ro.observe(host);
      fit();

      // ---- labels pinned in space
      const v = new THREE.Vector3();
      const NS = "http://www.w3.org/2000/svg";
      const place = (weight: number[]) => {
        const svg = lines.current;
        const box = tags.current;
        if (!svg || !box) return;
        const w = host.clientWidth;
        const h = host.clientHeight;
        svg.setAttribute("viewBox", `0 0 ${w} ${h}`);
        const els = [...box.querySelectorAll<HTMLElement>("[data-tag]")];
        const paths = [...svg.querySelectorAll("path")];
        while (paths.length < els.length) {
          const p = document.createElementNS(NS, "path");
          svg.append(p);
          paths.push(p);
        }
        els.forEach((el, i) => {
          const ci = Number(el.dataset.ch);
          const a = el.dataset.at as keyof OudModel["anchors"];
          const op = weight[ci] ?? 0;
          el.style.opacity = op.toFixed(2);
          paths[i]!.style.opacity = op.toFixed(2);
          if (op < 0.01) return;
          v.copy(model.anchors[a]).applyMatrix4(model.group.matrixWorld).project(cam);
          const x = ((v.x + 1) / 2) * w;
          const y = ((1 - v.y) / 2) * h;
          // the tag sits out to the side the point is on, clear of the instrument
          const side = x > w * (w >= 900 ? 0.62 : 0.5) ? 1 : -1;
          const tx = Math.min(w - 12, Math.max(12, x + side * (w >= 900 ? 150 : 70)));
          const ty = Math.min(h - 40, Math.max(70, y - 18));
          el.style.transform = `translate(${tx}px, ${ty}px) translate(${side > 0 ? "0" : "-100%"}, -50%)`;
          paths[i]!.setAttribute("d", `M${x} ${y}L${tx - side * 8} ${ty}`);
          paths[i]!.dataset.dot = "1";
        });
      };

      let visible = false;
      let raf = 0;
      let shown = 0;
      let cur = at(0);
      let target = 0;
      let p = 0;
      const progress = () => {
        if (embedded) {
          const ep = progressRef.current;
          if (typeof ep === "number" && Number.isFinite(ep)) {
            return Math.min(1, Math.max(0, ep));
          }
          const s = stepRef.current;
          return s < 0 ? 0 : (KEYS[Math.min(KEYS.length - 1, s + 1)]?.t ?? 1);
        }
        const r = sec.getBoundingClientRect();
        const run = r.height - window.innerHeight;
        return run > 0 ? Math.min(1, Math.max(0, -r.top / run)) : 0;
      };
      const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      let lastDraw = 0;
      // a finger or the mouse turns it (embedded); a vertical swipe still scrolls
      let spin = 0;
      let spinAim = 0;
      let lastStep = stepRef.current;
      let drag: { id: number; x: number; y: number; axis: "" | "x" | "y" } | null = null;
      const down = (e: PointerEvent) => {
        drag = { id: e.pointerId, x: e.clientX, y: e.clientY, axis: "" };
      };
      const move = (e: PointerEvent) => {
        if (!drag || drag.id !== e.pointerId) return;
        const dx = e.clientX - drag.x;
        if (!drag.axis && Math.hypot(dx, e.clientY - drag.y) > 6) {
          drag.axis = Math.abs(dx) > Math.abs(e.clientY - drag.y) || e.pointerType === "mouse" ? "x" : "y";
          if (drag.axis === "x") cv.setPointerCapture(e.pointerId);
        }
        if (drag.axis !== "x") return;
        spinAim += dx * 0.009;
        drag.x = e.clientX;
        wake();
      };
      const up = () => {
        drag = null;
      };
      if (embedded) {
        cv.style.touchAction = "pan-y";
        cv.style.cursor = "grab";
        cv.addEventListener("pointerdown", down);
        cv.addEventListener("pointermove", move);
        cv.addEventListener("pointerup", up);
        cv.addEventListener("pointercancel", up);
      }
      const tick = (now: number) => {
        raf = 0;
        target = progress();
        // a new chapter brings the piece back to its own angle
        if (stepRef.current !== lastStep) {
          lastStep = stepRef.current;
          spinAim = 0;
        }
        spin += (spinAim - spin) * (calm ? 1 : 0.14);
        const spinning = Math.abs(spinAim - spin) > 0.0008;
        const moving = Math.abs(target - p) > 0.0004 || spinning;
        p += (target - p) * (calm ? 1 : 0.12);
        if (!moving) p = target;
        // still: phones rest, desktops breathe at a slow 30 fps
        if (!moving && !dirty && (phone || calm || now - lastDraw < 33)) {
          if (visible) raf = requestAnimationFrame(tick);
          return;
        }
        lastDraw = now;
        cur = at(p);
        // a slow breath when the scroll rests; optional idle yaw when embedded
        const sway = phone || calm ? 0 : Math.sin(now / 2400) * 0.04;
        if (embedded && idleRef.current && !calm && !drag) {
          spinAim += 0.0012;
        }
        pivot.rotation.set(cur.x, cur.y + sway + spin, 0);
        // the body and its face, side by side, stay centred together
        pivot.position.x = -(rtl ? 1 : -1) * cur.apart.face * params.W * 1.12 * U * 0.5;
        // toward the middle of the screen, where there is room
        model.apart({ ...cur.apart, side: rtl ? 1 : -1 });
        pivot.updateMatrixWorld(true);
        renderer.render(scene, cam);
        // which chapters are on screen, and how much
        const n = chapters.length;
        const weight = chapters.map((_, i) => {
          if (embedded) {
            const s = stepRef.current;
            // whole piece: show the last chapter's measure tags
            if (s < 0) return i === n - 1 ? 1 : 0;
            const c = KEYS[Math.min(KEYS.length - 1, i + 1)]!.t;
            return Math.max(0, 1 - Math.abs(p - c) * 9);
          }
          const c = (i + 0.5) / n;
          // the last chapter stays to the end
          if (i === n - 1 && p >= c) return 1;
          return Math.max(0, 1 - Math.abs(p - c) * n * 1.6);
        });
        place(weight);
        sec.style.setProperty("--p", p.toFixed(3));
        const now2 = Math.min(n - 1, Math.floor(p * n));
        if (now2 !== shown) {
          shown = now2;
          setChapter(now2);
        }
        dirty = false;
        if (visible) raf = requestAnimationFrame(tick);
      };
      const vis = new IntersectionObserver(([e]) => {
        visible = e!.isIntersecting;
        if (visible && !raf) raf = requestAnimationFrame(tick);
      });
      vis.observe(host);
      function wake() {
        const r = host!.getBoundingClientRect();
        if (r.bottom > 0 && r.top < window.innerHeight && r.width > 0) visible = true;
        if (visible && !raf) raf = requestAnimationFrame(tick);
      }
      wakeRef.current = wake;
      wake();
      setReady(true);

      cleanup = () => {
        cancelAnimationFrame(raf);
        vis.disconnect();
        ro.disconnect();
        wakeRef.current = () => {};
        cv.removeEventListener("pointerdown", down);
        cv.removeEventListener("pointermove", move);
        cv.removeEventListener("pointerup", up);
        cv.removeEventListener("pointercancel", up);
        cv.removeEventListener("webglcontextlost", lost);
        cv.removeEventListener("webglcontextrestored", back);
        model.dispose();
        pm.dispose();
        renderer.dispose();
        renderer.forceContextLoss();
        cv.remove();
        lines.current?.replaceChildren();
      };
    }
    return () => {
      gone = true;
      io.disconnect();
      cleanup();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `key` stands for params
  }, [key, epoch]);

  if (embedded) {
    return (
      <section ref={root} className="ro-td ro-td--embed" data-ready={ready || undefined} aria-label={label}>
        <div ref={stage} className="ro-td__stage" dir="ltr">
          <svg ref={lines} className="ro-td__lines" aria-hidden />
          <div ref={tags} className="ro-td__tags" aria-hidden>
            {chapters.flatMap((c, ci) =>
              c.labels.map((l) => (
                <span
                  key={`${ci}-${l.at}`}
                  data-tag
                  data-ch={ci}
                  data-at={l.at}
                  data-measure={l.measure || undefined}
                  dir="auto"
                >
                  {l.text}
                </span>
              ))
            )}
          </div>
        </div>
      </section>
    );
  }

  return (
    <section ref={root} className="ro-td" style={{ ["--ch" as string]: chapters.length }} data-ready={ready || undefined} aria-label={label}>
      <div className="ro-td__pin">
        {heading}
        <div ref={stage} className="ro-td__stage" dir="ltr">
          <svg ref={lines} className="ro-td__lines" aria-hidden />
          <div ref={tags} className="ro-td__tags" aria-hidden>
            {chapters.flatMap((c, ci) =>
              c.labels.map((l) => (
                <span
                  key={`${ci}-${l.at}`}
                  data-tag
                  data-ch={ci}
                  data-at={l.at}
                  data-measure={l.measure || undefined}
                  dir="auto"
                >
                  {l.text}
                </span>
              ))
            )}
          </div>
        </div>
        <ol className="ro-td__chapters">
          {chapters.map((c, i) => (
            <li key={c.title} aria-current={chapter === i ? "step" : undefined}>
              <span className="ro-td__n" aria-hidden>
                <bdi dir="ltr">{String(i + 1).padStart(2, "0")}</bdi>
              </span>
              <h3>{c.title}</h3>
              {c.lines.map((l) => (
                <p key={l}>{l}</p>
              ))}
            </li>
          ))}
        </ol>
        <div className="ro-td__rail" aria-hidden>
          {chapters.map((c, i) => (
            <span key={c.title} className={i <= chapter ? "on" : undefined} />
          ))}
        </div>
      </div>
    </section>
  );
}
