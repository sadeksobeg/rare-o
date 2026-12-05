"use client";

import { useSyncExternalStore } from "react";

/**
 * Real oud sound for the storytelling home.
 * Nine recorded oud notes are pitch-shifted (lightly) to every course and
 * Rast degree.
 * Nothing sounds until the visitor turns sound on.
 */

/**
 * Standard Arabic tuning, low → high, with the maqam names of the notes:
 * C2 قرار راست · F2 جهاركاه · A2 عشيران · D3 دوكاه · G3 نوى · C4 كردان
 */
export const OUD_COURSES = [
  { hz: 65.41, ar: "قرار راست", solfa: "دو", en: "Qarar Rast", note: "C2" },
  { hz: 87.31, ar: "جهاركاه", solfa: "فا", en: "Jaharkah", note: "F2" },
  { hz: 110.0, ar: "عشيران", solfa: "لا", en: "ʿUshayran", note: "A2" },
  { hz: 146.83, ar: "دوكاه", solfa: "ري", en: "Dukah", note: "D3" },
  { hz: 196.0, ar: "نوى", solfa: "صول", en: "Nawa", note: "G3" },
  { hz: 261.63, ar: "كردان", solfa: "دو", en: "Kurdan", note: "C4" },
] as const;

/**
 * Recorded oud notes (Freesound pack "Arabic Oud", tarane468, CC0 — see
 * docs/storefront/STORY-CREDITS.md). Fundamentals measured from the files;
 * every course and Rast degree sits within ~±15% of one of them.
 */
const SAMPLES = [
  { url: "/audio/oud/d2.mp3", hz: 73.9 },
  { url: "/audio/oud/fs2.mp3", hz: 92.6 },
  { url: "/audio/oud/a2.mp3", hz: 111.6 },
  { url: "/audio/oud/d3.mp3", hz: 151.0 },
  { url: "/audio/oud/fs3.mp3", hz: 188.5 },
  { url: "/audio/oud/a3.mp3", hz: 222.7 },
  { url: "/audio/oud/d4.mp3", hz: 299.4 },
  { url: "/audio/oud/fs4.mp3", hz: 376.9 },
  { url: "/audio/oud/a4.mp3", hz: 454.6 },
]

const STORAGE_KEY = "ro-story-sound";
let enabled = false;
const listeners = new Set<() => void>();

if (typeof window !== "undefined") {
  try {
    enabled = window.localStorage.getItem(STORAGE_KEY) === "1";
  } catch {
    enabled = false;
  }
}

function emit() {
  for (const l of listeners) l();
}

export function setSoundEnabled(next: boolean) {
  enabled = next;
  try {
    window.localStorage.setItem(STORAGE_KEY, next ? "1" : "0");
  } catch {
    /* private mode */
  }
  if (next) {
    const ac = ensureContext();
    void ac?.resume();
    void loadSamples();
  }
  emit();
}

export function useSoundEnabled() {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => enabled,
    () => false
  );
}

let ctx: AudioContext | null = null;
let bus: GainNode | null = null;
const buffers: (AudioBuffer | null)[] = SAMPLES.map(() => null);
/** Seconds of decoder padding / silence before each note's attack. */
const onsets: number[] = SAMPLES.map(() => 0);

function findOnset(buf: AudioBuffer) {
  const d = buf.getChannelData(0);
  let peak = 0;
  for (let i = 0; i < d.length; i++) peak = Math.max(peak, Math.abs(d[i]));
  const th = peak * 0.04;
  for (let i = 0; i < d.length; i++) {
    if (Math.abs(d[i]) > th) return Math.max(0, i / buf.sampleRate - 0.002);
  }
  return 0;
}
let loading: Promise<void> | null = null;

function impulse(ac: AudioContext, seconds: number, decay: number) {
  const len = Math.floor(ac.sampleRate * seconds);
  const ir = ac.createBuffer(2, len, ac.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = ir.getChannelData(ch);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
  }
  return ir;
}

function ensureContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    const Ctor =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    ctx = new Ctor({ latencyHint: "interactive" });
    bus = ctx.createGain();
    bus.gain.value = 0.9;
    const dry = ctx.createGain();
    dry.gain.value = 0.85;
    const wet = ctx.createGain();
    wet.gain.value = 0.12;
    const room = ctx.createConvolver();
    room.buffer = impulse(ctx, 1.4, 3.2);
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14;
    comp.ratio.value = 3;
    comp.attack.value = 0.001;
    bus.connect(dry).connect(comp);
    bus.connect(room).connect(wet).connect(comp);
    comp.connect(ctx.destination);
  }
  return ctx;
}

export function loadSamples() {
  const ac = ensureContext();
  if (!ac) return Promise.resolve();
  if (!loading) {
    loading = Promise.all(
      SAMPLES.map(async (s, i) => {
        try {
          const res = await fetch(s.url);
          const arr = await res.arrayBuffer();
          const buf = await ac.decodeAudioData(arr);
          onsets[i] = findOnset(buf);
          buffers[i] = buf;
        } catch {
          buffers[i] = null;
        }
      })
    ).then(() => undefined);
  }
  return loading;
}

/** Nearest recorded note in pitch (log distance), so shifts stay small and natural. */
function pickSample(hz: number) {
  let best = -1;
  let bestD = Infinity;
  SAMPLES.forEach((smp, i) => {
    if (!buffers[i]) return;
    const d = Math.abs(Math.log2(hz / smp.hz));
    if (d < bestD) {
      bestD = d;
      best = i;
    }
  });
  return best >= 0 ? { buf: buffers[best]!, rate: hz / SAMPLES[best].hz, offset: onsets[best] } : null;
}

function voice(ac: AudioContext, buf: AudioBuffer, rate: number, gain: number, pan: number, when: number, offset = 0) {
  const src = ac.createBufferSource();
  src.buffer = buf;
  src.playbackRate.value = rate;
  const g = ac.createGain();
  g.gain.value = gain;
  const p = ac.createStereoPanner();
  p.pan.value = pan;
  src.connect(g).connect(p).connect(bus!);
  src.start(when, offset);
}

/** Synth fallback while samples load (Karplus–Strong). */
function synth(ac: AudioContext, hz: number, v: number) {
  const sr = ac.sampleRate;
  const out = ac.createBuffer(1, Math.floor(sr * 1.6), sr);
  const data = out.getChannelData(0);
  const period = Math.max(2, Math.round(sr / hz));
  const ring = new Float32Array(period).map(() => Math.random() * 2 - 1);
  let idx = 0;
  for (let i = 0; i < data.length; i++) {
    const next = (idx + 1) % period;
    ring[idx] = 0.996 * 0.5 * (ring[idx] + ring[next]);
    data[i] = ring[idx];
    idx = next;
  }
  voice(ac, out, 1, 0.25 * v, 0, ac.currentTime);
}

/** Plucks a course at `hz` if sound is on. `velocity` 0–1 from pointer speed. */
export function pluck(hz: number, velocity = 0.7) {
  if (typeof window !== "undefined") window.dispatchEvent(new Event("ro-story:pluck"));
  if (!enabled) return;
  const ac = ensureContext();
  if (!ac || !bus) return;
  if (ac.state === "suspended") void ac.resume();
  const v = Math.min(1, Math.max(0.15, velocity));
  const s = pickSample(hz);
  if (!s) {
    void loadSamples();
    synth(ac, hz, v);
    return;
  }
  const cents = (c: number) => Math.pow(2, c / 1200);
  const now = ac.currentTime;
  // Double course: two strings, ~5 cents apart, a few ms apart, spread slightly.
  // The recordings already carry the oud's double course; add only a whisper of it.
  // Both voices start on the attack itself (no added delay).
  voice(ac, s.buf, s.rate * cents(-1.5), 0.7 * v + 0.25, -0.06, now, s.offset);
  voice(ac, s.buf, s.rate * cents(1.5), 0.18 * v, 0.06, now, s.offset + 0.003);
}

/** Warm up: create the context and fetch/decode the notes before the first pluck. */
export function prepareSound() {
  if (!enabled) return;
  const ac = ensureContext();
  if (ac?.state === "suspended") void ac.resume();
  void loadSamples();
}
