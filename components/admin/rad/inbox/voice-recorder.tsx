"use client";

import { useEffect, useRef, useState } from "react";
import { Mic, Trash2, Send } from "lucide-react";
import { toast } from "sonner";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { cn } from "@/lib/utils";
import {
  classifyMicError,
  micErrorMessage,
} from "@/lib/whatsapp/messaging/mic-errors";
import {
  isNearSilentLevel,
  measureAudioBuffer,
  pickVoiceRecorderMime,
  VOICE_PEAK_MIN,
} from "@/lib/whatsapp/messaging/voice-level";

function pickMime(): string | null {
  if (typeof MediaRecorder === "undefined") return null;
  return pickVoiceRecorderMime((c) => MediaRecorder.isTypeSupported(c));
}

function formatSec(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

async function measureBlobLevel(
  blob: Blob
): Promise<{ peak: number; rms: number } | null> {
  if (typeof window === "undefined" || blob.size < 64) return null;
  const AC =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!AC) return null;
  const ctx = new AC();
  try {
    const raw = await blob.arrayBuffer();
    const audio = await ctx.decodeAudioData(raw.slice(0));
    return measureAudioBuffer(audio);
  } catch {
    return null;
  } finally {
    await ctx.close().catch(() => undefined);
  }
}

export function VoiceRecorder({
  ib,
  disabled,
  onRecorded,
  onActiveChange,
}: {
  ib: Dictionary["ib"];
  disabled?: boolean;
  onRecorded: (file: File, durationSec: number) => void;
  /** True while recording or previewing — parent hides the rest of the composer row. */
  onActiveChange?: (active: boolean) => void;
}) {
  const supported = typeof window !== "undefined" && pickMime() !== null;
  const [recording, setRecording] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewBlob, setPreviewBlob] = useState<Blob | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [mime, setMime] = useState<string>("");
  const [inlineError, setInlineError] = useState<string | null>(null);
  const [level, setLevel] = useState(0);
  const [checking, setChecking] = useState(false);
  const mediaRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);
  const tickRef = useRef<number | null>(null);
  const startedAt = useRef(0);
  const cancelledRef = useRef(false);
  const analRef = useRef<{ ctx: AudioContext; raf: number } | null>(null);
  const sendAfterStop = useRef(false);
  const peakLevelRef = useRef(0);

  useEffect(() => {
    setMime(pickMime() ?? "");
    return () => {
      stopTracks();
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      if (tickRef.current) window.clearInterval(tickRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    onActiveChange?.(recording || Boolean(previewBlob) || checking);
  }, [recording, previewBlob, checking, onActiveChange]);

  function stopMeter() {
    if (analRef.current) {
      cancelAnimationFrame(analRef.current.raf);
      void analRef.current.ctx.close().catch(() => undefined);
      analRef.current = null;
    }
    setLevel(0);
  }

  function stopTracks() {
    stopMeter();
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
  }

  function clearPreview() {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(null);
    setPreviewBlob(null);
    setElapsed(0);
    setInlineError(null);
  }

  function rejectSilent(msg: string) {
    setInlineError(msg);
    toast.error(msg);
    chunksRef.current = [];
    clearPreview();
  }

  async function assertAudible(
    blob: Blob,
    livePeak: number
  ): Promise<boolean> {
    const decoded = await measureBlobLevel(blob);
    if (decoded) {
      if (isNearSilentLevel(decoded.peak, decoded.rms)) {
        rejectSilent(ib.voiceSilent);
        return false;
      }
      return true;
    }
    // decode failed (some Ogg paths) — fall back to live meter peak
    if (livePeak < VOICE_PEAK_MIN) {
      rejectSilent(ib.voiceSilent);
      return false;
    }
    return true;
  }

  function startMeter(stream: MediaStream) {
    try {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AC) return;
      const ctx = new AC();
      void ctx.resume().catch(() => undefined);
      const src = ctx.createMediaStreamSource(stream);
      const anal = ctx.createAnalyser();
      anal.fftSize = 2048;
      anal.smoothingTimeConstant = 0.3;
      src.connect(anal);
      const data = new Uint8Array(anal.fftSize);
      const tick = () => {
        anal.getByteTimeDomainData(data);
        let sumSq = 0;
        let peak = 0;
        for (let i = 0; i < data.length; i++) {
          const v = (data[i]! - 128) / 128;
          const abs = v < 0 ? -v : v;
          if (abs > peak) peak = abs;
          sumSq += v * v;
        }
        const rms = Math.sqrt(sumSq / data.length);
        peakLevelRef.current = Math.max(peakLevelRef.current, peak, rms);
        // Honest meter — no fake floor that hides silence.
        setLevel(Math.min(1, Math.max(peak * 2.2, rms * 4)));
        if (analRef.current) {
          analRef.current.raf = requestAnimationFrame(tick);
        }
      };
      analRef.current = { ctx, raf: requestAnimationFrame(tick) };
    } catch {
      /* meter optional — silence gate still uses blob decode / peak ref */
    }
  }

  function emitFile(blob: Blob, durationSec: number) {
    const ext = blob.type.includes("ogg")
      ? "ogg"
      : blob.type.includes("mp4")
        ? "m4a"
        : "webm";
    const file = new File([blob], `voice-${Date.now()}.${ext}`, {
      type: blob.type || "audio/webm",
    });
    onRecorded(file, Math.max(1, durationSec));
  }

  async function start() {
    if (disabled || recording || checking) return;
    clearPreview();
    setInlineError(null);
    peakLevelRef.current = 0;
    if (!supported || typeof MediaRecorder === "undefined") {
      const msg = micErrorMessage("unsupported", ib);
      setInlineError(msg);
      toast.error(msg);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
          channelCount: 1,
        },
      });
      const tracks = stream.getAudioTracks();
      if (
        !tracks.length ||
        tracks.every((t) => t.muted || t.readyState !== "live")
      ) {
        stream.getTracks().forEach((t) => t.stop());
        const msg = ib.voiceSilent;
        setInlineError(msg);
        toast.error(msg);
        return;
      }
      streamRef.current = stream;
      startMeter(stream);
      const options = mime ? { mimeType: mime } : undefined;
      const rec = new MediaRecorder(stream, options);
      chunksRef.current = [];
      rec.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      rec.onstop = () => {
        const livePeak = peakLevelRef.current;
        stopTracks();
        if (tickRef.current) {
          window.clearInterval(tickRef.current);
          tickRef.current = null;
        }
        setRecording(false);
        const durationSec = Math.max(
          1,
          Math.round((Date.now() - startedAt.current) / 1000)
        );
        if (cancelledRef.current) {
          cancelledRef.current = false;
          sendAfterStop.current = false;
          chunksRef.current = [];
          return;
        }
        const type = rec.mimeType || mime || "audio/webm";
        const blob = new Blob(chunksRef.current, { type });
        const wantSend = sendAfterStop.current;
        sendAfterStop.current = false;

        void (async () => {
          setChecking(true);
          try {
            if (blob.size < 200) {
              rejectSilent(ib.voiceSilent);
              return;
            }
            const ok = await assertAudible(blob, livePeak);
            if (!ok) return;
            if (wantSend) {
              emitFile(blob, durationSec);
              clearPreview();
              return;
            }
            const url = URL.createObjectURL(blob);
            setPreviewBlob(blob);
            setPreviewUrl(url);
            setElapsed(durationSec);
          } finally {
            setChecking(false);
          }
        })();
      };
      mediaRef.current = rec;
      cancelledRef.current = false;
      sendAfterStop.current = false;
      startedAt.current = Date.now();
      setElapsed(0);
      tickRef.current = window.setInterval(() => {
        setElapsed(Math.floor((Date.now() - startedAt.current) / 1000));
      }, 250);
      rec.start(250);
      setRecording(true);
    } catch (err) {
      const msg = micErrorMessage(classifyMicError(err), ib);
      setInlineError(msg);
      toast.error(msg);
      stopTracks();
      setRecording(false);
    }
  }

  function cancel() {
    cancelledRef.current = true;
    sendAfterStop.current = false;
    if (mediaRef.current && mediaRef.current.state !== "inactive") {
      mediaRef.current.stop();
    } else {
      clearPreview();
      stopTracks();
      setRecording(false);
    }
    chunksRef.current = [];
    clearPreview();
  }

  function sendNow() {
    if (checking) return;
    if (previewBlob) {
      const blob = previewBlob;
      const dur = Math.max(1, elapsed);
      const livePeak = peakLevelRef.current;
      void (async () => {
        setChecking(true);
        try {
          const ok = await assertAudible(blob, livePeak);
          if (!ok) return;
          emitFile(blob, dur);
          clearPreview();
        } finally {
          setChecking(false);
        }
      })();
      return;
    }
    if (recording && mediaRef.current) {
      sendAfterStop.current = true;
      cancelledRef.current = false;
      if (mediaRef.current.state !== "inactive") mediaRef.current.stop();
    }
  }

  const cancelLabel = ib.voiceCancel.includes(" ")
    ? ib.voiceCancel.split(/\s+/)[0]!
    : ib.voiceCancel;
  const sendLabel = ib.voiceSend.includes(" ")
    ? ib.voiceSend.split(/\s+/).slice(0, 1).join(" ")
    : ib.voiceSend;

  if (previewUrl && previewBlob) {
    return (
      <div
        className="rad-voice rad-voice-bar rad-voice-preview"
        data-voice-recorder="preview"
      >
        <audio src={previewUrl} controls preload="metadata" />
        <span className="rad-voice-timer" title={ib.voiceDurationHint}>
          {formatSec(elapsed)}
        </span>
        <span className="sp" />
        <button
          type="button"
          className="rad-btn rad-gh"
          aria-label={ib.voiceCancel}
          onClick={cancel}
          disabled={checking}
        >
          <Trash2 width={16} height={16} strokeWidth={1.5} aria-hidden />
          <span className="rad-voice-btn-label">{cancelLabel}</span>
        </button>
        <button
          type="button"
          className="rad-btn rad-pri rad-voice-send"
          aria-label={ib.voiceSend}
          onClick={sendNow}
          disabled={checking}
        >
          <Send width={16} height={16} strokeWidth={1.5} aria-hidden />
          <span className="rad-voice-btn-label">{sendLabel}</span>
        </button>
      </div>
    );
  }

  if (recording || checking) {
    return (
      <div
        className={cn("rad-voice rad-voice-bar", recording && "rad-on")}
        data-voice-recorder={checking ? "checking" : "recording"}
      >
        <span className="rad-voice-dot" aria-hidden />
        <span className="rad-voice-timer">{formatSec(elapsed)}</span>
        <span
          className="rad-voice-level"
          aria-hidden
          style={{
            ["--rad-voice-level" as string]: String(level),
          }}
        />
        <span className="rad-voice-label">
          {checking ? ib.voiceChecking : ib.voiceRecording}
        </span>
        <span className="sp" />
        {!checking ? (
          <>
            <button
              type="button"
              className="rad-btn rad-gh"
              aria-label={ib.voiceCancel}
              onClick={cancel}
            >
              <Trash2 width={16} height={16} strokeWidth={1.5} aria-hidden />
              <span className="rad-voice-btn-label">{cancelLabel}</span>
            </button>
            <button
              type="button"
              className="rad-btn rad-pri rad-voice-send"
              aria-label={ib.voiceSend}
              onClick={sendNow}
            >
              <Send width={16} height={16} strokeWidth={1.5} aria-hidden />
              <span className="rad-voice-btn-label">{sendLabel}</span>
            </button>
          </>
        ) : null}
      </div>
    );
  }

  return (
    <div className="rad-voice" data-voice-recorder="idle">
      <button
        type="button"
        className="rad-ib"
        aria-label={ib.voiceRecord}
        disabled={disabled}
        onClick={() => void start()}
      >
        <Mic width={18} height={18} strokeWidth={1.5} aria-hidden />
      </button>
      {inlineError ? (
        <span className="rad-voice-err" role="alert">
          {inlineError}
        </span>
      ) : null}
    </div>
  );
}
