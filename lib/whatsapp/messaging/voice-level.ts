/**
 * Client-side voice-note level helpers.
 * Near-silent blobs previously reached WhatsApp as valid Ogg/Opus (~-90 dB).
 */

/** Peak / RMS below these are treated as digitally silent. */
export const VOICE_PEAK_MIN = 0.015;
export const VOICE_RMS_MIN = 0.006;

export function isNearSilentLevel(peak: number, rms = peak): boolean {
  if (!Number.isFinite(peak) || !Number.isFinite(rms)) return true;
  return peak < VOICE_PEAK_MIN && rms < VOICE_RMS_MIN;
}

/** Prefer WebM in Chromium — audio/ogg;codecs=opus can advertise support yet record near-silence. */
export function pickVoiceRecorderMime(
  isTypeSupported: (mime: string) => boolean
): string | null {
  if (typeof isTypeSupported !== "function") return null;
  const candidates = [
    "audio/webm;codecs=opus",
    "audio/webm",
    "audio/mp4",
    "audio/ogg;codecs=opus",
    "audio/ogg",
  ];
  for (const c of candidates) {
    if (isTypeSupported(c)) return c;
  }
  return "";
}

export type DecodedLevel = { peak: number; rms: number };

/** Measure peak/RMS from an AudioBuffer (decodeAudioData result). */
export function measureAudioBuffer(audio: {
  numberOfChannels: number;
  length: number;
  getChannelData: (channel: number) => Float32Array;
}): DecodedLevel {
  let peak = 0;
  let sumSq = 0;
  let samples = 0;
  for (let c = 0; c < audio.numberOfChannels; c++) {
    const data = audio.getChannelData(c);
    for (let i = 0; i < data.length; i++) {
      const sample = data[i]!;
      const abs = sample < 0 ? -sample : sample;
      if (abs > peak) peak = abs;
      sumSq += sample * sample;
      samples++;
    }
  }
  const rms = samples > 0 ? Math.sqrt(sumSq / samples) : 0;
  return { peak, rms };
}
