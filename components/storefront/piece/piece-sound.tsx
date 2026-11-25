"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";
import type { PieceCopy } from "@/lib/storefront/piece-copy";
import { OUD_COURSES, setSoundEnabled } from "@/components/storefront/story/oud-sound";
import { StringField, type StringFieldHandle } from "@/components/storefront/story/string-field";
import { useInView } from "@/components/storefront/piece/use-in-view";

const BARS = 96;
const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

/** The recording of the piece, drawn as a rosette that opens with the sound. */
export function PieceSound({ src, copy }: { src: string; copy: PieceCopy }) {
  const audio = useRef<HTMLAudioElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const node = useRef<AnalyserNode | null>(null);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [dur, setDur] = useState(0);
  const [ref, seen] = useInView<HTMLElement>();

  useEffect(() => {
    const c = canvas.current;
    const g = c?.getContext("2d");
    if (!c || !g) return;
    let raf = 0;
    const data = new Uint8Array(256);
    const level = new Float32Array(BARS);
    const css = getComputedStyle(c);
    const cream = css.getPropertyValue("--st-cream").trim() || "#f4e7d8";
    const plum = css.getPropertyValue("--st-plum-soft").trim() || "#b794d4";
    const draw = (now: number) => {
      const w = c.clientWidth;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      if (c.width !== Math.round(w * dpr)) c.width = c.height = Math.round(w * dpr);
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, w, w);
      const r0 = w * 0.27;
      const a = audio.current;
      const p = a && a.duration ? a.currentTime / a.duration : 0;
      if (node.current && playing) node.current.getByteFrequencyData(data);
      let busy = playing;
      for (let i = 0; i < BARS; i++) {
        const k = i < BARS / 2 ? i : BARS - 1 - i;
        const target = playing ? (data[4 + Math.floor((k / (BARS / 2)) * 90)]! / 255) ** 1.4 : 0.05 + 0.04 * Math.sin(i * 1.7);
        level[i]! += (target - level[i]!) * 0.22;
        if (Math.abs(target - level[i]!) > 0.004) busy = true;
        const t = -Math.PI / 2 + (i / BARS) * Math.PI * 2;
        const len = w * (0.02 + level[i]! * 0.19);
        g.strokeStyle = i / BARS <= p ? cream : plum;
        g.globalAlpha = i / BARS <= p ? 1 : 0.5;
        g.lineWidth = Math.max(1.5, w * 0.006);
        g.lineCap = "round";
        g.beginPath();
        g.moveTo(w / 2 + Math.cos(t) * r0, w / 2 + Math.sin(t) * r0);
        g.lineTo(w / 2 + Math.cos(t) * (r0 + len), w / 2 + Math.sin(t) * (r0 + len));
        g.stroke();
      }
      g.globalAlpha = 1;
      void now;
      raf = busy ? requestAnimationFrame(draw) : 0;
    };
    raf = requestAnimationFrame(draw);
    const again = () => {
      raf ||= requestAnimationFrame(draw);
    };
    const ro = new ResizeObserver(again);
    ro.observe(c);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [playing]);

  // The file's length may be known before this component is.
  useEffect(() => {
    const d = audio.current?.duration;
    if (d && Number.isFinite(d)) setDur(d);
  }, []);

  async function toggle() {
    const a = audio.current;
    if (!a) return;
    if (playing) return a.pause();
    if (!node.current) {
      try {
        const ctx = new AudioContext();
        const an = ctx.createAnalyser();
        an.fftSize = 512;
        an.smoothingTimeConstant = 0.78;
        ctx.createMediaElementSource(a).connect(an);
        an.connect(ctx.destination);
        await ctx.resume();
        node.current = an;
      } catch {
        /* plays without the drawing */
      }
    }
    void a.play().catch(() => {});
  }

  return (
    <section ref={ref} id="piece-sound" className="ro-pc-sound ro-story-dark" data-seen={seen || undefined} aria-labelledby="piece-sound-h">
      <div className="ro-pc-sound__ring">
        <canvas ref={canvas} aria-hidden />
        <button type="button" onClick={toggle} aria-label={playing ? copy.pause : copy.play}>
          {playing ? <Pause className="size-8" strokeWidth={1.25} aria-hidden /> : <Play className="size-8 rtl:rotate-0" strokeWidth={1.25} aria-hidden />}
        </button>
      </div>
      <div className="ro-pc-sound__copy">
        <h2 id="piece-sound-h" className="ro-pc-h2">
          {copy.sound}
        </h2>
        <p className="ro-story-lede">{copy.soundLead}</p>
        <div className="ro-pc-sound__seek" dir="ltr">
          <span>{clock(time)}</span>
          <input
            type="range"
            min={0}
            max={dur || 1}
            step={0.1}
            value={Math.min(time, dur || 1)}
            aria-label={copy.seek}
            aria-valuetext={clock(time)}
            onChange={(e) => {
              const a = audio.current;
              if (!a) return;
              a.currentTime = Number(e.target.value);
              setTime(a.currentTime);
            }}
          />
          <span>{dur ? clock(dur) : "–:––"}</span>
        </div>
      </div>
      <audio
        ref={audio}
        src={src}
        preload="metadata"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => setPlaying(false)}
        onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => setDur(Number.isFinite(e.currentTarget.duration) ? e.currentTarget.duration : 0)}
      />
    </section>
  );
}

/** No recording: an oud's strings to play, clearly as an illustration. */
export function PieceStrings({ copy, rtl }: { copy: PieceCopy; rtl: boolean }) {
  const field = useRef<StringFieldHandle>(null);
  const order = useMemo(() => [...OUD_COURSES.keys()].reverse(), []);
  const strings = useMemo(
    () => order.map((ci, row) => ({ y: 0.1 + (row * 0.8) / (order.length - 1), width: 1 + ci * 0.45, hz: () => OUD_COURSES[ci]!.hz })),
    [order]
  );
  return (
    <section id="piece-sound" className="ro-pc-strings ro-story-dark" aria-labelledby="piece-strings-h">
      <div className="ro-pc-strings__copy">
        <h2 id="piece-strings-h" className="ro-pc-h2">
          {copy.strings}
        </h2>
        <p className="ro-story-lede">{copy.stringsLead}</p>
      </div>
      <div className="ro-pc-strings__field" onPointerDown={() => setSoundEnabled(true)}>
        <StringField ref={field} strings={strings} rtl={rtl} maxAmp={20} className="ro-story-strings absolute inset-0 h-full w-full cursor-crosshair" />
      </div>
      <div className="ro-pc-strings__keys" role="group" aria-label={copy.strings}>
        {order.map((ci, row) => (
          <button
            key={ci}
            type="button"
            onClick={() => {
              setSoundEnabled(true);
              field.current?.pluckAt(row, 0.5, 0.8);
            }}
          >
            {rtl ? OUD_COURSES[ci]!.ar : OUD_COURSES[ci]!.en}
          </button>
        ))}
      </div>
    </section>
  );
}
